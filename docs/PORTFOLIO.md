# CureLink Med · Demonstration release candidate

I extended [arpitt-jain’s original frontend](https://github.com/arpitt-jain/CureLink) with safer prescription review and a recoverable SQLite catalogue. The key decision was to show an unknown price when the data could not support a comparison. Cross-product offers need explicit review, and a user must confirm each OCR suggestion before taking action.

I tested a simulated interruption halfway through database replacement, then restored a saved record and checked it after two restarts. A 75-second local exercise ran 240 image extractions alongside 185 API requests. The varied synthetic set exposed 18 additional candidates, which is why prescription processing remains confined to local tests.

**Tools** · React, TypeScript, Express, SQLite, Tesseract.js, Playwright and GitHub Actions.

[Engineering evidence](TESTING.md) · [Original desktop screenshot](screenshots/1366-home-base.png) · [Candidate mobile screenshot](screenshots/390-home-new.png) · [Draft pull request](https://github.com/PratyushRaj03/CureLink/pull/1)

This is a software demonstration. It does not establish clinical accuracy, live pharmacy inventory, user adoption or savings.
