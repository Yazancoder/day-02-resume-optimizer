import { Document, Packer, Paragraph, TextRun } from "docx"
import { jsPDF } from "jspdf"
import type { BulletRewrite } from "@/lib/ats-types"

function normalizeForMatch(text: string): string {
  return text
    .replace(/^[\s•\-*▪◦]+/, "")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase()
}

function stripBulletPrefix(text: string): string {
  return text.replace(/^[\s•\-*▪◦]+/, "").trim()
}

export function applySelectedRewrites(
  resumeText: string,
  rewrites: BulletRewrite[],
  selectedIndices: Set<number>
): { updatedText: string; appliedCount: number } {
  const lines = resumeText.split("\n")
  let appliedCount = 0

  rewrites.forEach((item, idx) => {
    if (!selectedIndices.has(idx)) return

    const cleanRewrite = stripBulletPrefix(item.rewritten)
    const targetNorm = normalizeForMatch(item.original)
    if (!targetNorm) return

    // 1. Try direct line match (ignoring bullet symbol and extra whitespace)
    const lineIdx = lines.findIndex((line) => {
      const lineNorm = normalizeForMatch(line)
      return (
        lineNorm === targetNorm ||
        (lineNorm.length > 20 &&
          (lineNorm.includes(targetNorm) || targetNorm.includes(lineNorm)))
      )
    })

    if (lineIdx !== -1) {
      const bulletMatch = lines[lineIdx].match(/^(\s*[•\-*▪◦]\s+)/)
      const prefix = bulletMatch ? bulletMatch[1] : "- "
      lines[lineIdx] = `${prefix}${cleanRewrite}`
      appliedCount += 1
      return
    }

    // 2. Fallback: word-overlap best match across lines
    const targetWords = new Set(
      targetNorm.split(" ").filter((w) => w.length > 3)
    )
    let bestIdx = -1
    let bestScore = 0

    if (targetWords.size > 0) {
      lines.forEach((line, i) => {
        const lineNorm = normalizeForMatch(line)
        if (lineNorm.length < 15) return
        let hits = 0
        targetWords.forEach((word) => {
          if (lineNorm.includes(word)) hits += 1
        })
        const score = hits / targetWords.size
        if (score > bestScore) {
          bestScore = score
          bestIdx = i
        }
      })
    }

    if (bestIdx !== -1 && bestScore >= 0.55) {
      const bulletMatch = lines[bestIdx].match(/^(\s*[•\-*▪◦]\s+)/)
      const prefix = bulletMatch ? bulletMatch[1] : "- "
      lines[bestIdx] = `${prefix}${cleanRewrite}`
      appliedCount += 1
    }
  })

  return {
    updatedText: lines.join("\n"),
    appliedCount,
  }
}

function isSectionHeading(line: string): boolean {
  const trimmed = line.trim()
  return (
    trimmed.length >= 3 &&
    trimmed.length <= 40 &&
    /^[A-Z0-9\s&/]+$/.test(trimmed) &&
    /[A-Z]/.test(trimmed)
  )
}

function triggerDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob)
  const link = document.createElement("a")
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)
}

export async function exportResumeAsDocx(
  resumeText: string,
  filename = "optimized-resume.docx"
) {
  const lines = resumeText.split("\n")
  const paragraphs: Paragraph[] = []

  lines.forEach((rawLine, index) => {
    const trimmed = rawLine.trim()
    if (!trimmed) {
      paragraphs.push(new Paragraph({ text: "", spacing: { after: 80 } }))
      return
    }

    if (index === 0) {
      paragraphs.push(
        new Paragraph({
          children: [
            new TextRun({
              text: trimmed,
              bold: true,
              size: 28,
              font: "Calibri",
            }),
          ],
          spacing: { after: 80 },
        })
      )
      return
    }

    if (isSectionHeading(trimmed)) {
      paragraphs.push(
        new Paragraph({
          children: [
            new TextRun({
              text: trimmed,
              bold: true,
              size: 22,
              font: "Calibri",
            }),
          ],
          spacing: { before: 180, after: 60 },
        })
      )
      return
    }

    if (/^[•\-*▪◦]\s+/.test(trimmed)) {
      paragraphs.push(
        new Paragraph({
          children: [
            new TextRun({
              text: stripBulletPrefix(trimmed),
              size: 21,
              font: "Calibri",
            }),
          ],
          bullet: { level: 0 },
          spacing: { after: 60 },
        })
      )
      return
    }

    paragraphs.push(
      new Paragraph({
        children: [
          new TextRun({
            text: trimmed,
            size: 21,
            font: "Calibri",
          }),
        ],
        spacing: { after: 60 },
      })
    )
  })

  const doc = new Document({
    sections: [
      {
        properties: {
          page: {
            margin: {
              top: 720,
              right: 720,
              bottom: 720,
              left: 720,
            },
          },
        },
        children: paragraphs,
      },
    ],
  })

  const blob = await Packer.toBlob(doc)
  triggerDownload(blob, filename)
}

export function exportResumeAsPdf(
  resumeText: string,
  filename = "optimized-resume.pdf"
) {
  const doc = new jsPDF({
    orientation: "portrait",
    unit: "pt",
    format: "letter",
  })

  const margin = 48
  const pageWidth = doc.internal.pageSize.getWidth()
  const pageHeight = doc.internal.pageSize.getHeight()
  const maxWidth = pageWidth - margin * 2
  let y = margin

  const lines = resumeText.split("\n")

  lines.forEach((rawLine, index) => {
    const trimmed = rawLine.trim()
    if (!trimmed) {
      y += 8
      return
    }

    let fontSize = 10.5
    let isBold = false
    let indent = 0
    let textToRender = trimmed

    if (index === 0) {
      fontSize = 15
      isBold = true
    } else if (isSectionHeading(trimmed)) {
      fontSize = 11.5
      isBold = true
      y += 6
    } else if (/^[•\-*▪◦]\s+/.test(trimmed)) {
      indent = 12
      textToRender = `•  ${stripBulletPrefix(trimmed)}`
    }

    doc.setFont("helvetica", isBold ? "bold" : "normal")
    doc.setFontSize(fontSize)

    const wrapped = doc.splitTextToSize(textToRender, maxWidth - indent) as string[]
    const lineHeight = fontSize * 1.35

    wrapped.forEach((segment) => {
      if (y + lineHeight > pageHeight - margin) {
        doc.addPage()
        y = margin
      }
      doc.text(segment, margin + indent, y)
      y += lineHeight
    })

    y += 2
  })

  doc.save(filename)
}
