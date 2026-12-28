# CureLink v2.0.0 release draft

| Field | Proposed value |
|---|---|
| Title | CureLink v2.0.0 · Medicine search and prescription review |
| Candidate | v2.0.0-rc.1 |
| Target | Reviewed commit on feature/curelink-v2-core in PR #1 |
| Draft | true |
| Prerelease | true for candidate only |
| Make latest | false |
| Prior release | [v1.0.0](https://github.com/PratyushRaj03/CureLink/releases/tag/v1.0.0) |

No release or tag has been created. Do not publish this metadata as a stable release. The candidate is a local demonstration with sample locations, unverified inventory and no public prescription processing.

## Proposed notes

CureLink keeps the original React and Leaflet experience while adding transactional SQLite upgrades, offline restore safeguards, bounded document extraction and explicit confirmation. Only reviewed product groups qualify for cross-product price comparisons. No such groups are enabled in the seed data. This project has no clinical validation or live stock feed. See [testing](TESTING.md) and [security](SECURITY_AND_PRIVACY.md).

Credit to [arpitt-jain](https://github.com/arpitt-jain/CureLink) for the original frontend and Pratyush Raj Srivastava for v2 engineering. Retain the existing history and third-party notices. Verify data, model and asset redistribution rights before publishing.

## Candidate assets

Run `python scripts/package-demo.py HEAD` in a clean checkout. The script packages committed source, lockfiles, the English OCR model, documentation and screenshots with fixed timestamps and file modes. It excludes the optional data CSV, databases, personal settings, agent state, build output, credentials and installed dependencies. It refuses overwriting an existing package. Compare the adjacent SHA-256 file with `Get-FileHash -Algorithm SHA256 <archive>`. Use the same revision and Python 3.13 for reproduction.

## Hold points

Independent human adjudication of representative prescriptions, removal or review of excess suggestions, verified inventory and product mappings, authenticated infrastructure review, production privacy and native resource controls, durable recovery across actual deployments, and explicit repository and hosting owner approval are outstanding. Preserve the demo restrictions until those gates pass.
