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
