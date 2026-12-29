# Standalone workflow

Work from main in PratyushRaj03/CureLink, GitHub repository ID 1515854086. The historical fork and its draft PR are archival evidence only. Never push legacy branches or tags to this repository. The old v1.0.0 release ZIP was verified at SHA-256 34bec4b2c1b494b1c70ae67bce940841d81e6e7be81197b74cd53a0b21c42382. It is excluded from this distribution.

| Source revision | Filtered revision | Milestone |
|---|---|---|
| 500dd6e | 2514e0b | Original by arpitt-jain |
| 6889af4 | 88c66ec | Core persistence |
| 3514e0a | ec85d6d | Phase 2 |
| d2ec388 | c29e5a3 | Verified local candidate |

Source filtering removed local automation, data files, models and unused assets. No old Git object database is required. The standalone changes add a static read-only public deployment. The historical showcase-only commit remains in the backup.

1. Install locked dependencies. Use the README commands and require passing GitHub Actions. Keep private files, CSV data, credentials and OCR models out of commits.
2. Review fixture changes in demo-api/catalogue.json. Keep demo labels and never add real patient or pharmacy records. Run `node scripts/check-demo.mjs` after building.
3. Follow [deployment](DEPLOYMENT.md). Verify canonical origins and run `node verify-demo.mjs` from frontend with Chrome installed. Review screenshots in release-artifacts/current before copying approved captures into docs/demo.
4. After confirming permissions and attribution, run `python scripts/package-demo.py HEAD` with Python 3.13 in a clean checkout. Compare independent builds of the same revision. The script refuses overwrite. Verify ZIP integrity, all file names and SHA-256 before uploading.
5. Publish only as a prerelease. Never reuse a published tag. Stable promotion and medical processing require a separate review.
