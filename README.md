# TokenWise — AI API Cost Optimizer

**Tagline:** *Understand your AI spending. Optimize every token.*

TokenWise is a SaaS web application that helps developers, startups, and engineering teams analyze their LLM API usage, understand workload economics, and discover cost optimization opportunities across providers, caching, batching, and model routing.

---

## Current Implementation Status

**Current Milestone:** Day 1 — Project Foundation & Workload Input Interface

### Completed (Day 1)
- Next.js (App Router) + TypeScript + Tailwind CSS + shadcn/ui foundation
- Responsive SaaS layout (Header with mobile navigation, Hero section, Workload Optimizer, Plain-English Intake placeholder, How It Works, and Documentation page)
- Centralized provider and model configuration supporting 6 providers:
  - OpenAI
  - Anthropic
  - Google Gemini
  - Mistral
  - DeepSeek
  - Hosted Open-Weight Models (Groq / Together)
- Multi-row interactive workload input form powered by React Hook Form and Zod validation
- Dynamic provider-to-model selection, workload summary bar, example data loader, form reset, and row management
- Hydration-safe `localStorage` persistence with graceful handling of malformed stored payloads and explicit data clearing
- Plain-English workload intake UI placeholder (marked for Day 2 LLM integration)
- Vitest unit and component test suite

### Upcoming Work
- **Day 2:** AI-powered plain-English workload extraction and server-side schema validation
- **Future Milestones:** Verified official provider pricing catalog, baseline cost engine, model/caching/batching/routing recommendations, Recharts analytics visualizations, and Supabase-backed report persistence & sharing

---

## Technology Stack

- **Framework:** Next.js (App Router)
- **Language:** TypeScript (strict mode)
- **Styling & UI:** Tailwind CSS, shadcn/ui primitives, Lucide icons
- **Forms & Validation:** React Hook Form, `@hookform/resolvers`, Zod
- **Testing:** Vitest, Testing Library (`@testing-library/react`, `@testing-library/jest-dom`), jsdom
- **Planned Integrations:** Recharts (analytics visualizations), Supabase (report storage & sharing)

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

2. Configure environment variables (optional on Day 1; required for upcoming AI and Supabase milestones):
   ```bash
   cp .env.example .env.local
   ```

3. Run the development server:
   ```bash
   npm run dev
   ```
   Open [http://localhost:3000](http://localhost:3000) in your browser.

### Available Scripts

- `npm run dev` — Start the Next.js development server
- `npm run build` — Build the production bundle
- `npm run start` — Start the production server
- `npm run typecheck` — Run TypeScript compiler checks (`tsc --noEmit`)
- `npm run lint` — Run ESLint checks
- `npm test` — Run the Vitest test suite
