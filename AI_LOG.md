# Tools Used

- **OpenAI Codex** (2025 agentic coding tool) — used as the main build assistant for reading the assignment, converting requirements into a checklist, planning the Next.js App Router structure, implementing components and API routes, and reviewing changes before testing.
- **Google Gemini API** — used inside the app for the AI Picks feature, where a natural-language user prompt is turned into structured movie recommendations and then verified against real TMDB results before display.
- **Playwright** — used for browser-level testing of real user flows, including homepage loading, the 12-card browse grid, AI recommendation results, detail modal behavior, and trailer playback.

# Best Prompts

**Prompt 1:** “Before writing any code, read the assignment like a reviewer would. Extract every hard requirement into a checklist, separate required features from optional polish, and tell me which parts are most likely to fail review if missed. Pay special attention to pagination, repository naming, footer text, README expectations, and the exact AI_LOG.md format. After that, use the checklist to guide the implementation instead of starting from a generic movie-app template.”

*Why it worked: Forced a requirements-first workflow before code generation, surfacing the 12-results pagination rule and AI_LOG format early.*

**Prompt 2:** “My old Netflix GPT project already has the product feel I like: a large featured movie, trailer playback, AI recommendations, and hover interactions. Rebuild that idea as a clean Next.js App Router assignment project using TMDB and Gemini, but keep it disciplined: no Firebase unless required, no exposed API keys, no unnecessary database, responsive layout, exact assignment pagination, favorites in localStorage, and a UI that feels polished but not overdesigned.”

*Why it worked: Preserved the Netflix-style product idea while keeping the implementation within the assignment’s Next.js, public API, and localStorage scope.*

**Prompt 3:** “Now audit the implementation like a skeptical evaluator. Look for cases where the UI appears correct but the underlying logic might violate the spec. Check TMDB paging behavior, exact number of visible cards, search updates, favorite persistence after reload, server-only environment variables, Gemini failures, trailer loading, hover behavior, mobile layout, and whether `npm run build` passes. If something is brittle, explain the issue and then fix it.”

*Why it worked: Turned the final pass into an adversarial review, catching the TMDB 20-results versus assignment 12-results pagination mismatch.*

# What I Fixed Manually

- The first pagination approach was too simple: it fetched one TMDB page and displayed the first 12 results. That technically showed 12 cards, but it skipped 8 movies on every page because TMDB returns 20 results at a time. I corrected this by calculating a global 12-item offset, fetching the next TMDB page when a slice crosses a 20-item boundary, and deriving the app page count from the 12-result page size.
- The Gemini recommendation route initially failed in local Next.js because the API key was present but was not passed into the retry helper correctly. I debugged the route with direct API calls, confirmed the key worked outside the app, fixed the missing argument, and changed the Gemini request path to a Node HTTPS helper so the route behaves reliably in development.
- The hover trailer interaction was too aggressive at first. I increased the hover delay and changed the preview into a smoother Netflix-style popover with a More Info action, instead of instantly opening a distracting trailer panel while the pointer was just moving across the grid.
- I cleaned the environment setup so real API keys live in `.env.local` and `.env.example` only contains placeholders. This keeps the app easy to run locally while avoiding accidental key exposure in the repository template.
