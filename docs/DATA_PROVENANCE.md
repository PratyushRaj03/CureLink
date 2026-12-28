# Data Provenance

## Medicine catalogue

The bundled `updated_indian_medicine_data.csv` is used only as a catalogue enrichment source. The import updates existing medicine descriptions and side effects and is transactional.

## Demo inventory

The seed inventory is deterministic demonstration data. It is marked:

- `source_type='demo'`
- `availability_state='available'` or `'unavailable'`
- `verified_at=NULL`
- `price_verified_at=NULL`

It must not be described as verified live pharmacy inventory.

## Known limitations

- The CSV's source and update timestamp are not yet captured in a dedicated provenance table.
- No real pharmacy integration or verified live availability is implemented.
- The application does not claim clinical validation.
