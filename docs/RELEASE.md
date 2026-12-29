# CureLink v2.0.0-rc.1 · Standalone demonstration

Try [medicine search and the sample map](https://curelink-pratyushraj03.vercel.app) using the [separate read-only catalogue](https://curelink-data-pratyushraj03.vercel.app/catalogue.json).

- Browser-side search and distance calculations. Synthetic store prices are clearly marked.
- No live inventory, clinical validation, patient accounts or public prescription uploads.
- Local engineering tools include SQLite backup and restore, bounded optical character recognition tests and confirmation checks. These are not hosted services.
- Original design by [arpitt-jain](https://github.com/arpitt-jain/CureLink). Standalone v2 by Pratyush Raj Srivastava. ISC source license and third-party notices included.

Download the release ZIP and matching .sha256 file. Verify with Get-FileHash -Algorithm SHA256 in PowerShell or sha256sum -c on Linux. The archive excludes legacy data and model files. See docs/CURELINK_V2_WORKFLOW.md for reproducibility and docs/TESTING.md for evidence.

This is a prerelease for demonstration, not a stable healthcare service. Third-party maps, fonts and outbound provider links depend on their respective operators.
