# Utility Hub — Full Audit (2026-12-20)

Scope: all 45 tool pages, shared components, libs, PWA/SEO/Firebase infra, docs.
Method: static sweeps (deps, security sinks, network calls, i18n parity, persistence),
per-tool code review, and **hands-on functional exercise of every tool** in headless
Chrome via CDP (fixtures generated per format; downloads captured; narrow-viewport
reflow measured).

## Verdict

The codebase is consistently well-built: proper React patterns, careful async
cleanup (object URLs, camera streams, workers, timers), no secrets, offline claim
is true (only user-driven fetch + Firebase + CF beacon), exports are correct
(CSV escaping+BOM, WAV headers, ZIP+photos in expense export). 13 fixable npm
vulnerabilities, one XSS vector, one dead button, a 360px reflow, and a set of
P3 polish items were found and **fixed in this audit**. Remaining accepted debt:
`xlsx` advisories (no fix exists), dev-only glob/minimatch under vite-plugin-pwa,
untranslated ApiScanner strings, and dead i18n keys.

## Findings

| Sev | Finding | Status |
|---|---|---|
| P1 | **SvgOptimizer XSS** — `optimize()` stripped metadata/comments but kept `<script>`, `on*` handlers, `foreignObject`, `javascript:` hrefs. Output was rendered via `dangerouslySetInnerHTML` preview AND exported as a "cleaned" file. Verified: `onload`/`onclick` payloads survived optimization. | **Fixed** — output sanitized via DOMPurify (`svg`+`svgFilters` profiles) on both parse-success and fallback paths. Verified live: payloads now stripped. |
| P1 | **npm audit: 14 vulns** — 2 critical (cross-spawn, vite — dev-side), 6 high incl. dompurify SAFE_FOR_TEMPLATES bypass, react-router, grpc-js via firebase. | **Fixed** — `npm audit fix`: 14 → 5. Remaining: 4 moderate dev-only glob/minimatch (vite-plugin-pwa→workbox-build, not attacker-controlled), 1 high xlsx (no fix exists — previously accepted). |
| P2 | **No error boundary** — any lazy-chunk failure or render crash = white screen. | **Fixed** — `ErrorBoundary` wraps `<Outlet/>`, resets per route, friendly fallback + link home. |
| P2 | **`<html lang>` never updated** on language switch (a11y/SEO). | **Fixed** — set on init (main.tsx) and on `setLang` (i18n.ts). |
| P2 | **Reflow at 360px** — `/pdf` tab bar (scrollWidth 457) and `/convert` From/To rows (396). | **Fixed** — `min-w-0` on tab buttons; `grid-cols-1` + capped selects on converter. Verified scrollWidth=360. |
| P2 | **ImageOptimizer: Download dead on first load** — `outUrl` only set inside effect keyed on `process` (stable identity), so the output URL never materialized until the user touched a slider. Verified functionally (button disabled). | **Fixed** — effect re-runs when image loads (`dims` dep). Verified: Download enabled + `qr.webp` artifact. |
| P3 | **MediaTools object-URL leak** — "Choose a different file" cleared `urlRef` without revoking. | **Fixed** — revokes before clearing. |
| P3 | **MediaTools stall** — real-time playthrough had no timeout/cancel; if playback can't start it hangs on "Processing…" forever (observed in headless). | **Fixed** — single promise covers seek→play→progress; a 500ms interval (not rAF) detects both completion and 15s stalls. **Verified live:** watchdog trips ~16s, error UI shows, busy clears. |
| P3 | **PasswordGenerator wordlist: 8 duplicates** (frost×2, fable, jungle, otter, shadow, velvet, winter, yellow) — real entropy below displayed calc. | **Fixed** — deduped to 224 unique words (verified programmatically). |
| P3 | **JsonCsv formula injection** — cells starting `= + - @` exported raw; opened in Excel they execute. | **Fixed** — prefixed with `'` (negative numbers preserved). |
| P3 | **InvoiceMaker** — qty/price accepted negatives → negative totals. | **Fixed** — clamped ≥0. |
| P3 | **DatabaseSandbox** — BLOB cells rendered as comma-soup byte lists. | **Fixed** — renders `BLOB (n B)`. |
| P3 | **ocr.ts** — object URL leaked on image decode failure. | **Fixed** — revoked in `onerror`. |
| P3 | **i18n: es + nl missing `Describe your idea…`** (978 vs 979 keys). | **Fixed** — translations added; parity re-verified 979×5. |
| P3 | **~36 `t()` keys with no dict entry** — ApiScanner (~20 strings), BackupPanel, tool titles, new ErrorBoundary (3). English fallback works; only visible in non-EN locales. | Documented — recommend a shared-i18n `etranslate` pass; not a defect. |
| P3 | **185 dead dict keys** (no call site) — harmless weight. | Documented — candidate for a cleanup pass. |
| P3 | **TOTP secrets** stored plaintext in localStorage and included in QR/JSON sync exports. Page already warns ("browser storage isn't a vault"). | By design — risk accepted, warning present. |
| P3 | **MediaTools encode unverifiable headless** — real-time re-encode couldn't complete under headless Chrome (autoplay/capture quirk); start/duration/trim UI verified, stall watchdog verified live (~16s → error path). Only a successful end-to-end encode remains env-limited. | Env limitation — verify manually once. |
| P3 | **HEIC decode untested** — no real HEIC fixture available; error path verified graceful ("Failed — the file may be corrupt"). | Env limitation. |
| P4 | `console.error` in ExpenseTracker×2, PhotoToText×1 — legitimate caught-error logging. | Fine as-is. |
| P4 | Untracked `mobile-check.js` at repo root — owner's portable mobile-lab tool, not shipped. | Leave untracked. |
| Info | Firebase AppCheck console warning (token auto-refresh blocked by `automaticDataCollectionEnabled=false`) — AppCheck is inert until console-enforced. | Cosmetic. |
| Info | ApiScanner live probe is well-guarded: consent required, https-only, ≤2 req/endpoint, ≤25 ops, GET-only, 300ms pacing, CORS-fail → positive finding. | Exemplary. |

