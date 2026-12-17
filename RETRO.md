# TokenWise — Retrospective (`RETRO.md`)

## 1. The hardest bug you hit, and how you found it: what you suspected, what you tried, what worked.
The sneakiest bug I ran into happened right when I connected my live Supabase project. Sign-up and login worked right away — my email appeared in the header and middleware let me through — yet `/workspaces` immediately showed *"Unable to load your saved workspaces right now."* My first guess was an RLS bug on `auth.uid() = user_id` or bad PostgREST syntax on `workspace_workloads(count)`. After staring at the policies and finding nothing wrong, I checked the project-creation settings I'd clicked in Supabase: *"Grant API access to new tables automatically"* was turned off. That meant Postgres had RLS policies enabled, but the `authenticated` role didn't even have basic `GRANT SELECT, INSERT, UPDATE, DELETE` table permissions on the new migration tables. Adding explicit `GRANT` lines in SQL fixed it on the first try.

A second surprise hit during the final `npm run build`: exporting a helper function (`sanitizeRedirectPath`) from `src/app/auth/callback/route.ts` worked in Vitest and `tsc --noEmit`, then failed Next.js 15's route field check. Moving that helper into `src/lib/supabase/config.ts` and switching `FileBudgetStore` to `os.tmpdir()` for Vercel fixed both before deployment.

## 2. A decision you reversed during the week, and what changed your mind.
When I started Day 3, I wanted every single model in our dropdown to show a clean monthly dollar cost so the UI looked full and polished. Halfway through checking the actual official pricing pages for OpenAI, Anthropic, Mistral, DeepSeek, Groq, and Together AI, I ran into reality: `gpt-4o` and `o3-mini` had deprecation/shutdown dates, Groq's Llama models required an Enterprise sales call, `gpt-4.1` had conflicting tier rates in the docs, and DeepSeek prices changed by 50% depending on peak UTC hours. Guessing numbers or averaging tiers just to fill a chart would quietly lie to someone trusting the calculator with real money.

So I reversed that decision and built explicit `unknown`, `unavailable`, and `not_applicable` states instead, kept deprecated models out of upgrade/downgrade suggestions, and labeled incomplete totals as **Partial Estimate**. I also reversed my Day 5 flow slightly on Day 6: after building full login + `/workspaces`, I realized asking cold visitors to create a password before saving a report added needless friction, so I added a zero-login email form right below the results dashboard.

## 3. How your intake prompt evolved: show one input that broke an early version and how you fixed it.
Early on, testing this exact plain-English input broke our assumptions silently:
> *"We run a customer support chatbot using OpenAI models, handling approximately 40,000 chats per month. Our average prompt contains 2,000 input tokens and 500 output tokens. We also classify around 200,000 support tickets every month."*

Because our structured JSON schema included a `qualityRequirement` enum, Gemini felt forced to fill it in and guessed `"good_enough"` or `"cheapest_that_works"` even though the user never said a word about quality! Downstream, that fake guess would push someone toward aggressively downgrading a sensitive chatbot. I fixed it by wrapping user text inside `<untrusted_workload_description>` tags to block prompt injection, making `qualityRequirement` nullable in the Zod extraction schema, explicitly telling the prompt never to infer quality unless the text actually mentions it, and adding unit tests in `extraction-validator.test.ts` to lock that behavior down.

## 4. How you used AI coding tools: which ones, for what, what you didn't trust them with, and one time they were wrong and you caught it.
I used Antigravity (Google DeepMind's coding agent) throughout the week alongside VS Code and Chrome/Supabase testing to scaffold Next.js routes, Tailwind components, Zod schemas, SQL migrations, and Vitest test files quickly.

I never trusted AI output blindly in three areas: (1) **model prices and deprecation dates** — I made sure every rate had an official source URL or stayed `unknown`; (2) **financial math** — I kept Gemini strictly out of cost calculation and wrote `BigInt` unit tests by hand to verify caching/batching formulas; and (3) **database permissions** — mocked tests don't prove live Postgres works.

Two clear mistakes I caught during testing: first, on Day 2, the live Gemini extractor invented `qualityRequirement` values when none were given, which only showed up when I inspected real API responses in the browser. Second, on Day 5, the generated SQL migration forgot explicit table `GRANT`s for `authenticated` when Supabase auto-grants are disabled, breaking `/workspaces` live until we patched the SQL.

## 5. Self-rating (1 to 10) with one sentence of reasoning each
- **Discipline: 8/10** — Stuck to daily milestones from Dec 12 to Dec 16, though Day 5 and Day 6 ended up merged into one busy final stretch before submission.
- **Code Quality: 9/10** — Kept everything strictly typed, separated pure calculation logic from UI components, and backed features with 89 passing automated tests.
- **Design Sense: 8/10** — Focused on a clean, readable B2B dashboard with clear provenance tags and zero unnecessary visual clutter.
- **Problem-Solving: 9/10** — Tracked down real issues across Next.js hydration, Postgres table grants, Next route build rules, and serverless filesystem limits.
- **Product Thinking: 8/10** — Chose honesty over fake precision (`Pricing unavailable`, non-double-counted levers, and zero-login report sharing), though user interview outreach started a bit too late in the week.
