# Changelog

## Live demo updates since v2.0.0-rc.1

- Moved the demo to [CureLink Med](https://curelink-med.vercel.app) and bundled the read-only catalogue with the site.
- Switched to OpenStreetMap tiles and fixed the map overlap and narrow-screen legend.
- Added floating navigation, footer information, developer links and a shared indigo logo and favicon.

## v2.0.0-rc.1 (standalone demonstration prerelease)

- Published independent static sites with simulated price comparison and no upload service.
- Preserved contributor credit and filtered source history. Archived the original v1 showcase separately.

- Added v4 migration and recovery drills, reviewed-only price comparisons and bounded OCR.
- Restricted uploads to opt-in local synthetic tests and required confirmation for every candidate.
- Added browser, label, load and privacy checks. Preserved the original visual system.
- Stable v2.0.0 remains blocked pending independent review, durable hosting and authorization.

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
