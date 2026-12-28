# Architecture

## Runtime

- Frontend: React 19, TypeScript and Vite.
- Backend: Node.js 20, Express 5, TypeScript via `tsx`.
- Database: SQLite through `better-sqlite3`.
- OCR: Tesseract.js with PDF text extraction fallback.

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
- `schema_migrations` and SQLite `user_version` record schema version 1.
- Demo inventory is explicitly labelled and cannot be presented as verified live stock.
- The backend does not persist prescription content.