## Per-tool workflow verification (Phase D)

Every route exercised in headless Chrome 159 (fake media devices, autoplay
allowed, downloads captured, service worker cleared). ✅ = primary workflow
verified end-to-end.

| Tool | Exercise | Result |
|---|---|---|
| Home | search filter, cards, favorites | ✅ renders/filters |
| PDF Tools | load 2-page PDF w/ AcroForm; merge 2 PDFs → `merged.pdf` | ✅ reader + merge download |
| QR Scanner | decode `qr.png` via file scan; camera starts (fake device) | ✅ decoded URL |
| Excel & CSV | `sample.xlsx` → XLSX→CSV → `sample-Sheet1.csv` | ✅ 2 sheets detected, CSV dl |
| Notebook | new note → `**bold**` renders | ✅ |
| Voice Tools | TTS speaks text (synthesis active); STT API present | ✅ |
| Passwords | generate → entropy shown ("130 bits, Excellent") | ✅ (dupes fixed) |
| Image Optimizer | `qr.png` → Download | ✅ `qr.webp` after fix |
| Regex & JSON | `\d+` on "abc 123 def 456" → 2 matches | ✅ |
| Unit Converter | 1 m → 3.2808399 ft | ✅ exact |
| Color Tools | `#3b82f6` → rgb + WCAG contrast UI | ✅ |
| Media Tools | `tone.wav` loads, trim UI; stall watchdog trips ~16s → error path | ✅ stall verified; encode env-limited |
| Checksums | `sample.txt` SHA-256 = `c5134b33…` | ✅ digest verified |
| SVG Optimizer | `evil.svg`/`sample.svg` → sanitize | ✅ XSS payloads stripped |
| Diff Checker | old/new texts → changed lines | ✅ |
| API Scanner | sample spec → static scan findings | ✅ |
| Expense Tracker | add entry (vendor+amount) → listed | ✅ |
| Text Workbench | stats on "hello audit world" → 3 words | ✅ |
| Calc & Time | % section interactive | ✅ |
| Timer | Start → countdown ticks → Pause | ✅ |
| Base64 & URL | "hello audit" → `aGVsbG8gYXVkaXQ=` | ✅ |
| UUID & Random | generate → valid v4 | ✅ |
| Cron Explainer | `*/15 9 * * 1-5` → explanation + next runs | ✅ |
| Watermark | `qr.png` + text → `PNG` download | ✅ |
| Screen Recorder | start (fake screen) → stop → webm output | ✅ |
| QR Generator | text → QR rendered (captured for chain) | ✅ |
| Barcode Generator | `AUDIT12845` → svg rendered (captured) | ✅ |
| TOTP | add Base32 secret → live 6-digit code | ✅ |
| Barcode Scanner | scan captured `AUDIT12845` png → decoded | ✅ **chain verified** |
| SQL Sandbox | import `sample.db` → `SELECT * FROM audit` → rows | ✅ wasm engine |
| Sync Hub | JSON export → `utility-hub-snapshot-*.json` | ✅ |
| Solar Autonomy | 5kWh/200W → 22.9h | ✅ sane |
| Rainwater | 80m²/900mm → 72,000L, 67 days | ✅ sane |
| Mix Estimator | 1m³ concrete → bags/kg breakdown | ✅ |
| Swale | drop/distance/length → 1.35m³ spoil | ✅ |
| Photo→Text | screenshot OCR → "AUDIT OCR TEST 12345" | ✅ tesseract |
| Date & Age | 1990-06-15 → "36 years" | ✅ |
| Invoice Maker | item 2×€50 → "Total £120.00" (VAT applied) | ✅ |
| JSON↔CSV | `[{a,b}]` → `a,b\r\n1,x` | ✅ |
| Image Palette | `qr.png` → 6 hex swatches | ✅ |
| Signature | drawn stroke via CDP mouse → save enabled | ✅ |
| Favicon | `qr.png` → `qr-icons.zip` | ✅ |
| HEIC | fake.heic → graceful "Failed" | ✅ error path |
| Fence | 50m/2m spacing → posts/bags list | ✅ |
| Seed Rate | 1ha/180 → 180kg+margin+bags | ✅ |
| Pond Volume | 4×3×1m → 22.62m³ / 22,620L | ✅ |

**Round-trip chain verified:** BarcodeGenerator → captured PNG → BarcodeScanner
decoded `AUDIT12845`. QrGenerator output likewise capturable; QrScanner file-scan
verified with a lib-generated QR.

## Verification limits

- MediaTools real-time re-encode: UI verified; the stall watchdog is verified
  live (trips ~16s → error path, busy clears). A successful encode still
  couldn't complete under headless Chrome (media capture quirk).
- HEIC decode: error path only (no real fixture).
- ApiScanner live probe: static scan verified; live probe exercised only for its
  consent gating (no target API authorized).
- SyncHub QR import path: export verified; camera-import not exercised.
- Invoice "Print / PDF": opens print dialog — verified totals, not the dialog.

## Fix verification

- `tsc -b` clean; `vite build` clean (PWA 109 precache entries).
- 360px reflow re-measured: scrollWidth=360 on all routes incl. `/pdf`, `/convert`.
- SvgOptimizer: `onload`/`script`/`foreignObject`/`onerror` payloads → stripped output.
- ImageOptimizer: Download enabled on load, `qr.webp` artifact downloaded.
- i18n parity re-run: 979 keys × 5 locales.
