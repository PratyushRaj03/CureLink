# Deployment

## Local development

```powershell
npm ci --prefix backend
npm ci --prefix frontend
npm --prefix backend run dev
npm --prefix frontend run dev -- --host 0.0.0.0
```

The backend uses `http://localhost:4000`; the frontend uses `http://localhost:5173`.

## Render and storage

The current free-tier Render filesystem may be ephemeral. A database file in an ephemeral directory can disappear on redeploy or restart. Do not claim durable storage without evidence.

Sustainable free-tier options should be evaluated without purchasing a persistent disk or database subscription. Until durable storage is confirmed, document the limitation and use a durable external service only when approved.

## Release gates

Do not deploy Phase 1 changes to production without:

- owner authorization,
- durable storage evidence,
- a verified backup/recovery procedure,
- CI pass,
- privacy and OCR fixture validation.
