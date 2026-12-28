# Testing

## Local commands

```powershell
npm --prefix backend test
npx --prefix backend tsc --noEmit --target ES2022 --module commonjs --esModuleInterop --skipLibCheck server.ts routes/api.ts db/setup.ts
npm --prefix frontend run lint
npm --prefix frontend run build
```

## Deterministic coverage

- Database startup preserves an existing medicine across repeated initialization.
- Demo inventory provenance is asserted.
- Frontend production build validates TypeScript and bundling.

## Planned fixtures

- Synthetic prescription images/PDFs.
- Similar names and differing strengths.
- Unreadable and incomplete scans.
- Unavailable cheaper offers and stale pricing.
- Keyboard upload and stale frontend request cases.
