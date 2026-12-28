# CureLink v2 Phase 1 Workflow

This phase upgrades the verified v1.0.0 source archive without deploying production changes.

## Verified baseline

- Source archive: `curelink-source-v1.0.0.zip`
- SHA-256: `34bec4b2c1b494b1c70ae67bce940841d81e6e7be81197b74cd53a0b21c42382`
- Showcase source commit: `500dd6e`
- Feature branch: `feature/curelink-v2-core`

## Implementation status

- Database startup is non-destructive and schema version 1 is tracked.
- Existing records survive repeated initialization.
- Demo inventory is deterministic and labelled `source_type='demo'`.
- Prescription uploads validate MIME, extension and file signatures.
- Prescription text is excluded from logs and error responses are sanitized.
- Medicine candidate ranking requires strength agreement and distinguishes exact/tentative matches.
- Price comparisons only use positive, available offers.
- Frontend search requests cancel superseded responses.
- Upload controls are keyboard accessible and announce progress/errors.
- Automated persistence test and GitHub Actions CI are included.

## Remaining Phase 2/3 work

- Add full OCR preprocessing and a user-editable review interface.
- Add complete database migration/backup scripts and failed-import rollback tests.
- Add API request validation, centralized errors, security headers and endpoint rate limits.
- Add frontend stale-location request cancellation and expanded accessibility tests.
- Validate OCR against a documented synthetic fixture corpus.
- Add production storage and deployment evidence before making claims.
