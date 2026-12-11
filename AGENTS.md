# Repository instructions

## Scope and source of truth

- Keep the map, cultural scenes, calendar, routes and heritage independently usable without Supabase. Do not add a backend, account requirement, tracking or global state framework without explicit approval.
- Preserve lazy loading, keyboard focus, map state, bilingual labels and reduced-motion behavior. No compulsory onboarding, religious ranking or inferred belief.
- The authoritative public feature configuration is .github/workflows/deploy.yml: Garden pilot enabled, Corner disabled. Default local flags are off. Never activate posting, change moderation or retention, deploy Edge Functions, or alter production SQL/Auth/Realtime settings without separate owner approval.
- Keep runtime SDK creation in src/services/supabaseClient.ts. Only optional Quiet Presence/Corner features access that adapter; type-only imports are allowed. Anonymous sessions are page-memory only; no storage, automatic refresh or URL session detection. Never put service/secret credentials into VITE_ configuration.
- Registration data is a reviewed source snapshot, not a current-status verdict. Preserve raw festival text; never synthesize a dated event from recurring wording. Curated identity requires ID/name/district/address; do not bypass mismatch checks. Source verification dates and community review must represent actual documented evidence. No inferred attendance, external endorsement, invented claims or automatic content/baseline rewrites.
- Monthly findings and completion receipts require owner-reviewed changes. Inconclusive checks are not evidence of resolution. Preserve the historical audit outputs.

## Validation and release

- Node 22; install with npm ci and npm run lint:setup. Run npm run check:fast, npm run content:audit and GITHUB_PAGES=true npm run build, then node scripts/checkPagesBuild.mjs.
- Run Engineering Quality source, browser and sql-authorization jobs before merge. Browser fixtures must not call hosted Auth/CAPTCHA/RPC; the passive CI mode intercepts only the synthetic approved-note RPC. Never claim mocked results prove real authorization or two-peer behavior.
- Preserve all existing security, accessibility and feature-flag assertions. Do not hide lint errors, skip tests or weaken timeouts just to pass CI. Review hook dependency warnings and unused-export candidates before altering behavior.
- SQL tests require isolated local or explicitly authorized empty controlled targets. Never apply test bootstrap, fixture writes, migrations or retention changes to production by default. Hosted health is only a narrow read-only check.
- Do not merge, publish or run production-changing operations without owner approval. After merge verify Pages deployment and, when relevant, the monthly review or health status. Report actual checks and remaining evidence gaps.

See docs/engineering-quality.md and docs/architecture.md for scope, commands and limits.
