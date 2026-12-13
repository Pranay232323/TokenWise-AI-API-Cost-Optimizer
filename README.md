# TokenWise — AI API Cost Optimizer

**Tagline:** *Understand your AI spending. Optimize every token.*

TokenWise is a SaaS web application that helps developers, startups, and engineering teams analyze their LLM API usage, understand workload economics, and discover cost optimization opportunities across providers, caching, batching, and model routing.

---

## Current Implementation Status

**Current Milestone:** Day 2 — AI-Powered Plain-English Workload Extraction

### Completed (Day 1 + Day 2)
- Next.js (App Router) + TypeScript + Tailwind CSS + shadcn/ui foundation
- Responsive SaaS layout (Header with mobile navigation, Hero, Workload Optimizer, Plain-English AI Intake & Review, How It Works, and `/docs` Documentation page)
- Centralized provider and model configuration supporting 6 providers:
  - OpenAI, Anthropic, Google Gemini, Mistral, DeepSeek, Hosted Open-Weight Models (Groq / Together)
- Multi-row interactive workload input form with React Hook Form + Zod validation + hydration-safe `localStorage` persistence
- **Server-side Gemini AI Extraction (`POST /api/extract-workloads`):**
  - Powered by `@google/genai` (`^3.9.0`) using `gemini-2.5-flash` with structured JSON schema decoding
  - Prompt-injection-resistant prompt engineering (`PROMPTS.md`)
  - Strict Zod output validation mapping strictly to the centralized provider/model catalog
  - Field-level provenance (`provided`, `inferred`, `needs_confirmation`, `missing`), confidence levels, and clarification messages without inventing missing numbers
  - Server-side security & cost controls: 5,000-character max input, per-IP rate limiting, 250 requests/day cap, and a conservative $5/day LLM spend guard
- **Interactive Extraction Review UI:**
  - Review extracted workloads with provenance badges (`Provided by you`, `AI inferred`, `Needs confirmation`, `Missing information`)
  - Edit any extracted field, supply missing values, remove incorrect rows, and confirm via **Use These Workloads** to merge into the optimizer form (preserving existing manual entries) and persist to `localStorage`
  - Graceful error handling and fallback to manual entry when Gemini is unconfigured or unavailable
- Vitest unit and integration test suite (with mocked Gemini calls — no paid API calls during tests)

### Upcoming Work
- **Day 3+:** Verified official provider pricing catalog, deterministic baseline cost calculator, model/caching/batching/routing optimization engine, Recharts cost visualizations, and Supabase report persistence & sharing

---

## Technology Stack

- **Framework:** Next.js (App Router)
- **Language:** TypeScript (strict mode)
- **Styling & UI:** Tailwind CSS, shadcn/ui primitives, Lucide icons
- **AI Integration:** Google Gen AI SDK (`@google/genai`), `gemini-2.5-flash`
- **Forms & Validation:** React Hook Form, `@hookform/resolvers`, Zod
- **Testing:** Vitest, Testing Library (`@testing-library/react`, `@testing-library/jest-dom`), jsdom
- **Planned Integrations:** Recharts (analytics visualizations), Supabase (report storage & sharing, shared budget store)

---

## Environment Variables

Create a `.env.local` file in the project root (see `.env.example`):

```env
# Required for Day 2 AI plain-English workload extraction (server-side only)
GEMINI_API_KEY=your_google_gemini_api_key_here

# Future backend & shared persistence integrations (optional on Day 2)
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
```

> **Security Note:** Never prefix `GEMINI_API_KEY` with `NEXT_PUBLIC_`, never commit `.env.local`, and never expose the key to client components.

---

## Installation and Local Setup

### Prerequisites
- Node.js 20+ (tested on Node v25.2.1)
- npm 10+

### Setup Steps

1. Install dependencies:
   ```bash
   npm install
   ```

2. Configure environment variables for AI extraction:
   ```bash
   cp .env.example .env.local
   ```
   Add your Google AI Studio key to `GEMINI_API_KEY=` in `.env.local`. (Without `GEMINI_API_KEY`, manual workload entry still works completely, and AI extraction displays a graceful unavailable notice.)

3. Run the development server:
   ```bash
   npm run dev
   ```
   Open [http://localhost:3000](http://localhost:3000) in your browser and scroll to **"Describe your AI workload in plain English."** to test extraction.

### Available Scripts

- `npm run dev` — Start the Next.js development server
- `npm run build` — Build the production bundle
- `npm run start` — Start the production server
- `npm run typecheck` — Run TypeScript compiler checks (`tsc --noEmit`)
- `npm run lint` — Run ESLint checks
- `npm test` — Run the Vitest test suite
