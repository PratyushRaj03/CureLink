# Public demonstration

The deployed frontend reads only [the fixed JSON catalogue](https://curelink-data-pratyushraj03.vercel.app/catalogue.json). Search, pagination and comparison are in-browser operations. No upload handler is deployed. The data endpoint receives no typed query or device coordinates. Map tiles can reveal the approximate viewed area to CARTO. Hosting providers may retain ordinary access metadata. The following notes apply to the separate local application only. Legacy CSV enrichment is opt-in and neither its data nor the OCR model is distributed.

# Demo security and privacy

Use synthetic text only. The candidate has no patient accounts, clinical authorization or public upload workflow. Production mode and default startup reject upload requests. Read-only search is unauthenticated. Loopback binding is intentional. Never expose the staging port, enable an open tunnel or assume CORS is an identity check.

Express ignores forwarded addresses. Set CORS_ALLOWED_ORIGINS explicitly. In-process limits are 120 requests per IP per minute and 10 upload attempts per 15 minutes. A two-slot default and independent child cap restrict extraction. Limits reset on restart. Public hosting requires a verified proxy chain, TLS, identity and authorization, distributed quotas, log redaction, and native process memory limits. These controls have not been established on the historical hosts.

Uploads use memory storage with one file, no extra fields and a 12 MiB cap. Extension, MIME and signature must agree. Filename is never a storage path. Decoder limits are 16 MP, five text PDF pages, 8000 characters, 120 lines and 25 seconds by default. A 256 MiB V8 old-space setting is not an OS memory limit. Errors omit content, file names, request IDs and decoder messages. API responses request no caching.

Extracted text and suggestions are returned to the browser and can remain in React state while the page is open. Close the tab after testing. The server has no prescription persistence path. A canary test checks process stdout/stderr and the SQLite file. This does not cover browser extensions, crash dumps, swap, third-party infrastructure, proxies or historical logs. Search and map URLs may contain medicine names and coordinates. CARTO receives tile requests, Google serves fonts, and provider links send searches when followed. Never enter personal data. Do not infer any guarantee for historical deployments.
