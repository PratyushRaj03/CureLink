# Changelog

## Unreleased - Phase 1

- Replaced destructive database startup with non-destructive schema initialization.
- Added schema version tracking, foreign keys, indexes and deterministic demo inventory.
- Added persistence regression test.
- Added upload MIME, extension, size and binary-signature validation.
- Removed prescription content from logs and sanitized error handling.
- Added strength-aware medicine candidate ranking and ambiguity metadata.
- Restricted price comparisons to positive, available offers.
- Added frontend stale-search cancellation and keyboard-accessible upload controls.
- Added GitHub Actions CI and Phase 1 architecture/privacy/data/deployment documentation.
