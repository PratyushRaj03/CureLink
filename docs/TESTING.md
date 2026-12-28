# v2.0.0-rc.1 demonstration checks

Local Windows, Node 22.20, Chrome and synthetic data. No production load or prescription uploads. Install locked dependencies in both applications. Run from the repository root.

```powershell
npm.cmd --prefix backend test
npm.cmd --prefix backend run typecheck
npm.cmd --prefix frontend run lint
npm.cmd --prefix frontend run build
foreach ($dir in '.','backend','frontend') { npm.cmd --prefix $dir audit }
Push-Location backend
node --import tsx scripts/fixtures.ts
node scripts/soak.mjs
Pop-Location
Push-Location frontend
$env:CHECK_ASSETS='1'
node phase2.mjs
Pop-Location
```

## Results

- 18 backend tests passed. The interruption test forces process exit 77 after moving the original DB. Startup refuses to seed while a marker is present. An offline restore retained a sentinel and passed integrity checks across test and production environment flags on the same local disk. No cloud durability inference follows.
- 16 prelabelled synthetic PNG cases used three typefaces, contrast and tilt variations, multiple lines, incompatible units, mixed brands, formulations, release markers, combination products, irrelevant text and a blank scan. The labels were authored separately from decoder output in the test script. They have no independent human sign-off. All 14 nonempty candidate sets contained the required names. The irrelevant and blank controls produced no suggestions, including one blank rejection. There were 18 additional suggestions and zero unexpected exact labels. This is not a clinical accuracy estimate.
- A 75.41 s localhost run made 185 searches at 400 ms intervals. 156 returned 200 and 29 returned 429. Combined p95 was 4.61 ms. Two parallel extraction loops ran 240 repeated synthetic images with zero text check failures and p95 781 ms. This measures the decoder directly, separately from HTTP upload limits.
- 3273 samples at 40 ms intervals recorded a maximum single decoder process RSS of 107,790,336 bytes, process high-water mark 107,444 KiB, V8 malloced memory 14,991,240 bytes and external memory 32,626,855 bytes. These overlapping measurements do not isolate every native allocation, worker heap or combined server peak. No container memory guarantee follows.
- Production mode rejected an upload with 403 even with the staging flag. Ten HTTP rejection cases passed. Concurrent text PDFs returned 200, 200 and 429 in 425 ms. Upload attempt eleven was throttled with Retry-After. A synthetic PDF marker was absent from captured server stdout, stderr and the SQLite file.
- Desktop and mobile passed search cancellation, denial and stale geolocation, keyboard file selection, invalid file alert, PNG confirmation, revocation and Find navigation. A mocked ambiguous result with confirmation disabled in the payload could not unlock actions. A granted Chrome permission context used synthetic coordinates. PNG to confirmation was 853 and 851 ms. This is smoke coverage, not a full assistive technology or physical device audit.
- A fresh API start with the repository CSV took 3531 ms for 253,973 records and 32 updates. The original hosted provider homepages for 1mg, PharmEasy, Netmeds and Apollo returned 200. That establishes reachability only.

## Screenshot comparison

[Original Git source](https://github.com/arpitt-jain/CureLink/tree/500dd6e0f650ef775f02f670cde010a842401ded) was served from local Git blobs on 43822. The candidate ran on 43823. Both used the same dependency versions and temporary backend. Each browser checked its title and port. Google fonts and CARTO tiles loaded on each viewport. Widgets were measured after scrolling. All six candidate views had zero horizontal overflow. Home and search anchor geometry matched at both widths. Only mobile search matched byte for byte. Demo claims changed, and upload height includes the existing 27 px desktop and 50 px mobile privacy notice difference. No CSS, logos or asset changes.

| View | Desktop 1366 × 844 | Mobile 390 × 844 |
|---|---|---|
| home | [Original](screenshots/1366-home-base.png) · [Candidate](screenshots/1366-home-new.png) | [Original](screenshots/390-home-base.png) · [Candidate](screenshots/390-home-new.png) |
| search | [Original](screenshots/1366-search-base.png) · [Candidate](screenshots/1366-search-new.png) | [Original](screenshots/390-search-base.png) · [Candidate](screenshots/390-search-new.png) |
| upload | [Original](screenshots/1366-upload-base.png) · [Candidate](screenshots/1366-upload-new.png) | [Original](screenshots/390-upload-base.png) · [Candidate](screenshots/390-upload-new.png) |

## Earlier Phase 2 evidence

# Phase 2 verification

Run from the repository root on Node 22.20.0 with Chrome installed. The browser test requires the local original Git commit and free ports 43821–43823. It writes screenshots and a disposable DB to the printed temporary directory. It blocks external browser requests. No credentials or patient records are needed.

```powershell
npm.cmd --prefix backend test
npm.cmd --prefix backend run typecheck
npm.cmd --prefix frontend run lint
npm.cmd --prefix frontend run build
npm.cmd --prefix . audit
npm.cmd --prefix backend audit
npm.cmd --prefix frontend audit
Push-Location frontend
node phase2.mjs
Pop-Location
git diff --check
```

## Observed local results

- Backend 17 passed, 0 failed in 3153 ms. Includes v1 upgrade, partial v2/v3 repair, incompatible migration rollback, corrupt-target restore, future version refusal, CSV rollback and repeat import, pricing, worker deadlines, limits, signatures and OCR ambiguity.
- Ten synthetic line classifications repeated 100 times took 59.04 ms for 1000 matcher calls. Test-process RSS was 83,972,096 bytes at the end of the loop. This is a point sample, not peak memory or OCR engine accuracy.
- Fresh API startup including CSV took 1642 ms. The importer read 253,973 rows and performed 32 updates. This count is operations, not unique products.
- All ten HTTP rejection checks passed. A text PDF produced the expected candidate. Three simultaneous PDF requests with two slots returned 200, 200 and 429 in 223 ms.
- Both Chrome scenarios passed delayed search, clearing, denied location, stale location callback after manual fallback, PNG OCR, confirmation, compare, revocation and Find navigation. Synthetic PNG to confirmation took 841 ms desktop and 850 ms mobile.
- Backend typecheck, frontend lint and TypeScript/Vite build passed. Vite transformed 1772 modules in 459 ms. JS was 388.55 kB or 120.02 kB gzipped. npm audit found 0 vulnerabilities in each of the root, backend and frontend dependency trees after compatible updates.

## Original UI comparison

git ls-remote https://github.com/arpitt-jain/CureLink HEAD returned 500dd6e0f650ef775f02f670cde010a842401ded. Vite loaded the corresponding local Git source in memory with the same API, dependencies and styles. No stylesheet changed. The final run compared 1366×844 and 390×844 at home, search and upload. All six current views had zero horizontal overflow. Both home PNGs and desktop search matched byte for byte. Mobile search had identical measured control geometry but showed a one-pixel vertical offset under the fixed header. Upload height increased by 27 and 50 pixels respectively due to the privacy text already present at 6889af4. That notice was retained. Full screenshot parity is unverified. External tiles and fonts were blocked. See [release gates](PHASE2.md).
