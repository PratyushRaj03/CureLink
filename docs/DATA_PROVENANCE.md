# Demonstration data

The public [fixture](../demo-api/catalogue.json) contains 12 sample brand labels from the original application's ISC-licensed source, 18 synthetic store entries with illustrative Delhi coordinates, and 33 deterministic sample offers. Prices are invented for interface testing only. No amounts represent verified offers. Brufen intentionally has no price. There are no patient records, contact details, real pharmacy claims or clinically reviewed groups.

The separate development backend retains the original local seed logic for regression tests. Its simulated inventory is excluded from verified offers. CSV enrichment requires explicit CURELINK_APPROVED_CSV and a separately approved local source. The previous catalogue CSV, model binary, user databases and old release archive are excluded throughout standalone history.
