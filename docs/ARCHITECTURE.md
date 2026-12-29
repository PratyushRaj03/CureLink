# Public demonstration

The deployed frontend reads only [the fixed JSON catalogue](https://curelink-data-pratyushraj03.vercel.app/catalogue.json). Search, pagination and comparison are in-browser operations. No upload handler is deployed. The data endpoint receives no typed query or device coordinates. Map tiles can reveal the approximate viewed area to CARTO. Hosting providers may retain ordinary access metadata. The following notes apply to the separate local application only. Legacy CSV enrichment is opt-in and neither its data nor the OCR model is distributed.

# Architecture

## Runtime

- Frontend: React 19, TypeScript and Vite.
- Backend: Node.js 22.20, Express 5, TypeScript via `tsx`.
- Database: SQLite through `better-sqlite3`.
- OCR: isolated Tesseract image recognition or PDF text extraction.

## Data flow

1. The frontend calls `/api/medicines/search` or `/api/prescriptions/upload`.
2. Express validates upload metadata and file signatures.
3. OCR/PDF text is normalized in memory.
4. The backend ranks catalogue candidates and returns confidence/status metadata.
5. SQLite supplies medicine catalogue and demo inventory records.

## Key modules

- `backend/server.ts`: application entry point.
- `backend/db/setup.ts`: schema migration, deterministic seed and database connection.
- `backend/db/importCSV.ts`: CSV enrichment transaction.
- `backend/routes/api.ts`: API routes, matching, OCR and price queries.
- `frontend/src/App.tsx`: application state and API orchestration.
- `frontend/src/components/OCRUpload.tsx`: accessible prescription upload.

## Reliability boundaries

- Normal startup creates missing tables but never drops existing tables.
- `schema_migrations` and SQLite `user_version` record schema version 4.
- Demo inventory is explicitly labelled and cannot be presented as verified live stock.
- The backend does not persist prescription content.

## Demo release boundary

The candidate API binds IPv4 loopback. Browser uploads require a local Vite development flag. The server separately rejects uploads before multipart parsing except when synthetic staging is explicitly enabled outside production on the numeric loopback host. Forwarded uploads are rejected. Do not proxy this staging service. The UI requires per-candidate confirmation even with missing or incorrect response flags. Confirmation gates UI actions, not public catalogue queries.

The reviewed product table starts empty. A name or shared identity key never authorizes substitution. No public route creates reviews or offers. Sample locations and inventory are demonstration records. See [offer eligibility](PHASE2.md).
