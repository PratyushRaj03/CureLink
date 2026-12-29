# Public demonstration

The deployed frontend reads only [the fixed JSON catalogue](https://curelink-data-pratyushraj03.vercel.app/catalogue.json). Search, pagination and comparison are in-browser operations. No upload handler is deployed. The data endpoint receives no typed query or device coordinates. Map tiles can reveal the approximate viewed area to CARTO. Hosting providers may retain ordinary access metadata. The following notes apply to the separate local application only. Legacy CSV enrichment is opt-in and neither its data nor the OCR model is distributed.

# API

## Medicines

- `GET /api/medicines/search?q=<query>`: paginated search with limit 1–100 and offset 0–100000. Query length is 1–100 and wildcard characters are rejected.
- `GET /api/medicines/:id/price-comparison`: available local offers and online search links.
- `GET /api/pharmacies/nearby?lat=&lng=&medicine_id=`: nearby pharmacy results.

## Prescription upload

- `POST /api/prescriptions/upload` with multipart field `prescription`.
- Supported: JPG, PNG, WEBP and PDF.
- Maximum size: 12 MiB. Only one file and no text fields are allowed.
- Response includes extracted text, ranked medicine candidates, confidence, match status and confirmation requirement.

## Compatibility and validation

Existing API response fields remain available. New fields are additive. Invalid upload content returns a sanitized error. Price results exclude unavailable, unknown-price and non-positive offers.

See [Phase 2](PHASE2.md) for offer eligibility, confirmation, resource limits and recovery.
