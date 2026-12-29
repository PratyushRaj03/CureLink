# CureLink Med

[Open the demo](https://curelink-pratyushraj03.vercel.app) · [Read-only catalogue](https://curelink-data-pratyushraj03.vercel.app/catalogue.json) · [v2.0.0-rc.1](https://github.com/PratyushRaj03/CureLink/releases/tag/v2.0.0-rc.1)

**Demonstration only.** All stores, prices and availability are simulated. No live pharmacy inventory, medical guidance, prescription service or clinical validation. Public uploads are disabled.

Try searching for **Dolo**. Select the result to display three sample stores. Open **Compare Prices** to see ₹23, ₹27 and ₹31. **Brufen** demonstrates an unknown price. Searches run in the browser against a fixed JSON catalogue.

![Desktop demo](docs/demo/1366-home.png)

[Desktop comparison](docs/demo/1366-comparison.png) · [Mobile comparison](docs/demo/390-comparison.png) · [Disabled uploads](docs/demo/390-upload.png)

## Run locally

Use Node.js 22.20 and npm. From the repository root run the following.

```sh
npm ci --prefix frontend
npm ci --prefix backend
npm run build --prefix frontend
npm test --prefix backend
npm run typecheck --prefix backend
npm run lint --prefix frontend
```

For local development, start `npm run dev --prefix backend` and `npm run dev --prefix frontend` in separate terminals. Open http://127.0.0.1:5173. Development uses the local SQLite API with no verified offers. The published static build uses a different, read-only demo catalogue. Production CORS allows only the canonical hosted frontend. The [workflow](docs/CURELINK_V2_WORKFLOW.md) explains verification and release packaging.

## Project documentation

- [Architecture](docs/ARCHITECTURE.md) and [data provenance](docs/DATA_PROVENANCE.md)
- [Tests](docs/TESTING.md), [privacy](docs/SECURITY_AND_PRIVACY.md) and [deployment](docs/DEPLOYMENT.md)
- [Release notes](docs/RELEASE.md) and [portfolio](docs/PORTFOLIO.md)

## Attribution

Originally published by [arpitt-jain](https://github.com/arpitt-jain/CureLink/tree/500dd6e0f650ef775f02f670cde010a842401ded). Standalone v2 engineering and deployment by Pratyush Raj Srivastava. This repository retains filtered source history and author attribution. See the [ISC license](LICENSE) and [third-party notices](frontend/demo-public/THIRD_PARTY_NOTICES.txt). Map data © OpenStreetMap contributors and © CARTO. Provider names and marks belong to their respective owners. No affiliation is implied.
