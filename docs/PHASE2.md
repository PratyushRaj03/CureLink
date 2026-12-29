# Public demonstration

The deployed frontend reads only [the fixed JSON catalogue](https://curelink-data-pratyushraj03.vercel.app/catalogue.json). Search, pagination and comparison are in-browser operations. No upload handler is deployed. The data endpoint receives no typed query or device coordinates. Map tiles can reveal the approximate viewed area to CARTO. Hosting providers may retain ordinary access metadata. The following notes apply to the separate local application only. Legacy CSV enrichment is opt-in and neither its data nor the OCR model is distributed.

# CureLink Phase 2 operations

Use Node 22.20 and run npm ci in backend and frontend. Start each with npm run dev. The frontend reads VITE_API_BASE_URL. Backend variables are documented in backend/.env.example. Run backend commands from backend so relative paths and the English OCR model resolve consistently.

## Database and recovery

Stop writers before maintenance. Use a unique destination outside the checkout. Keep a separate protected copy. Example commands from backend follow.

```powershell
npm run db:backup -- ../snapshot-001.db
npm run db:restore -- ../snapshot-001.db
npm run dev
```

DATABASE_PATH selects the target. The default is db/pharmacy.db. Backup uses SQLite's snapshot API, refuses overwrite and checks integrity. Restore copies to a sibling staging directory, checks core columns, integrity, foreign keys and version, and retains the previous database and sidecars there. Check console paths and compare known records before reopening access. If interrupted during file replacement, keep the staging directory and matching sidecars together. Restore a validated snapshot offline. Never delete a corrupt source or mix WAL files across snapshots. This is manual recovery, with no automatic salvage or guarantee against power loss.

Startup runs bootstrap, additive migrations and normalization in an immediate transaction. Existing v1 and partial v2/v3 schemas advance to v4. Missing additive objects can be recreated. Invalid core tables, corrupt files and future versions should be investigated offline. Only a fresh schema receives demo seeds. Import uses the bundled CSV hash, skips completed content and records transactions. Descriptions and package metadata are enrichment only. Ambiguous normalized identifiers, discontinued entries, extra active ingredients and detected conflicts are skipped. Review the input before changing the hash or reimporting. No CSV prices become offers.

## Offer policy

Search, OCR and nearby results use the selected medicine ID. Only positive available in-stock verified offers with fresh price and stock timestamps qualify. Stock uses source_timestamp or verified_at. The default window is 24 hours. Missing, future and stale times fail closed. Unknown pack units or quantities yield null unit prices. Prices represent packs. Unit price divides by known package quantity. Online links are searches.

Price comparison can include another verified product only with matching reviewed_products group, route and release profile, named reviewers, matching generic composition, strength, formulation and identical pack. No groups ship enabled. A trusted reviewer must establish product equivalence independently before entering records. The database cannot validate reviewer qualifications or clinical equivalence. Never use this tool to authorize substitution. The local demo directory does not establish real-world locations or stock.

## API and OCR

Read endpoints are unauthenticated on loopback. Extraction is disabled except in opt-in local synthetic staging. There are no account or inventory mutation endpoints. CORS_ALLOWED_ORIGINS replaces the default list of localhost and loopback on 5173 only. Originless requests are permitted. CORS provides no authentication. Set an explicit local allowlist and restrict network exposure. Per-process IP limits are 120 requests per minute and 10 upload attempts per 15 minutes. Configure trusted proxy handling, authentication and shared enforcement before external exposure.

Uploads are memory-only, with a 12 MiB file limit and MIME, extension and magic byte checks. Filenames are never used as storage paths. Child processes limit decoding lifetime, with a 256 MiB JS heap setting, two slots by default (1–4) and a 25 second deadline (1–60 seconds). Native memory is outside that heap bound. Images are limited to 16 megapixels. Text PDFs support up to five pages. Upload scanned pages as images. English OCR output is limited to 8000 characters and 120 lines. Prescription text is returned to the caller and excluded from server error logs. Use synthetic data only.

The matcher evaluates one line at a time. Exact textual matches score 0.96, tentative matches 0.72 and incomplete matches 0.55. These are heuristic scores, never clinical probabilities. Abbreviations, conflicting forms, numbers or units and duplicate candidates need review. Up to 50 suggestions are returned. Every action requires confirmation in the UI. Handwriting, complex doses, brand variants and combination products remain unreliable. Missing formulation may be inferred as tablet in legacy catalogue normalization. Never rely on the parser for prescribing or dispensing.

## Release gates

Keep the PR draft. Before Phase 3 acceptance, validate a representative independently labelled OCR corpus, reviewed product mappings and a live inventory source. Exercise longer load and native memory limits, multi-instance security, durable storage and interrupted restore drills. Verify maps, fonts, external providers and device permissions on target browsers. The current tests use offline fixtures. No production rollout is included.
