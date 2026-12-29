# Independent demonstration hosting

Both projects are on the owner's Vercel Hobby team. Static deployments were uploaded directly. Git pushes run CI and do not automatically deploy. No historical host is a dependency.

| Project | Contents |
|---|---|
| [curelink-pratyushraj03](https://curelink-pratyushraj03.vercel.app) | Only frontend/dist and frontend/vercel.json |
| [curelink-data-pratyushraj03](https://curelink-data-pratyushraj03.vercel.app) | Only demo-api/index.html, catalogue.json and vercel.json |

The data site has no write routes, server-side database or prescription function. Hobby quotas apply and service continuity is not guaranteed. Deployments replace immutable files. No persistent storage or paid resources are used. The demo deliberately does not offer real inventory, real pharmacy routing or live OCR.

## Configuration and rollback

The frontend's production data origin is pinned in frontend/src/api.ts. Only local development reads VITE_API_BASE_URL. No project secrets are required. Leave both synthetic OCR flags off. The API allows browser reads from the canonical frontend origin only. Alternate aliases and localhost may fail CORS. The frontend CSP limits API connections, Google Fonts and CARTO images. HTTPS, HSTS, frame denial, nosniff, restricted permissions and no-referrer headers are configured.

Deploy the data files first, then the verified frontend build. Use only the two project IDs recorded below. Do not include source folders, .env files or machine state. Verify domain, response headers and file hashes and repeat browser tests. If verification fails, restore the previous known-good static deployment in each affected project and repeat the tests. For the first release with no good prior version, take the affected site offline until verified. Never point to an old provider.

- Data project `prj_434q9IoebEg2etsMEYRpz54EIbgi`
- Frontend project `prj_lUBts3AUX12IEVxAgkrzwsIsbAKT`

Local SQLite restore procedures are in [Phase 2 operations](PHASE2.md). They do not apply to the hosted demo.
