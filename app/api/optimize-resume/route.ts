import { NextResponse } from "next/server"
import { GoogleGenAI, Type, type Schema } from "@google/genai"
import type { AtsAnalysisResult } from "@/lib/ats-types"

const MODEL_NAME = "gemini-3.8-flash"

const analysisSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    matchScore: {
      type: Type.INTEGER,
      description:
        "ATS match percentage score from 0 to 100 based on skills, experience, and keyword alignment with the job description.",
    },
    statusLabel: {
      type: Type.STRING,
      enum: ["Strong Match", "Good Potential", "Needs Tailoring", "Low Match"],
      description:
        "Short status label corresponding to the matchScore: Strong Match (80-100), Good Potential (65-79), Needs Tailoring (45-64), Low Match (0-44).",
    },
    executiveVerdict: {
      type: Type.STRING,
      description:
        "A concise, high-impact 2-sentence executive verdict summarizing strengths and the biggest gap against the target role.",
    },
    missingKeywords: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description:
        "6 to 12 high-impact technical skills, tools, or domain keywords present in the job description but missing or underrepresented in the resume.",
    },
    bulletRewrites: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          original: {
            type: Type.STRING,
            description:
              "An exact or closely paraphrased weak bullet point from the candidate's resume.",
          },
          rewritten: {
            type: Type.STRING,
            description:
              "An action-verb, metrics-driven rewrite tailored to the target job description. Use realistic placeholder metrics in brackets like [X%] only if the original lacks numbers, or sharpen existing impact.",
          },
          rationale: {
            type: Type.STRING,
            description:
              "One short sentence explaining why this rewrite improves ATS alignment and recruiter impact.",
          },
        },
        required: ["original", "rewritten", "rationale"],
      },
      description:
        "3 to 4 before-and-after resume bullet rewrites targeting the weakest or most generic bullets.",
    },
  },
  required: [
    "matchScore",
    "statusLabel",
    "executiveVerdict",
    "missingKeywords",
    "bulletRewrites",
  ],
}

function getFriendlyError(error: unknown): { status: number; message: string } {
  const rawMessage =
    error instanceof Error ? error.message : String(error ?? "Unknown error")
  const lower = rawMessage.toLowerCase()

  if (
    lower.includes("429") ||
    lower.includes("rate limit") ||
    lower.includes("quota") ||
    lower.includes("resource_exhausted")
  ) {
    return {
      status: 429,
      message:
        "Gemini API rate limit or quota reached. Please wait a few seconds and try again, or add your own Google AI Studio key in Settings.",
    }
  }

  if (
    lower.includes("401") ||
    lower.includes("403") ||
    lower.includes("api_key_invalid") ||
    lower.includes("api key not valid") ||
    lower.includes("invalid api key") ||
    lower.includes("permission_denied")
  ) {
    return {
      status: 401,
      message:
        "The Gemini API key appears invalid or lacks permission. Double-check your key in Settings or .env.local.",
    }
  }

  if (lower.includes("not found") || lower.includes("404")) {
    return {
      status: 502,
      message:
        "The requested Gemini model is currently unavailable for this API key. Please try again shortly.",
    }
  }

  return {
    status: 500,
    message:
      "We couldn't complete the ATS analysis right now. Please try again in a moment.",
  }
}

function normalizeResult(parsed: Partial<AtsAnalysisResult>): AtsAnalysisResult {
  const score = Math.max(
    0,
    Math.min(100, Math.round(Number(parsed.matchScore) || 0))
  )

  const derivedStatus: AtsAnalysisResult["statusLabel"] =
    score >= 80
      ? "Strong Match"
      : score >= 65
        ? "Good Potential"
        : score >= 45
          ? "Needs Tailoring"
          : "Low Match"

  return {
    matchScore: score,
    statusLabel: parsed.statusLabel ?? derivedStatus,
    executiveVerdict:
      parsed.executiveVerdict?.trim() ||
      "Your resume shows relevant foundational experience, though key role-specific terms from the job description are missing. Tailoring your bullet points with measurable outcomes and target keywords will significantly boost ATS visibility.",
    missingKeywords: Array.isArray(parsed.missingKeywords)
      ? parsed.missingKeywords.filter(Boolean).slice(0, 14)
      : [],
    bulletRewrites: Array.isArray(parsed.bulletRewrites)
      ? parsed.bulletRewrites.slice(0, 4)
      : [],
  }
}

export async function POST(request: Request) {
  try {
    const customKey = request.headers.get("x-custom-api-key")?.trim()
    const serverKey = process.env.GEMINI_API_KEY?.trim()
    const apiKey = customKey || serverKey

    if (!apiKey) {
      return NextResponse.json(
        {
          error:
            "No Gemini API key configured. Add GEMINI_API_KEY to .env.local on the server, or click the gear icon to enter your own free Google AI Studio key.",
        },
        { status: 401 }
      )
    }

    const body = (await request.json().catch(() => null)) as {
      resume?: unknown
      jobDescription?: unknown
    } | null

    const resume = typeof body?.resume === "string" ? body.resume.trim() : ""
    const jobDescription =
      typeof body?.jobDescription === "string" ? body.jobDescription.trim() : ""

    if (!resume || !jobDescription) {
      return NextResponse.json(
        {
          error:
            "Please provide both your resume text and the target job description before analyzing.",
        },
        { status: 400 }
      )
    }

    if (resume.length < 40 || jobDescription.length < 40) {
      return NextResponse.json(
        {
          error:
            "Please paste a fuller resume and job description (at least 40 characters each) for an accurate ATS match.",
        },
        { status: 400 }
      )
    }

    const ai = new GoogleGenAI({ apiKey })

    const prompt = `You are an expert technical recruiter and Applicant Tracking System (ATS) optimization specialist.
Analyze the candidate's RESUME against the TARGET JOB DESCRIPTION.

Instructions:
1. Score the ATS match realistically from 0 to 100 based on hard skills, domain tools, seniority alignment, and quantified impact.
2. Provide a sharp, 2-sentence executive verdict.
3. Extract 6-12 high-impact keywords/skills explicitly required or emphasized in the job description that are missing or weak in the resume.
4. Select 3-4 weak, passive, or generic bullets from the resume and rewrite each using strong action verbs, target JD keywords, and measurable impact (use bracketed placeholders like [X%] or [N+] only where the original lacks metrics).

RESUME:
"""
${resume.slice(0, 15000)}
"""

TARGET JOB DESCRIPTION:
"""
${jobDescription.slice(0, 15000)}
"""`

    const response = await ai.models.generateContent({
      model: MODEL_NAME,
      contents: prompt,
      config: {
        temperature: 0.3,
        responseMimeType: "application/json",
        responseSchema: analysisSchema,
      },
    })

    const text = response.text?.trim()
    if (!text) {
      return NextResponse.json(
        {
          error:
            "Gemini returned an empty response. Please try running the analysis again.",
        },
        { status: 502 }
      )
    }

    const parsed = JSON.parse(text) as Partial<AtsAnalysisResult>
    const result = normalizeResult(parsed)

    return NextResponse.json(result, { status: 200 })
  } catch (error) {
    const { status, message } = getFriendlyError(error)
    return NextResponse.json({ error: message }, { status })
  }
}
