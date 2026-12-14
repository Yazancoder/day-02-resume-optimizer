"use client"

import * as React from "react"
import {
  AlertTriangle,
  ArrowDown,
  Check,
  CheckSquare,
  Copy,
  CopyCheck,
  Download,
  FileDown,
  Sparkles,
  Square,
  Target,
} from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import type { AtsAnalysisResult } from "@/lib/ats-types"
import {
  applySelectedRewrites,
  exportResumeAsDocx,
  exportResumeAsPdf,
} from "@/lib/resume-export"

interface AnalysisResultsProps {
  result: AtsAnalysisResult
  resumeText: string
  onApplyToResume: (updatedResume: string, appliedCount: number) => void
}

function getScoreTheme(score: number) {
  if (score >= 80) {
    return {
      ring: "stroke-emerald-400",
      text: "text-emerald-400",
      badge: "border-emerald-500/40 bg-emerald-500/15 text-emerald-300",
      glow: "from-emerald-500/15 via-cyan-500/5 to-transparent",
    }
  }
  if (score >= 65) {
    return {
      ring: "stroke-cyan-400",
      text: "text-cyan-400",
      badge: "border-cyan-500/40 bg-cyan-500/15 text-cyan-300",
      glow: "from-cyan-500/15 via-emerald-500/5 to-transparent",
    }
  }
  if (score >= 45) {
    return {
      ring: "stroke-amber-400",
      text: "text-amber-400",
      badge: "border-amber-500/40 bg-amber-500/15 text-amber-300",
      glow: "from-amber-500/15 via-transparent to-transparent",
    }
  }
  return {
    ring: "stroke-rose-400",
    text: "text-rose-400",
    badge: "border-rose-500/40 bg-rose-500/15 text-rose-300",
    glow: "from-rose-500/15 via-transparent to-transparent",
  }
}

