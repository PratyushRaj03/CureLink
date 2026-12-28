# Local demonstration and rollback

Use Node 22.20, npm and Chrome. From the repository root run the following commands in PowerShell.

```powershell
npm ci --prefix backend
npm ci --prefix frontend
Push-Location frontend
$env:CHECK_ASSETS='1'
node phase2.mjs
Pop-Location
```

This automated staging environment uses a new temporary SQLite file, synthetic uploads, ports 43821–43823 and the original local Git baseline. Remove CHECK_ASSETS for offline comparison. The test stops the servers and prints its screenshot directory. For a source ZIP without Git history use the README startup commands. Leave uploads disabled. The optional catalogue CSV is excluded from the source ZIP pending redistribution review. Run from the repository for CSV benchmarks.

## Hosting observations

The historical Vercel page returned 200 with the CureLink Med title. No matching project was listed in the connected Vercel team. Render search timed out at 28 seconds then returned 200 with wildcard CORS. Dashboard access required sign-in. Neither hostname establishes which SHA is deployed. No live load tests or uploads were sent. The historical demo must not be used with patient data. Hosting owners should disable any exposed prescription route pending review.

[Render free service storage](https://render.com/docs/free) is ephemeral and cannot attach a persistent disk. Local SQLite cannot establish durability on that tier. Actual plan, mounts, proxy, access rules, logging and restart behaviour were not verified. No infrastructure was purchased. Production is blocked.

## Owner-operated rollback

1. Stop traffic and writers, disable uploads, and record both deployment IDs, Git revisions and configuration references. Preserve a validated pre-change snapshot outside the service filesystem.
2. Restore the previous owner-approved frontend and API revisions together with their original compatible configuration. Keep traffic closed. Never roll an older binary over an incompatible schema.
3. For SQLite, follow [offline recovery](PHASE2.md). An interrupted swap leaves DATABASE_PATH.restoring containing the stage directory. Inspect the candidate, previous file and any sidecars. Preserve all files together. Only after confirming no restore is running and securing a valid snapshot, move the marker into the recovery directory and rerun db:restore from that snapshot. A stale marker intentionally blocks startup.
4. Verify integrity, schema, reference rows, denied uploads, exact allowed origins and inventory exclusions. Restart and compare again. Keep traffic closed if any gate fails. Only owners can authorize reopening.
