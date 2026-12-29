# CureLink Med · Independent web demonstration

[Live demo](https://curelink-pratyushraj03.vercel.app) · [Source](https://github.com/PratyushRaj03/CureLink) · [Sample API](https://curelink-data-pratyushraj03.vercel.app/catalogue.json)

I extended [arpitt-jain’s original interface](https://github.com/arpitt-jain/CureLink) with cancellable search, explicit prescription review and recoverable SQLite storage. For the public demo, I separated hosting into two static projects. The browser calculates distances and filters a fixed sample catalogue without sending search terms or coordinates to the data service.

The public site demonstrates 18 sample pharmacy locations, price comparisons and unknown-price handling. I tested the desktop and mobile experience in Chrome. Clinical use, verified inventory and public uploads are outside this demonstration.

[Desktop](demo/1366-home.png) · [Mobile comparison](demo/390-comparison.png) · [Verification](TESTING.md)

React, TypeScript, Leaflet, Vite, Vercel, Playwright, GitHub Actions. Local development also uses Express, SQLite and Tesseract.js.
