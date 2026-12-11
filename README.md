# Taipei Registered Religious Groups Map

Mobile-first bilingual web app for exploring Taipei registered religious organization locations from a public ODS dataset.

[繁體中文說明](README-zh.md)

## Explore slowly. Notice deeply.

Search the map, visit an illustrated Faith Space, follow a sourced walking route, or read the history behind a place. V2.1 adds neighborhood walks in Songshan and Daan, stories about Songshan and Dadaocheng, and links that bring readers back to the stop they started from. The monthly review reports possible changes to source material for human review. See [V2.1 release evidence](docs/release-v2.1.md), [design philosophy](docs/design-philosophy.md) and [maintenance](docs/monthly-content-maintenance.md).

The public site currently runs the Garden-only pilot. Its entry is available, and visitors join explicitly. Quiet Corner and posting remain outside this pilot. The V2.1 work is prepared for review. See the [demo guide](docs/demo-guide.md), [current launch checks](docs/public-launch-checklist.md) and [historical V2.0 evidence](docs/release-v2.0.md).

After `npm ci`, install the test browser into an ignored workspace directory, build Pages, and run the real static browser suite (PowerShell):

```powershell
$env:PLAYWRIGHT_BROWSERS_PATH = "$PWD/.supabase-test/pw-browsers"
npx playwright install chromium
$env:GITHUB_PAGES = 'true'
npm run build
npm run test:browser
```

The pinned Playwright package is development-only. The browser suite uses a temporary loopback static server and sandboxed isolated contexts, writes ignored artifacts, and does not register guests or solve CAPTCHA. `test:browser:passive` additionally requires a separately prepared, configured private build and real hosted read access; follow the [integration guide](docs/supabase-integration.md).

## V1.6 — Production readiness and effortless exploration

The welcome offers a short path into a visible Faith Space or the ordinary map, without compulsory onboarding. Existing brief avatar actions, motion settings and immediate cultural reading remain available. Quiet Garden is an optional neutral space with no conversation requirement; opening it or passively reading approved notes does not create a guest or require a submission challenge.

At the V1.6 handoff, the shared backend had **not** been remotely configured or verified, and both public shared flags and database posting were off. Later V2.0 hosted evidence and the owner-authorized Garden pilot are recorded above. V1.6 prepared controlled verification, private moderation/retention operations and GitHub Pages/PWA fixes; it did not activate services or promise continuous availability. Follow the [public launch checklist](docs/public-launch-checklist.md) and its dated pilot authorization.

Use the [demo guide](docs/demo-guide.md) for a solo walkthrough when shared services are unavailable. See [architecture](docs/architecture.md), [V1.6 release evidence](docs/release-v1.6.md), [accessibility review](docs/accessibility-review.md) and the existing [Supabase setup](docs/supabase-integration.md), [moderation](docs/quiet-corner-moderation.md) and [health monitoring](docs/supabase-health-check.md) guides for implementation boundaries and remaining operator checks. Local tests are not proof of deployed Auth, two-browser Presence, live moderation or a scheduled retention run.

## Purpose

This project provides a public map and lightweight dashboard for the "Taipei City Registered Religious Organizations Location Data" dataset. It is designed for browsing registered organization locations, filtering by district or religion type, checking festival-date text when available, and finding nearby registered organizations with browser geolocation.

## Faith Spaces V1

Choose **Explore Faith Space** in a map popup or organization record to open an illustrated cultural exhibition. Five original SVG scenes cover Taoism, Buddhism, Christianity, Catholicism and Islam; other classifications use a neutral gallery. Numbered hotspots, visitor etiquette and an optional 1/3/5-minute reflection timer support Chinese and English. Scenes describe architectural traditions, never the selected location's actual interior.

The feature loads on demand. The map remains mounted underneath an inert background so filters, nearby results and the map view survive closing. Popup actions use escaped organization IDs and scoped, cleaned-up event delegation. Configuration and bilingual content live in `src/features/faith-spaces/faithSpaceConfig.ts`; artwork, modal, timer and feature CSS are adjacent. Reflection activity is never persisted or transmitted.

