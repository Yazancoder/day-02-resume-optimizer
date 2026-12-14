import { NextResponse } from "next/server"
import mammoth from "mammoth"
import { extractText } from "unpdf"
import WordExtractor from "word-extractor"

const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024 // 5 MB

function normalizeExtractedText(raw: string): string {
  return raw
    .replace(/\r\n/g, "\n")
    .replace(/\r/g, "\n")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim()
}

export async function POST(request: Request) {
  try {
    const formData = await request.formData().catch(() => null)
    const file = formData?.get("file")

    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: "No file was uploaded. Please choose a .txt, .pdf, .doc, or .docx file." },
        { status: 400 }
      )
    }

    if (file.size === 0) {
      return NextResponse.json(
        { error: "The uploaded file is empty." },
        { status: 400 }
      )
    }

    if (file.size > MAX_FILE_SIZE_BYTES) {
      return NextResponse.json(
        { error: "File is too large. Please upload a file smaller than 5 MB." },
        { status: 400 }
      )
    }

    const fileName = file.name.toLowerCase()
    const ext = fileName.split(".").pop() ?? ""
    const arrayBuffer = await file.arrayBuffer()
    let extracted = ""

    if (ext === "txt" || ext === "md") {
      extracted = await file.text()
    } else if (ext === "pdf") {
      const { text } = await extractText(new Uint8Array(arrayBuffer), {
        mergePages: true,
      })
      extracted = text ?? ""
    } else if (ext === "docx") {
      const result = await mammoth.extractRawText({
        buffer: Buffer.from(arrayBuffer),
      })
      extracted = result.value
    } else if (ext === "doc") {
      const extractor = new WordExtractor()
      const doc = await extractor.extract(Buffer.from(arrayBuffer))
      extracted = doc.getBody()
    } else {
      return NextResponse.json(
        {
          error:
            "Unsupported file format. Please upload a .txt, .pdf, .doc, or .docx file.",
        },
        { status: 415 }
      )
    }

    const cleanText = normalizeExtractedText(extracted)

    if (!cleanText) {
      return NextResponse.json(
        {
          error:
            "Could not extract readable text from this file. If it is a scanned image PDF, please paste the text directly.",
        },
        { status: 422 }
      )
    }

    return NextResponse.json({
      text: cleanText,
      fileName: file.name,
    })
  } catch {
    return NextResponse.json(
      {
        error:
          "Failed to read the uploaded file. Please verify it is not corrupted or password-protected.",
      },
      { status: 500 }
    )
  }
}
