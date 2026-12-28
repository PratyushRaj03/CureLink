# Security and Privacy

## Current controls

- Prescription upload MIME, extension and binary-signature validation.
- 12 MB upload limit and 10 uploads per IP per 15-minute window.
- Prescription text is not written to server logs.
- Processing errors log only a sanitized request identifier and category.
- Error responses do not expose internal paths or stack traces.
- OCR/PDF processing uses request memory and no prescription database.
- CORS remains enabled for compatibility; production origins should be restricted.

## Data handling

- Uploaded files are held in memory for processing.
- No prescription content is intentionally persisted.
- Synthetic fixtures only are used for development tests.
- Users are shown that prescription data is processed in memory and not stored.

## Known limitations

- Centralized security headers, full request validation and production CORS allowlists are not yet complete.
- OCR concurrency and processing timeout controls require additional load testing.
- A formal incident-response and retention policy remains Phase 2 work.
