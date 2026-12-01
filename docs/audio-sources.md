# Soundscape provenance and credits

The first soundscape release uses two original, procedurally synthesized,
nature-inspired loops. They are not field recordings, recordings of any Taipei
location, sacred music, or representative sounds of a religious tradition.
No external recording, sample, music library, or generative audio service was
used. All synthesis runs locally with Node.js standard libraries.

| Asset | Description | Source | License |
| --- | --- | --- | --- |
| `public/audio/rain.wav` | Soft filtered noise with quiet synthesized patter | Original project synthesis, `scripts/generateSoundscapes.mjs` | CC0 1.0 Universal |
| `public/audio/water.wav` | Soft flowing-noise bed with synthesized bubbling ripples | Original project synthesis, `scripts/generateSoundscapes.mjs` | CC0 1.0 Universal |

The dedication is shipped as `public/audio/LICENSE.txt`. It applies only to
these generated audio files. Attribution is not required; the player still
identifies the source and license so visitors can inspect them. Both
noncommercial and commercial reuse are permitted by CC0, subject to its terms:
[CC0 deed](https://creativecommons.org/publicdomain/zero/1.0/) and
[legal text](https://creativecommons.org/publicdomain/zero/1.0/legalcode).

## Reproduction and verification

From the repository root, run:

```sh
node scripts/generateSoundscapes.mjs
```

Each output is 24 seconds, 24,000 Hz, mono, 16-bit PCM WAV and 1,152,044 bytes.
The seeded generator needs no network access or dependencies. Low-pass filters
settle over repeated noise periods, modulation has whole-period frequencies,
and ripple tails wrap around the buffer. There is no silence inserted at the
loop boundary. Playback still depends on the browser's media implementation.

Recorded SHA-256 values:

```text
rain.wav  77f897204c665b964f7792fd9df2cd53937bca62426b227c8d6feec304fa5dbf
water.wav 27b2264ab616b91d5147d9d2ce08bb872c240b1c0e34ada15c60c0f6eef48c96
```

The generator checks every sample for clipping and prints peak, RMS and loop
boundary measurements. Both loops have an RMS amplitude of approximately 0.12
of full scale. Rain peak: 0.524; water peak: 0.556. The absolute sample step at
the wrap is 0.0163 for rain and 0.0153 for water, below their respective maximum
ordinary adjacent steps of 0.1672 and 0.1097. These are numerical continuity
checks, not a claim of human listening review or real-device audio evaluation.

## Player behavior and browser checks

The shared bilingual player defaults to Off. Selection and volume are saved
locally, but playback always requires Play after a reload. A single Web Audio
context fetches and decodes the selected WAV only on demand, loops it in memory,
and fades transitions. Map navigation and Faith Space/Quiet Garden dialogs share
that context. Hiding the page pauses playback; returning does not resume it.
The service worker does not prefetch or persist the WAV files for offline use.

On 2026-12-01, automated Chrome checks passed in English and Traditional Chinese
at widths of 320, 390, 768 and 1280 pixels. Checks used real WAV downloads and
Web Audio decoding, verified one shared context across the map and Faith Space,
silent reloads, audio-load failure recovery UI, no player overflow, and axe WCAG
A/AA checks on expanded controls. Unit tests cover background pausing, late
download cancellation, storage failure and the AudioParam compatibility fallback.
These checks do not establish listening quality, screen-reader usability or
Safari/iOS compatibility. Quiet Garden controls share the provider, but this
browser suite runs with social features off and does not connect to the garden.

Reproduce after a GitHub Pages build:

```powershell
$env:GITHUB_PAGES = 'true'
npm run build
npm run test:browser:audio
```

Use `FAITH_BROWSER_CHANNEL=chrome` or `msedge` to select an installed browser
instead of Playwright's bundled Chromium. Screenshots go to the ignored
`.supabase-test/browser-results` directory.

## Adding recordings or music later

Verify each individual asset before adding it. Keep the creator, original
asset-page URL, exact license/version, acquisition date, permission evidence,
modifications, and file hash. Verify rights to both the composition and the
particular recording. Preserve attribution and modification notices when
required. Review any faith-specific curation with relevant community members
before presenting it as representative. Do not infer permission from a
"copyright free" label or the license of unrelated tracks on the same site.
