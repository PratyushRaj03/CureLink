# Standalone verification

Commands from the repository root on Node 22.20 and Chrome follow.

```sh
npm --prefix backend test
npm --prefix backend run typecheck
npm --prefix frontend run lint
npm --prefix frontend run build
npm --prefix frontend audit
npm --prefix backend audit
node scripts/check-demo.mjs
cd frontend
node verify-demo.mjs
```

18 backend tests passed. Typechecking, lint and build passed. Both npm audits reported zero vulnerabilities. Fixture validation checks price minimums, store references, simulation flags and the production API pin.

## Public Chrome measurements

| Viewport | HTTP requests | Catalogue reads | Page or console errors |
|---|---:|---:|---:|
| 1366 × 844 | 26 | 8 | 0 |
| 390 × 844 | 17 | 8 | 0 |

Both scenarios loaded 18 simulated pharmacies, selected a store and then a medicine, checked three offers at ₹23, ₹27 and ₹31, verified unknown and empty states, and checked disabled file selection. No upload request left the browser. Data requests used the exact JSON URL with no query parameters. The only other observed hosts were the new site, Google Fonts and CARTO. Manual empty POST checks returned 404 at both new upload paths.

Both deployments returned HTTPS 200. The HTML, JS, CSS, notices and catalogue matched local SHA-256 digests. Vercel function logs had no entries in the checked window. No functions are deployed. This does not exclude infrastructure access logs.

| Screen | Desktop | Mobile |
|---|---|---|
| Home | [View](demo/1366-home.png) | [View](demo/390-home.png) |
| Price comparison | [View](demo/1366-comparison.png) | [View](demo/390-comparison.png) |
| Upload restriction | [View](demo/1366-upload.png) | [View](demo/390-upload.png) |

Screenshots of the demonstration may include © OpenStreetMap contributors and © CARTO. The original CSS files are unchanged. Wording reflects the simulation. A single table heading identifies simulated offers so competing badges do not obscure mobile store names.

## Historical local verification at d2ec388

The following results predate the standalone build. They used local resources including the English model and legacy catalogue. They are not measurements of the public site. No patient records were used.

- 18 backend tests passed. The interruption test forces process exit 77 after moving the original DB. Startup refuses to seed while a marker is present. An offline restore retained a sentinel and passed integrity checks across test and production environment flags on the same local disk. No cloud durability inference follows.
- 16 prelabelled synthetic PNG cases used three typefaces, contrast and tilt variations, multiple lines, incompatible units, mixed brands, formulations, release markers, combination products, irrelevant text and a blank scan. The labels were authored separately from decoder output in the test script. They have no independent human sign-off. All 14 nonempty candidate sets contained the required names. The irrelevant and blank controls produced no suggestions, including one blank rejection. There were 18 additional suggestions and zero unexpected exact labels. This is not a clinical accuracy estimate.
- A 75.41 s localhost run made 185 searches at 400 ms intervals. 156 returned 200 and 29 returned 429. Combined p95 was 4.61 ms. Two parallel extraction loops ran 240 repeated synthetic images with zero text check failures and p95 781 ms. This measures the decoder directly, separately from HTTP upload limits.
- 3273 samples at 40 ms intervals recorded a maximum single decoder process RSS of 107,790,336 bytes, process high-water mark 107,444 KiB, V8 malloced memory 14,991,240 bytes and external memory 32,626,855 bytes. These overlapping measurements do not isolate every native allocation, worker heap or combined server peak. No container memory guarantee follows.
- Production mode rejected an upload with 403 even with the staging flag. Ten HTTP rejection cases passed. Concurrent text PDFs returned 200, 200 and 429 in 425 ms. Upload attempt eleven was throttled with Retry-After. A synthetic PDF marker was absent from captured server stdout, stderr and the SQLite file.
- Desktop and mobile passed search cancellation, denial and stale geolocation, keyboard file selection, invalid file alert, PNG confirmation, revocation and Find navigation. A mocked ambiguous result with confirmation disabled in the payload could not unlock actions. A granted Chrome permission context used synthetic coordinates. PNG to confirmation was 853 and 851 ms. This is smoke coverage, not a full assistive technology or physical device audit.
- A fresh API start with the repository CSV took 3531 ms for 253,973 records and 32 updates. The original hosted provider homepages for 1mg, PharmEasy, Netmeds and Apollo returned 200. That establishes reachability only.
