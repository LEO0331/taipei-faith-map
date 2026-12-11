# Engineering quality gates

Engineering Quality runs on pull requests, main pushes and manual dispatch with contents-read permission. It has no deploy job, repository secrets or hosted project variables. The production deployment workflow remains separate and preserves the Garden-only pilot.

## Local checks

```sh
npm ci
npm run lint:setup
npm run check:fast
npm run content:audit
npm run audit:exports
GITHUB_PAGES=true VITE_QUIET_PRESENCE_ENABLED=false VITE_QUIET_CORNER_ENABLED=false npm run build
node scripts/checkPagesBuild.mjs
npx --no-install playwright install chromium
npm run test:browser
npm run test:browser:audio
```

For the isolated passive-reading browser fixture (never hosted credentials):

```sh
GITHUB_PAGES=true VITE_QUIET_PRESENCE_ENABLED=true VITE_QUIET_CORNER_ENABLED=true \
VITE_SUPABASE_URL=https://faith-ci.supabase.co VITE_SUPABASE_PUBLISHABLE_KEY=sb_publishable_ci_fixture_only \
VITE_SUPABASE_TURNSTILE_SITE_KEY=ci_fixture_site_key npm run build -- --outDir .supabase-test/controlled-dist
FAITH_BROWSER_MOCK_PASSIVE=true npm run test:browser:passive
```

The browser job exercises the existing real Chromium navigation, responsive layouts, axe checks, offline shell and soundscape scripts. Mock passive mode serves local files at a synthetic origin and intercepts only approved-note reads; all other destinations are blocked. The result explicitly says mock-passed. Operator-only live passive verification remains separate; it may not run under CI without mock mode. No CAPTCHA solve, guest creation, posting, moderation, real Realtime or hosted role proof is implied.

On Ubuntu runners that restrict unprivileged user namespaces, CI loads a scoped AppArmor profile for Playwright's installed headless Chromium. Chromium's own sandbox remains enabled in all three scripts; the host-wide user namespace restriction is not disabled.

## Static checks

The architecture guardrail suite uses Node's built-in test runner (`npm run lint:test`); its `.node-test.mjs` filename deliberately avoids Vitest's default test discovery. Both suites are required.

ESLint, typescript-eslint and React Hooks lint use a separate locked development-only package under tools/lint. Its transitive closure is copied from the existing publicsafetydashboard lock at b7de71f9247620df3d11c2dc1e6d2d4fb2159e42; no new runtime dependencies are installed by the site build. Existing latest specs are replaced with their current locked versions (no version upgrades). Upgrade the isolated lock with npm install --prefix tools/lint when intentionally updating tooling; verify npm ci. ESLint 9 is a transitional baseline. Hook rules-of-hooks is an error; exhaustive-deps has a baseline budget of 17 warnings (observed in the first CI run) to prevent a net increase while existing effects receive behavioral review. The existing map popup HTML-string renderer was replaced with DOM construction and its hostile-source regression test extended; no HTML-sink exception was added. Source checks prohibit direct runtime SDK imports outside the adapter, direct adapter imports outside optional features, raw HTML sinks and explicit session-persistence options. These syntactic rules are regression guardrails, not a security sandbox or proof that indirect/aliased access is impossible.

TypeScript checks the existing app and Node scripts plus a separate strict Edge Function/test configuration. The narrow Deno declarations model only the existing entrypoint APIs; this is Node-side type checking, not hosted Deno runtime verification. The AST-based unused-export inventory is advisory and conservatively treats dynamic imports and namespace consumers as using all exports; review false positives before deletion. It is not Knip or a full dead-code proof. The workflow validates action schemas with pinned actionlint, without optional shellcheck/pyflakes. External action refs are pinned; core checkout/setup and report artifact actions are updated, while the Pages actions retain their verified existing major versions.

## Release boundaries

Require Engineering Quality / source, Engineering Quality / browser and Engineering Quality / sql-authorization plus review before merge. GitHub branch protection must be configured by the owner if required; adding a workflow does not enforce merge blocking by itself. Do not change deployed flags or hosted resources to satisfy these checks. Domain contracts and isolated SQL authorization automation are described below; application lifecycle refactors, PWA budgets and live deployment smoke checks are described below. No automatic formatting rewrite, mutation testing or production telemetry is introduced.

## Domain contracts and SQL authorization

- The browser parses organization JSON as unknown, rejects a malformed record or normalized duplicate ID atomically, and retains all valid source observations. The offline audit remains responsible for editorial warnings; no source record is rewritten. A failed parse uses the existing load-error state.
- Deterministic generated tests cover identity ambiguity, summary reconciliation, date interval and upcoming eligibility, neutral presence payloads, and uncertain monthly evidence. They require no new dependency. The client and Edge validators are compared on Unicode normalization, graphemes, bytes, controls and forbidden markup/links. The Edge remains authoritative; older browsers without Intl.Segmenter may reject conservatively.
- Run `bash scripts/testSqlAuthorization.sh` locally with Docker. CI creates a fresh PostgreSQL 17 container (major version tag; minor image updates may change), no external network or published port, and executes the existing bootstrap, two application migrations and Phase B/C SQL with ON_ERROR_STOP. The container is removed on exit. This tests actual PostgreSQL role/RLS and RPC semantics with synthetic Auth/Realtime functions, not the hosted Supabase services. The pg_cron extension migration and operational scheduling are deliberately outside this fixture; no hosted credentials, settings or migrations are used.

## Architecture and production reliability (PR C)

- Navigation reducer owns mode, monotonic visited workspaces, route/stop identity and map focus state. Existing lazy components and DOM return-focus contexts remain in App; snapshot fetch is abortable. Transport lifecycle explicitly distinguishes joining, registering, connected, reconnecting, re-registering and closed. Existing rate budgets, acknowledgements, epochs and teardown remain in the client. Transition tests supplement the existing browser and transport tests.
- Each emitted service worker gets a deterministic release hash from the worker source, shell, public data, icons and generated asset names. Old release caches are removed only on normal worker activation, not via forced skipWaiting. The cache admits at most 64 hashed assets plus fixed shell keys, at most 4 MiB per response, and requires expected MIME types. Concurrent admissions serialize. At capacity new assets remain online-only rather than evicting chunks possibly used by active clients. This is not a guarantee of offline lazy features, storage quota availability or old server-side assets after a new deployment.
- Bundle budgets run in PR source and deployment build. PR B measured entry 558.19 kB / 173.84 kB gzip; largest lazy chunk 216.01 kB. Limits: entry 610,000 bytes / 190,000 gzip bytes; initial static JS graph 200,000 gzip bytes; all emitted JS 340,000 gzip bytes; largest lazy chunk 250,000 bytes. The initial graph follows static relative imports and modulepreloads; it is a regression proxy, not a network performance trace. Vite's existing warning remains unchanged. Review changes against measurements rather than increasing limits to hide regressions.
- A read-only smoke job after successful Pages deployment checks public HTML, entry JS/CSS, manifest scope and icons, expected service-worker SHA-256/release marker, snapshot and summary count. It uses only fixed-origin scoped GET requests with credentials omitted, redirects rejected and bounded retries. It does not run in PR CI, authenticate, invoke RPCs, modify hosted resources or prove real guest/Realtime behavior. A failed smoke marks the deployment workflow failed but does not automatically roll back or change feature flags.
