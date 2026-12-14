# ATS Resume & Job Match Optimizer

A mobile-first AI web app that evaluates how well your resume matches a target job description, surfaces missing high-impact ATS keywords, and rewrites weak resume bullets into action-verb, metrics-driven statements in seconds.

## Key Features

- **Server-Side Gemini AI Analysis:** Powered by the `@google/genai` SDK (`gemini-3.8-flash`) with structured JSON schema output via `app/api/optimize-resume/route.ts`.
- **Optional Custom API Key Override:** Users can optionally enter their own free Google AI Studio key in the header settings modal (stored in browser `localStorage` and sent via the `x-custom-api-key` header) without exposing server keys client-side.
- **Mobile-First Dark Zinc UI:** High-contrast dark zinc interface (`max-w-lg mx-auto`) with cyan/emerald accents, dual input tabs (`Your Resume` & `Target Job Description`), file upload support (`.txt`, `.pdf`, `.doc`, `.docx`), and a 1-click **Load Sample Resume & JD** button for instant demos.
- **ATS Match Score Card:** Visual 0–100% score ring, color-coded match status badge, and a 2-sentence executive verdict.
- **Missing Keywords Section:** Red/amber badges highlighting high-impact skills and tools found in the job description but missing from the resume.
- **Before-and-After Bullet Rewrites & Selective Export:** 3–4 tailored bullet point rewrites with per-card **Apply Change / Keep Original** toggles, 1-click **Copy** / **Copy All**, and **Export DOCX** / **Export PDF** buttons that apply only your selected changes.

## Tech Stack

- **Framework:** Next.js (App Router) & React
- **Language:** TypeScript
- **Styling & UI:** Tailwind CSS v4, `@/components/ui` primitives, `lucide-react` icons
- **AI SDK:** `@google/genai` (`gemini-3.8-flash`)

## Environment Setup

Create a `.env.local` file in the project root and add your Google AI Studio Gemini API key:

```bash
GEMINI_API_KEY=your_gemini_api_key_here
```

> **Note:** `GEMINI_API_KEY` is read exclusively on the server inside `app/api/optimize-resume/route.ts` and is never exposed to the browser. Alternatively, users can supply a personal key in the UI settings modal.

## Run Locally

1. Install dependencies:

```bash
npm install
```

2. Start the development server:

```bash
npm run dev
```

3. Open [http://localhost:3000](http://localhost:3000) in your browser.

## Scripts

- `npm run dev` — Start the Next.js development server
- `npm run build` — Build the production bundle
- `npm run start` — Serve the production build
- `npm run typecheck` — Run TypeScript type checking (`tsc --noEmit`)
- `npm run lint` — Run ESLint