export function AnalysisResults({
  result,
  resumeText,
  onApplyToResume,
}: AnalysisResultsProps) {
  const [copiedIndex, setCopiedIndex] = React.useState<number | null>(null)
  const [copiedAll, setCopiedAll] = React.useState(false)
  const [selectedIndices, setSelectedIndices] = React.useState<Set<number>>(
    () => new Set(result.bulletRewrites.map((_, i) => i))
  )
  const [exportStatus, setExportStatus] = React.useState<string | null>(null)
  const [isExportingDocx, setIsExportingDocx] = React.useState(false)

  const theme = getScoreTheme(result.matchScore)
  const radius = 34
  const circumference = 2 * Math.PI * radius
  const dashOffset =
    circumference - (result.matchScore / 100) * circumference

  async function copyText(text: string, index: number | "all") {
    try {
      await navigator.clipboard.writeText(text)
      if (index === "all") {
        setCopiedAll(true)
        setTimeout(() => setCopiedAll(false), 1800)
      } else {
        setCopiedIndex(index)
        setTimeout(() => setCopiedIndex(null), 1800)
      }
    } catch {
      // Clipboard API may be unavailable in restricted contexts
    }
  }

  function toggleSelection(index: number) {
    setSelectedIndices((prev) => {
      const next = new Set(prev)
      if (next.has(index)) {
        next.delete(index)
      } else {
        next.add(index)
      }
      return next
    })
  }

  function toggleSelectAll() {
    if (selectedIndices.size === result.bulletRewrites.length) {
      setSelectedIndices(new Set())
    } else {
      setSelectedIndices(new Set(result.bulletRewrites.map((_, i) => i)))
    }
  }

  function showTemporaryStatus(msg: string) {
    setExportStatus(msg)
    setTimeout(() => setExportStatus(null), 2600)
  }

  function handleApplyOnly() {
    const { updatedText, appliedCount } = applySelectedRewrites(
      resumeText,
      result.bulletRewrites,
      selectedIndices
    )
    onApplyToResume(updatedText, appliedCount)
    showTemporaryStatus(
      appliedCount > 0
        ? `Applied ${appliedCount} rewrite${appliedCount > 1 ? "s" : ""} to your resume.`
        : "No matching bullets were replaced (0 selected or text differed)."
    )
  }

  async function handleExportDocx() {
    setIsExportingDocx(true)
    try {
      const { updatedText, appliedCount } = applySelectedRewrites(
        resumeText,
        result.bulletRewrites,
        selectedIndices
      )
      await exportResumeAsDocx(updatedText)
      showTemporaryStatus(
        `Exported DOCX with ${appliedCount} applied rewrite${appliedCount === 1 ? "" : "s"}.`
      )
    } finally {
      setIsExportingDocx(false)
    }
  }

  function handleExportPdf() {
    const { updatedText, appliedCount } = applySelectedRewrites(
      resumeText,
      result.bulletRewrites,
      selectedIndices
    )
    exportResumeAsPdf(updatedText)
    showTemporaryStatus(
      `Exported PDF with ${appliedCount} applied rewrite${appliedCount === 1 ? "" : "s"}.`
    )
  }

  const allRewritesText = result.bulletRewrites
    .map((item) => `• ${item.rewritten}`)
    .join("\n")

  const allSelected =
    result.bulletRewrites.length > 0 &&
    selectedIndices.size === result.bulletRewrites.length

  return (
    <section className="space-y-4 animate-in fade-in-0 slide-in-from-bottom-2 duration-300">
      {/* ATS Match Score Card */}
      <Card className="relative overflow-hidden border-zinc-800 bg-zinc-900/90 ring-0">
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute inset-0 bg-gradient-to-br ${theme.glow}`}
        />
        <CardHeader className="relative pb-2">
          <div className="flex items-center justify-between gap-2">
            <CardTitle className="flex items-center gap-2 text-sm font-semibold tracking-tight text-zinc-100">
              <Target className="size-4 text-cyan-400" />
              ATS Match Score
            </CardTitle>
            <Badge
              variant="outline"
              className={`h-6 px-2.5 text-xs font-medium ${theme.badge}`}
            >
              {result.statusLabel}
            </Badge>
          </div>
        </CardHeader>

        <CardContent className="relative flex items-center gap-4 pt-1">
          <div className="relative flex size-22 shrink-0 items-center justify-center">
            <svg className="size-22 -rotate-90" viewBox="0 0 80 80">
              <circle
                cx="40"
                cy="40"
                r={radius}
                fill="none"
                strokeWidth="7"
                className="stroke-zinc-800"
              />
              <circle
                cx="40"
                cy="40"
                r={radius}
                fill="none"
                strokeWidth="7"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={dashOffset}
                className={`${theme.ring} transition-all duration-700 ease-out`}
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span
                className={`font-mono text-xl font-bold tracking-tight ${theme.text}`}
              >
                {result.matchScore}%
              </span>
            </div>
          </div>

          <p className="text-xs leading-relaxed text-zinc-300 sm:text-sm">
            {result.executiveVerdict}
          </p>
        </CardContent>
      </Card>

      {/* Missing Keywords Section */}
      <Card className="border-zinc-800 bg-zinc-900/90 ring-0">
        <CardHeader className="pb-2">
          <CardTitle className="flex items-center gap-2 text-sm font-semibold text-zinc-100">
            <AlertTriangle className="size-4 text-amber-400" />
            Missing High-Impact Keywords
          </CardTitle>
          <CardDescription className="text-xs text-zinc-400">
            Terms emphasized in the job description that are missing or weak in
            your resume.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {result.missingKeywords.length > 0 ? (
            <div className="flex flex-wrap gap-1.5">
              {result.missingKeywords.map((keyword, idx) => {
                const isHighPriority = idx < 4
                return (
                  <Badge
                    key={`${keyword}-${idx}`}
                    variant="outline"
                    className={
                      isHighPriority
                        ? "h-6 border-rose-500/40 bg-rose-500/12 px-2.5 text-xs text-rose-300"
                        : "h-6 border-amber-500/35 bg-amber-500/10 px-2.5 text-xs text-amber-300"
                    }
                  >
                    {keyword}
                  </Badge>
                )
              })}
            </div>
          ) : (
            <p className="text-xs text-emerald-400">
              Great coverage — no major missing keywords detected!
            </p>
          )}
        </CardContent>
      </Card>

      {/* Bullet Point Rewrites */}
      <div className="space-y-3 pt-1">
        <div className="flex flex-wrap items-center justify-between gap-2 px-0.5">
          <div className="flex items-center gap-2">
            <Sparkles className="size-4 text-emerald-400" />
            <h2 className="text-sm font-semibold text-zinc-100">
              Bullet Point Rewrites
            </h2>
          </div>

          {result.bulletRewrites.length > 0 && (
            <div className="flex items-center gap-1.5">
              <Button
                type="button"
                size="xs"
                variant="ghost"
                onClick={toggleSelectAll}
                className="text-xs text-zinc-400 hover:bg-zinc-800 hover:text-zinc-100"
              >
                {allSelected ? "Deselect All" : "Select All"}
              </Button>
              <Button
                type="button"
                size="xs"
                variant="outline"
                onClick={() => copyText(allRewritesText, "all")}
                className="border-zinc-700 bg-zinc-900 text-xs text-zinc-200 hover:border-cyan-500/50 hover:bg-zinc-800 hover:text-cyan-300"
              >
                {copiedAll ? (
                  <>
                    <CopyCheck className="size-3.5 text-emerald-400" />
                    Copied All
                  </>
                ) : (
                  <>
                    <Copy className="size-3.5" />
                    Copy All
                  </>
                )}
              </Button>
            </div>
          )}
        </div>

        <div className="space-y-3">
          {result.bulletRewrites.map((item, idx) => {
            const isCopied = copiedIndex === idx
            const isSelected = selectedIndices.has(idx)
            return (
              <Card
                key={idx}
                className={`ring-0 transition-colors ${
                  isSelected
                    ? "border-emerald-500/40 bg-zinc-900/95"
                    : "border-zinc-800/80 bg-zinc-900/55 opacity-80"
                }`}
              >
                <CardContent className="space-y-2.5 pt-1">
                  {/* Selection Bar */}
                  <div className="flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => toggleSelection(idx)}
                      className={`inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-xs font-medium transition-colors ${
                        isSelected
                          ? "bg-emerald-500/15 text-emerald-300 hover:bg-emerald-500/25"
                          : "bg-zinc-800 text-zinc-400 hover:bg-zinc-700 hover:text-zinc-200"
                      }`}
                    >
                      {isSelected ? (
                        <CheckSquare className="size-3.5 text-emerald-400" />
                      ) : (
                        <Square className="size-3.5 text-zinc-500" />
                      )}
                      {isSelected ? "Apply Change" : "Keep Original"}
                    </button>

                    <span className="font-mono text-[10px] text-zinc-500">
                      #{idx + 1}
                    </span>
                  </div>

                  {/* Original */}
                  <div className="rounded-lg border border-rose-500/20 bg-rose-500/5 p-2.5">
                    <div className="mb-1 text-[10px] font-semibold tracking-wider text-rose-400 uppercase">
                      Before (Weak)
                    </div>
                    <p
                      className={`text-xs leading-relaxed ${
                        isSelected
                          ? "text-zinc-400 line-through decoration-rose-500/40"
                          : "text-zinc-200"
                      }`}
                    >
                      {item.original}
                    </p>
                  </div>

                  <div className="flex justify-center">
                    <ArrowDown className="size-3.5 text-zinc-600" />
                  </div>

                  {/* Rewritten */}
                  <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/8 p-2.5">
                    <div className="mb-1 flex items-center justify-between gap-2">
                      <span className="text-[10px] font-semibold tracking-wider text-emerald-400 uppercase">
                        After (ATS-Optimized)
                      </span>
                      <Button
                        type="button"
                        size="xs"
                        variant="ghost"
                        onClick={() => copyText(item.rewritten, idx)}
                        className="h-6 px-2 text-xs text-zinc-300 hover:bg-emerald-500/15 hover:text-emerald-200"
                      >
                        {isCopied ? (
                          <>
                            <Check className="size-3 text-emerald-400" />
                            Copied
                          </>
                        ) : (
                          <>
                            <Copy className="size-3" />
                            Copy
                          </>
                        )}
                      </Button>
                    </div>
                    <p className="text-xs leading-relaxed font-medium text-zinc-100 sm:text-sm">
                      {item.rewritten}
                    </p>
                  </div>

                  {item.rationale && (
                    <p className="text-[11px] leading-relaxed text-zinc-400">
                      <span className="font-medium text-cyan-400">Why: </span>
                      {item.rationale}
                    </p>
                  )}
                </CardContent>
              </Card>
            )
          })}
        </div>
      </div>

      {/* Apply & Export Card */}
      {result.bulletRewrites.length > 0 && (
        <Card className="border-cyan-500/30 bg-zinc-900/95 ring-0">
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between gap-2">
              <CardTitle className="flex items-center gap-2 text-sm font-semibold text-zinc-100">
                <FileDown className="size-4 text-cyan-400" />
                Apply &amp; Export Resume
              </CardTitle>
              <Badge
                variant="outline"
                className="border-zinc-700 bg-zinc-950 font-mono text-[11px] text-zinc-300"
              >
                {selectedIndices.size}/{result.bulletRewrites.length} selected
              </Badge>
            </div>
            <CardDescription className="text-xs text-zinc-400">
              Export your resume with the selected rewrites applied (unselected
              bullets remain unchanged).
            </CardDescription>
          </CardHeader>

          <CardContent className="space-y-2.5">
            <div className="grid grid-cols-2 gap-2">
              <Button
                type="button"
                onClick={handleExportDocx}
                disabled={isExportingDocx}
                className="h-9 bg-cyan-500 text-xs font-semibold text-zinc-950 hover:bg-cyan-400"
              >
                <Download className="size-3.5" />
                {isExportingDocx ? "Exporting..." : "Export DOCX"}
              </Button>
              <Button
                type="button"
                onClick={handleExportPdf}
                className="h-9 bg-emerald-500 text-xs font-semibold text-zinc-950 hover:bg-emerald-400"
              >
                <Download className="size-3.5" />
                Export PDF
              </Button>
            </div>

            <Button
              type="button"
              variant="outline"
              onClick={handleApplyOnly}
              className="h-8 w-full border-zinc-700 bg-zinc-950 text-xs text-zinc-200 hover:bg-zinc-800 hover:text-zinc-50"
            >
              <Check className="size-3.5 text-emerald-400" />
              Apply Selected Changes to Resume Editor
            </Button>

            {exportStatus && (
              <p className="text-center text-xs font-medium text-emerald-400">
                {exportStatus}
              </p>
            )}
          </CardContent>
        </Card>
      )}
    </section>
  )
}
