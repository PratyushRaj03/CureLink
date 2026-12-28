# API

## Medicines

- `GET /api/medicines/search?q=<query>`: pageless compatibility search.
- `GET /api/medicines/:id/price-comparison`: available local offers and online search links.
- `GET /api/pharmacies/nearby?lat=&lng=&medicine_id=`: nearby pharmacy results.

## Prescription upload

- `POST /api/prescriptions/upload` with multipart field `prescription`.
- Supported: JPG, PNG, WEBP and PDF.
- Maximum size: 12 MB.
- Response includes extracted text, ranked medicine candidates, confidence, match status and confirmation requirement.

## Compatibility and validation

Existing API response fields remain available. New fields are additive. Invalid upload content returns a sanitized error. Price results exclude unavailable, unknown-price and non-positive offers.
