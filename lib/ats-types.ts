export interface BulletRewrite {
  original: string
  rewritten: string
  rationale: string
}

export interface AtsAnalysisResult {
  matchScore: number
  statusLabel: "Strong Match" | "Good Potential" | "Needs Tailoring" | "Low Match"
  executiveVerdict: string
  missingKeywords: string[]
  bulletRewrites: BulletRewrite[]
}
