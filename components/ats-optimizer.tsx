"use client"

import * as React from "react"
import {
  AlertCircle,
  Briefcase,
  FileCheck2,
  FileText,
  FileUp,
  Loader2,
  RotateCcw,
  Sparkles,
  Wand2,
} from "lucide-react"
import { AnalysisResults } from "@/components/analysis-results"
import {
  ApiKeyDialog,
  CUSTOM_API_KEY_STORAGE_KEY,
} from "@/components/api-key-dialog"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import type { AtsAnalysisResult } from "@/lib/ats-types"
import { SAMPLE_JOB_DESCRIPTION, SAMPLE_RESUME } from "@/lib/sample-data"

const ACCEPTED_FILE_TYPES = ".txt,.md,.pdf,.doc,.docx"

function subscribeToStorage(callback: () => void) {
  window.addEventListener("storage", callback)
  window.addEventListener("ats-api-key-updated", callback)
  return () => {
    window.removeEventListener("storage", callback)
    window.removeEventListener("ats-api-key-updated", callback)
  }
}

function getStoredApiKey() {
  try {
    return window.localStorage.getItem(CUSTOM_API_KEY_STORAGE_KEY) ?? ""
  } catch {
    return ""
  }
}

function getServerApiKey() {
  return ""
}

export function AtsOptimizer() {
  const [resume, setResume] = React.useState("")
  const [jobDescription, setJobDescription] = React.useState("")
  const [resumeFileName, setResumeFileName] = React.useState<string | null>(null)
  const [jdFileName, setJdFileName] = React.useState<string | null>(null)
  const [parsingTarget, setParsingTarget] = React.useState<
    "resume" | "jd" | null
  >(null)
  const [activeTab, setActiveTab] = React.useState<string>("resume")
  const customApiKey = React.useSyncExternalStore(
    subscribeToStorage,
    getStoredApiKey,
    getServerApiKey
  )
  const [isLoading, setIsLoading] = React.useState(false)
  const [error, setError] = React.useState<string | null>(null)
  const [result, setResult] = React.useState<AtsAnalysisResult | null>(null)
  const [analysisId, setAnalysisId] = React.useState(0)

  const resultsRef = React.useRef<HTMLDivElement>(null)
  const resumeFileInputRef = React.useRef<HTMLInputElement>(null)
  const jdFileInputRef = React.useRef<HTMLInputElement>(null)

  function handleSaveApiKey(nextKey: string) {
    try {
      if (nextKey) {
        window.localStorage.setItem(CUSTOM_API_KEY_STORAGE_KEY, nextKey)
      } else {
        window.localStorage.removeItem(CUSTOM_API_KEY_STORAGE_KEY)
      }
      window.dispatchEvent(new Event("ats-api-key-updated"))
    } catch {
      // Ignore storage access issues
    }
  }

  function handleLoadSample() {
    setResume(SAMPLE_RESUME)
    setJobDescription(SAMPLE_JOB_DESCRIPTION)
    setResumeFileName(null)
    setJdFileName(null)
    setError(null)
  }

  function handleClear() {
    setResume("")
    setJobDescription("")
    setResumeFileName(null)
    setJdFileName(null)
    setResult(null)
    setError(null)
  }

  async function handleFileUpload(
    event: React.ChangeEvent<HTMLInputElement>,
    target: "resume" | "jd"
  ) {
    const file = event.target.files?.[0]
    event.target.value = ""
    if (!file) return

    setError(null)
    setParsingTarget(target)

    try {
      const formData = new FormData()
      formData.append("file", file)

      const response = await fetch("/api/parse-file", {
        method: "POST",
        body: formData,
      })

      const data = (await response.json().catch(() => null)) as {
        text?: string
        fileName?: string
        error?: string
      } | null

      if (!response.ok || !data?.text) {
        setError(
          data?.error ||
            "Could not extract text from the uploaded file. Please try another file or paste the text."
        )
        return
      }

      if (target === "resume") {
        setResume(data.text)
        setResumeFileName(data.fileName ?? file.name)
      } else {
        setJobDescription(data.text)
        setJdFileName(data.fileName ?? file.name)
      }
    } catch {
      setError("Network error while reading the file. Please try again.")
    } finally {
      setParsingTarget(null)
    }
  }

  async function handleAnalyze() {
    setError(null)

    if (!resume.trim() || !jobDescription.trim()) {
      setError(
        "Please paste or upload both your resume and the target job description (or load the sample data)."
      )
      if (!resume.trim()) {
        setActiveTab("resume")
      } else {
        setActiveTab("jd")
      }
      return
    }

    setIsLoading(true)
    try {
      const headers: Record<string, string> = {
        "Content-Type": "application/json",
      }
      if (customApiKey.trim()) {
        headers["x-custom-api-key"] = customApiKey.trim()
      }

      const response = await fetch("/api/optimize-resume", {
        method: "POST",
        headers,
        body: JSON.stringify({ resume, jobDescription }),
      })

      const data = (await response.json().catch(() => null)) as
        | (AtsAnalysisResult & { error?: string })
        | { error?: string }
        | null

      if (!response.ok) {
        setError(
          data?.error ||
            "Something went wrong while analyzing your resume. Please try again."
        )
        return
      }

      if (!data || typeof (data as AtsAnalysisResult).matchScore !== "number") {
        setError("Received an unexpected response format. Please try again.")
        return
      }

      setResult(data as AtsAnalysisResult)
      setAnalysisId((prev) => prev + 1)
      requestAnimationFrame(() => {
        resultsRef.current?.scrollIntoView({
          behavior: "smooth",
          block: "start",
        })
      })
    } catch {
      setError(
        "Network error while contacting the optimizer API. Check your connection and try again."
      )
    } finally {
      setIsLoading(false)
    }
  }

  function handleApplyToResume(updatedResume: string) {
    setResume(updatedResume)
    setActiveTab("resume")
  }

  const hasInputs = resume.trim().length > 0 || jobDescription.trim().length > 0

  return (
    <main className="mx-auto min-h-svh w-full max-w-lg px-4 py-6 pb-14">
      {/* Mobile-First Header */}
      <header className="mb-5 flex items-start justify-between gap-3">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="inline-flex size-8 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-400 to-emerald-400 text-zinc-950 shadow-sm shadow-cyan-500/20">
              <FileCheck2 className="size-4.5 stroke-[2.25]" />
            </span>
            <h1 className="text-lg font-bold tracking-tight text-zinc-50">
              ATS Resume Optimizer
            </h1>
          </div>
          <p className="text-xs leading-snug text-zinc-400">
            Check your ATS match score &amp; rewrite weak resume bullets in
            seconds
          </p>
        </div>

        <ApiKeyDialog
          customApiKey={customApiKey}
          onSaveKey={handleSaveApiKey}
        />
      </header>

      {/* 1-Click Sample Data Bar */}
      <div className="mb-3 flex items-center gap-2">
        <Button
          type="button"
          variant="outline"
          onClick={handleLoadSample}
          className="h-9 flex-1 border-cyan-500/35 bg-cyan-500/10 text-xs font-medium text-cyan-300 hover:border-cyan-400/60 hover:bg-cyan-500/20 hover:text-cyan-200"
        >
          <Wand2 className="size-3.5 text-cyan-400" />
          Load Sample Resume &amp; JD
        </Button>

        {hasInputs && (
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={handleClear}
            aria-label="Clear inputs"
            title="Clear inputs"
            className="h-9 w-9 shrink-0 border border-zinc-800 bg-zinc-900 text-zinc-400 hover:bg-zinc-800 hover:text-zinc-200"
          >
            <RotateCcw className="size-3.5" />
          </Button>
        )}
      </div>

      {/* Dual Input Tabs */}
      <Card className="mb-4 border-zinc-800 bg-zinc-900/90 ring-0">
        <CardContent className="pt-1">
          <Tabs value={activeTab} onValueChange={setActiveTab}>
            <TabsList className="grid h-9 w-full grid-cols-2 bg-zinc-950 p-1">
              <TabsTrigger
                value="resume"
                className="gap-1.5 text-xs text-zinc-400 data-active:bg-zinc-800 data-active:text-zinc-50"
              >
                <FileText className="size-3.5 text-cyan-400" />
                Your Resume
                {resume.trim().length > 0 && (
                  <span
                    aria-hidden="true"
                    className="size-1.5 rounded-full bg-emerald-400"
                  />
                )}
              </TabsTrigger>
              <TabsTrigger
                value="jd"
                className="gap-1.5 text-xs text-zinc-400 data-active:bg-zinc-800 data-active:text-zinc-50"
              >
                <Briefcase className="size-3.5 text-emerald-400" />
                Target Job Description
                {jobDescription.trim().length > 0 && (
                  <span
                    aria-hidden="true"
                    className="size-1.5 rounded-full bg-emerald-400"
                  />
                )}
              </TabsTrigger>
            </TabsList>

            <TabsContent value="resume" className="mt-3 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <input
                  ref={resumeFileInputRef}
                  type="file"
                  accept={ACCEPTED_FILE_TYPES}
                  onChange={(e) => handleFileUpload(e, "resume")}
                  className="hidden"
                />
                <Button
                  type="button"
                  size="xs"
                  variant="outline"
                  disabled={parsingTarget === "resume"}
                  onClick={() => resumeFileInputRef.current?.click()}
                  className="border-zinc-700 bg-zinc-950 text-xs text-zinc-300 hover:border-cyan-500/50 hover:bg-zinc-800 hover:text-cyan-200"
                >
                  {parsingTarget === "resume" ? (
                    <>
                      <Loader2 className="size-3 animate-spin" />
                      Reading file...
                    </>
                  ) : (
                    <>
                      <FileUp className="size-3 text-cyan-400" />
                      Upload TXT / PDF / DOC / DOCX
                    </>
                  )}
                </Button>

                {resumeFileName && (
                  <span className="truncate text-[11px] text-emerald-400">
                    {resumeFileName}
                  </span>
                )}
              </div>

              <textarea
                value={resume}
                onChange={(e) => setResume(e.target.value)}
                placeholder="Paste your current resume text here or upload a .txt, .pdf, .doc, or .docx file..."
                rows={9}
                className="w-full resize-y rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2.5 text-xs leading-relaxed text-zinc-100 placeholder:text-zinc-600 focus:border-cyan-500/70 focus:ring-2 focus:ring-cyan-500/20 focus:outline-none sm:text-sm"
              />
              <div className="flex items-center justify-between text-[11px] text-zinc-500">
                <span>Supports .txt, .pdf, .doc, and .docx</span>
                <span className="font-mono">{resume.length} chars</span>
              </div>
            </TabsContent>

            <TabsContent value="jd" className="mt-3 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <input
                  ref={jdFileInputRef}
                  type="file"
                  accept={ACCEPTED_FILE_TYPES}
                  onChange={(e) => handleFileUpload(e, "jd")}
                  className="hidden"
                />
                <Button
                  type="button"
                  size="xs"
                  variant="outline"
                  disabled={parsingTarget === "jd"}
                  onClick={() => jdFileInputRef.current?.click()}
                  className="border-zinc-700 bg-zinc-950 text-xs text-zinc-300 hover:border-emerald-500/50 hover:bg-zinc-800 hover:text-emerald-200"
                >
                  {parsingTarget === "jd" ? (
                    <>
                      <Loader2 className="size-3 animate-spin" />
                      Reading file...
                    </>
                  ) : (
                    <>
                      <FileUp className="size-3 text-emerald-400" />
                      Upload TXT / PDF / DOC / DOCX
                    </>
                  )}
                </Button>

                {jdFileName && (
                  <span className="truncate text-[11px] text-emerald-400">
                    {jdFileName}
                  </span>
                )}
              </div>

              <textarea
                value={jobDescription}
                onChange={(e) => setJobDescription(e.target.value)}
                placeholder="Paste the target job description here or upload a file..."
                rows={9}
                className="w-full resize-y rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2.5 text-xs leading-relaxed text-zinc-100 placeholder:text-zinc-600 focus:border-emerald-500/70 focus:ring-2 focus:ring-emerald-500/20 focus:outline-none sm:text-sm"
              />
              <div className="flex items-center justify-between text-[11px] text-zinc-500">
                <span>Include required skills &amp; qualifications</span>
                <span className="font-mono">{jobDescription.length} chars</span>
              </div>
            </TabsContent>
          </Tabs>

          <Button
            type="button"
            onClick={handleAnalyze}
            disabled={isLoading || parsingTarget !== null}
            className="mt-4 h-10 w-full bg-gradient-to-r from-cyan-400 to-emerald-400 text-sm font-semibold text-zinc-950 shadow-md shadow-cyan-500/10 hover:from-cyan-300 hover:to-emerald-300 disabled:opacity-60"
          >
            {isLoading ? (
              <>
                <Loader2 className="size-4 animate-spin" />
                Analyzing Resume Match...
              </>
            ) : (
              <>
                <Sparkles className="size-4" />
                Analyze &amp; Optimize Resume
              </>
            )}
          </Button>
        </CardContent>
      </Card>

      {/* Friendly Error Banner */}
      {error && (
        <div
          role="alert"
          className="mb-4 flex items-start gap-2.5 rounded-xl border border-rose-500/40 bg-rose-500/10 p-3 text-xs leading-relaxed text-rose-200"
        >
          <AlertCircle className="mt-0.5 size-4 shrink-0 text-rose-400" />
          <span>{error}</span>
        </div>
      )}

      {/* Structured AI Analysis Output */}
      <div ref={resultsRef}>
        {result && (
          <AnalysisResults
            key={analysisId}
            result={result}
            resumeText={resume}
            onApplyToResume={handleApplyToResume}
          />
        )}
      </div>
    </main>
  )
}