DOM tests use the existing Vitest runner with `@testing-library/react` for accessible interaction queries and `jsdom` for document, focus and timer behavior; both are development-only dependencies. On Windows environments that restrict the system temp directory, set `TEMP` and `TMP` to an existing writable local directory before running `npm test`.

## Faith Spaces V1.1 — Cultural Discovery

**Cultural Scene** retains free hotspot exploration and adds an optional **Guided Tour** through the same topics in configuration order. Previous, Next, completion, restart and exit controls are self-paced; changing language preserves the current step. Tour progress stays in React memory and is never stored or transmitted. **About This Place** separately shows source-backed facts about the selected location, with citations beside each introduction and fact, review dates and an explicit distinction from government registration data. Locations without a profile retain the cultural scene and a clear availability message.

The initial profiles cover [Songshan Ciyou Temple](https://www.ssjyg.org.tw/About.aspx?View=11), [Bangka Lungshan Temple](https://whdo.gov.taipei/News_Content.aspx?n=2B790586BA4E1E7A&s=039849E84D5B9C7B&sms=15EB41D4C772E746), [Taipei Grand Mosque](https://www.taipeimosque.org.tw/guided.php?lang=tw), and [Zhongshan Presbyterian Church](https://www.sevenstar.org.tw/church/c02004/). Additional references accompany individual architectural facts. The neutral gallery now includes sourced introductory reading for I-Kuan Tao, the Bahá’í Faith and Tenrikyo; it does not invent buildings or religious symbols for them.

Curated data lives in `placeProfiles.ts` and `traditionContent.ts` alongside the Faith Spaces components, separately from generated JSON. Profile lookup checks the organization ID **and** registered name, district and address; stale or ambiguous matches are withheld. Offline Vitest validation checks nonempty bilingual content, per-claim evidence, source metadata and HTTP(S) URLs, review dates and unique mappings against the current dataset. Source links reject unsafe destinations. All cultural content remains within the lazy-loaded feature.

The release records internal source checking, not religious-community approval. See the [bilingual cultural-content contributor guide](docs/cultural-content.md) for the editorial workflow, source inventory and instructions for adding profiles. Catholic church profiles are deferred because examined dataset records describe orders or offices rather than safely matched church buildings. Optional original synthesized soundscapes are now available; see Soundscapes below. Ongoing editorial priorities include external cultural review, additional verified profiles and real-device/screen-reader evaluation; no unperformed accessibility or community review is claimed.

## V1.2 — Calendar and Cultural Walking Routes

The primary **Map / Calendar / Walking Routes** navigation adds two ways to discover places while preserving map filters, location and nearby-search context. Calendar and route interfaces load on first use. Their selections remain in React memory; they do not add accounts, analytics or religious-activity storage. Calendar entries and route stops can open the existing Faith Space or show the corresponding registered place on the map.

**Calendar** distinguishes original **Festival References** from confirmed, dated events. Government festival text is displayed as supplied, with lunar/Gregorian/unknown labels; it is not converted into this year's schedule or placed on calendar dates. Month and agenda views show curated Gregorian occurrences using `Asia/Taipei`, including multi-day and cross-year date ranges. Confirmed, cancelled and postponed statuses are explicit; upcoming entries exclude cancelled or postponed occurrences. The initial dated example is [Qingshan Temple's announced night patrol and procession, 28–30 November 2026](https://www.religiouscarnival.com/edcontent.php?id=1155&lang=tw&tb=8), also listed in a [government cultural notice](https://www.ilccb.gov.tw/News_Content.aspx?n=10203&s=410445&sms=12921). Public participation is supported by that notice, but daily times and participation arrangements still need confirmation. Events show source-check dates and a reminder that announcements can change.

**Walking Routes** begins with two short editorial sequences: **Three temple stories in Bangka** (Lungshan Temple → Qingshan Temple → Qingshui Temple) and **A church and a City God temple in Dadaocheng** (Lee Chun-sheng Memorial Church → Xia-Hai City God Temple). Each stop has bilingual cultural context and specific institutional or government sources. Numbered markers show the ordered places rather than a surveyed pedestrian path. Walking directions open externally in Google Maps; the URL builder falls back to individual legs if waypoint or URL limits prevent a full route. The app supplies no estimated duration or distance and does not assume interior access, step-free passage or continuous sidewalks.

Curated occurrences live in `src/features/religious-calendar/culturalEvents.ts`; festival references are derived separately by `festivalReferences.ts`. Route definitions live in `src/features/cultural-routes/culturalRoutes.ts`. These modules reuse the shared identity, bilingual-text, date, editorial-status and source checks in `src/utils/curatedContent.ts`, also used by V1.1 profiles. Event and route validation requires exact registered identity and published evidence; routes additionally reject invalid coordinates, repeated stops and records marked inactive. Invalid, ambiguous or pending content is withheld. See the [contributor guide](docs/cultural-content.md#v12-calendar-and-route-contributions) for authoring rules and the V1.2 source inventory, checked on **2026-11-04**.

The collection is manually maintained and intentionally small. There are no automatic event feeds, scraping, lunar-date conversion or guarantees of public access. Source availability and announced arrangements can change. Ongoing priorities are renewed event/source checks, documented external cultural review and real-device/screen-reader evaluation. Optional soundscapes are documented below.

## V1.3 — Historical Timeline and Heritage Stories

**History & Stories** adds a lazy-loaded primary destination with **Historical Timeline** and **Heritage Stories** views. The timeline supports religion, district and theme filters, selected milestone details, source references and links to related reading. Stories have an introduction, three self-paced chapters and a conclusion; chapter navigation and language changes preserve the current reading state. The initial collection contains nine historical milestones and two stories: **Reading Bangka's temple layers** and **Buildings and communities: different dates**.

Historical dates retain the evidence's precision: exact Gregorian dates, year only, approximate dates, year ranges or unknown dates. A year is never turned into an invented January 1 date. Known records sort by documented start year with deterministic tie-breaks; undated records remain last. Historical milestones are separate from Calendar's current dated occurrences. Founding, construction, congregation establishment, relocation and heritage designation are described as distinct events.

Content lives in `src/features/heritage/historicalMilestones.ts`, `heritageStories.ts` and the current-place manifest `heritageOrganizations.ts`, with shared types, validation and lookup helpers. Chapters reference existing milestone IDs rather than creating another historical timeline. The manifest must match the current government record by ID, full name, district and address; a chapter without a safely matched current place remains readable. Sources accompany every milestone and chapter, and the content records internal source checking on **2026-11-04**, without claiming religious-community review or endorsement.

**View current registered location** temporarily highlights present-day records on the existing map. These coordinates do not establish historical locations or boundaries. Returning to History & Stories restores the reading context and previous map viewport; verified-profile links open **About This Place** directly in the existing Faith Space, and related-route links use only existing curated Walking Routes. The Lishui Street mosque chapter deliberately has no current-place map link, because the Xinsheng South Road registration cannot verify that earlier site's coordinates.

The [bilingual historical-content guide](docs/historical-content.md) explains date precision, identity validation, chapter/milestone references and the primary-source inventory. Initial sources cover government heritage records for Bangka temples, [Zhongshan Church's institutional chronology](https://www.sevenstar.org.tw/church/c02004/) and heritage record, and [Taipei Grand Mosque's official history](https://www.taipeimosque.org.tw/guided.php?lang=tw) and heritage record. Archival images remain deferred because no reusable assets and licenses were verified. The feature does not reconstruct historic boundaries or infer population or religious-participation trends from current registration counts. Ongoing priorities include documented external cultural review, renewed source checks and real-device visual/screen-reader evaluation.

## V1.4 — Content Quality and Accessibility Review

V1.4 expands **About This Place** from four to eight internally checked profiles, adding [Bangka Qingshan Temple](https://taiwangods.moi.gov.tw/Religious_Culture/html/Cultural/3_0011.aspx?i=211), [Bangka Qingshui Temple](https://taiwangods.moi.gov.tw/html/Cultural/3_0011.aspx?i=12), [Taipei Xia-Hai City God Temple](https://taiwangods.moi.gov.tw/Religious_Culture/html/Cultural/3_0011.aspx?i=58), and [Lee Chun-sheng Memorial Church](https://www.pct.org.tw/churchdata.aspx?strOrgNo=C03001). The additions were checked on **2026-11-05**; earlier source-check dates remain unchanged. A Catholic parish at Tonghua Street **178** was not attached to the dataset's order record at **172**. Identity and address evidence take priority over increasing category coverage.

Compact related-content actions in a place profile connect safely matched historical milestones, stories, existing walking routes and dated cultural events. They reuse the current navigation and provide a return to the originating place context. They do not create another primary destination or persist browsing history.

Run `npm run content:audit` for a read-only offline audit of profiles, tradition introductions, events, routes, heritage milestones/stories and government-data quality. Use `-- --as-of 2026-11-05 --format json` for a reproducible dated JSON report. Structural errors fail the command; editorial advisories identify review work without rewriting the data or declaring a claim false. Upcoming event checks older than 30 days and reference checks older than 365 days receive attention flags. The current government snapshot contains **551 records**, **0 structural errors** and **341 advisory occurrences**: 280 missing festival descriptions, 50 Other/Uncategorized classifications and 11 explicit registration-status annotations. Categories can overlap, so 341 is not a count of distinct organizations. No records or Dashboard totals were changed by this assessment.

The release adds development-only `axe-core` checks and improves source-list heading/landmark structure, modal and loading-shell focus containment, and language-selection semantics. DOM checks do not measure rendered contrast, real-device layout or screen-reader usability. Browser initialization failed in this environment, so manual checks at 320, 375, 390 and 768 pixels and desktop, real-device testing, contrast and screen-reader checks remain unverified for V1.4. See the [accessibility review](docs/accessibility-review.md), [content-audit guide](docs/content-audit.md) and [prepared cultural-review workflow](docs/cultural-review-workflow.md) for evidence boundaries and follow-up work. External community review has not been performed; the workflow does not imply outreach, consent or endorsement.

## V1.5a — Faith Moments

Faith Spaces now includes an original small vector visitor. Hotspot text appears immediately while an optional, brief walk and observing gesture runs. Walk, sit, wave, observe and rest controls remain neutral; a new action or closing the scene cancels previous movement. There is no opening animation or automatic audio.

Animation On/Off is available throughout the scene. The device's reduced-motion preference takes precedence; an explicit Off setting stays off across scenes. Only this motion preference is stored locally. `VITE_FAITH_MOMENTS_ENABLED=false` hides the visitor and its controls. Shared-service flags remain off by default and are reserved for separately reviewed releases. See [Faith Moments](docs/faith-moments.md) and `.env.example`.

## Soundscapes

The bilingual Soundscape player offers Off, Soft rain and Flowing water across the map, Faith Spaces and Quiet Garden. Audio starts only after Play, fades gently, pauses when the page is hidden, and never resumes automatically. Track and volume preferences stay on this device; playback state is not saved. Files download only on demand and one shared Web Audio player carries sound across navigation.

Both 24-second loops are original procedural synthesis, dedicated under CC0 1.0, with no third-party samples. They are nature-inspired ambience, not field recordings or religious music. See [provenance, hashes and reproduction](docs/audio-sources.md). Run `node scripts/generateSoundscapes.mjs` to regenerate and `npm run test:browser:audio` after a GitHub Pages build to verify browser playback and layout.

## Data Source

- Source file: `臺北市已立案宗教團體點位資料.ods`
- Sheet: `工作表1`
- Generated app data:
  - `public/data/religious-organizations.json`
  - `public/data/religious-summary.json`
  - `public/data/conversion-report.json`

The public UI intentionally does not display the person in charge by default.

## Coordinate Conversion

The ODS coordinates are TWD97 / TM2, likely EPSG:3826. The conversion script defines EPSG:3826 with `proj4`, converts each `X座標` / `Y座標` pair to WGS84 longitude and latitude, then validates the converted result against broad Taipei bounds before Leaflet renders it.

Leaflet receives coordinates as `[latitude, longitude]`.

## Install

```bash
npm install
```

## Run ODS Conversion

By default, the converter reads:

```txt
/Users/Leo/Downloads/臺北市已立案宗教團體點位資料.ods
```

Run:

```bash
npm run convert:data
```

Or pass a source file path:

```bash
npm run convert:data -- /path/to/臺北市已立案宗教團體點位資料.ods
```

## Develop

```bash
npm run dev
```

## Test

```bash
npm test
```

## Build

```bash
npm run build
```

## Deploy

GitHub Pages is the frontend host. The existing workflow builds with `GITHUB_PAGES=true`, selecting `/taipei-faith-map/` as the Vite base, and explicitly leaves both shared-service flags false. Publish only the generated `dist` artifact. For a local repository-subpath build:

```powershell
$env:GITHUB_PAGES = 'true'
npm run build
```

Manifest, icons, app scope and static/lazy asset paths must resolve under that base. Verify deployment refresh/update and offline behavior using the [launch checklist](docs/public-launch-checklist.md); do not assume all lazy views or map tiles are available offline. Supabase health monitoring is an independent workflow and does not deploy the site or run privileged maintenance.

## Data Disclaimer

This dataset is a snapshot of registered religious organizations. Registered organization counts do not represent popularity, number of followers, attendance, activity level, or religious influence.

For current information, refer to the responsible government authority and on-site notices.

## V1.5b: Quiet Presence (optional)

The neutral Quiet Garden uses one private, anonymous Supabase Realtime channel. Entry is explicit; solo exploration does not register a guest or load the SDK. Leaving or backgrounding disconnects the visit. Shared Presence is disabled by default and in the public deployment workflow.

See [Supabase setup and verification](docs/supabase-integration.md) for Auth CAPTCHA, private-channel authorization, public configuration, guest retention and the required two-browser checks. Public builds reject privileged credentials in `VITE_` configuration. Anonymous Auth consumes its own single-use CAPTCHA token.

The independent [health-check workflow](docs/supabase-health-check.md) performs a bounded, read-only database query three times daily. Configure its URL and publishable-key repository secrets separately; it neither deploys the site nor guarantees that a free project remains active.

Local verification includes mocked client tests and actual isolated PostgreSQL policy tests. These do not establish deployed Supabase Auth, Realtime or two-session behavior. Keep shared flags off until those checks pass.

## V1.5c: Quiet Corner (optional)

Quiet Corner adds up to 15 approved, unexpired notes to the neutral garden. New notes remain private and pending until an operator approves them. Submissions and reports require a verified anonymous guest and a fresh action-specific CAPTCHA; server-side bounds, atomic rate limits and duplicate controls apply.

Corner is controlled independently by `VITE_QUIET_CORNER_ENABLED=false`; the database posting switch also starts off. See [moderation, retention and deployment checks](docs/quiet-corner-moderation.md). No remote database, function, secret or moderation schedule has been deployed by this release. Complete the documented operational checks before enabling it.

The implementation and verification record is in [docs/release-v1.5.md](docs/release-v1.5.md), including configuration, actual test results and remaining operational checks.

## Engineering quality

See [engineering quality gates](docs/engineering-quality.md) for pre-merge static, browser and accessibility checks and isolated fixtures. The public Garden-only pilot is unchanged. Agent constraints are in [AGENTS.md](AGENTS.md).
