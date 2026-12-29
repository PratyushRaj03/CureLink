# CureLink Med

<p align="center">
  <img src="./assets/logo.svg" alt="CureLink logo" width="72" height="72" />
</p>

<h1 align="center">CureLink Med</h1>

<p align="center"><strong>Explore medicine search and price comparison in a clearly labelled demonstration.</strong></p>

<p align="center">
  <a href="https://curelink-med.vercel.app"><strong>Open the demo</strong></a>
  &nbsp;·&nbsp;
  <a href="https://github.com/PratyushRaj03/CureLink/releases/tag/v2.0.0-rc.1"><strong>v2.0.0-rc.1</strong></a>
  &nbsp;·&nbsp;
  <a href="https://github.com/PratyushRaj03/CureLink/releases/download/v2.0.0-rc.1/CureLink-v2.0.0-rc.1-43de3bc2a87a.zip"><strong>Download source ZIP</strong></a>
  &nbsp;·&nbsp;
  <a href="#screenshots"><strong>Screenshots</strong></a>
  &nbsp;·&nbsp;
  <a href="./CHECKSUMS.txt"><strong>SHA-256 checksums</strong></a>
</p>

<p align="center"><strong>Demonstration only.</strong> Stores, prices, stock and locations are simulated. This is not medical advice, live pharmacy inventory or a clinically validated service. Public prescription uploads are disabled.</p>

## Screenshots

The gallery shows the current responsive interface and its disabled public upload state.

<table>
  <tr>
    <td width="50%" align="center">
      <a href="./screenshots/desktop-landing.png"><img src="./screenshots/desktop-landing.png" alt="CureLink desktop demonstration landing page" width="100%" /></a>
      <p><strong>Desktop landing</strong><br/><sub>Medicine search entry point with the synthetic-data notice.</sub></p>
    </td>
    <td width="50%" align="center">
      <a href="./screenshots/mobile-landing.png"><img src="./screenshots/mobile-landing.png" alt="CureLink mobile demonstration landing page" width="100%" /></a>
      <p><strong>Mobile landing</strong><br/><sub>Responsive layout with the same demonstration notice.</sub></p>
    </td>
  </tr>
  <tr>
    <td width="50%" align="center">
      <a href="./screenshots/desktop-comparison.png"><img src="./screenshots/desktop-comparison.png" alt="CureLink desktop sample medicine comparison" width="100%" /></a>
      <p><strong>Desktop comparison</strong><br/><sub>Sample pharmacy listings and simulated offer values.</sub></p>
    </td>
    <td width="50%" align="center">
      <a href="./screenshots/mobile-comparison.png"><img src="./screenshots/mobile-comparison.png" alt="CureLink mobile sample medicine comparison" width="100%" /></a>
      <p><strong>Mobile comparison</strong><br/><sub>Sample results arranged for a narrow screen.</sub></p>
    </td>
  </tr>
  <tr>
    <td width="50%" align="center">
      <a href="./screenshots/desktop-upload-disabled.png"><img src="./screenshots/desktop-upload-disabled.png" alt="CureLink desktop screen showing public prescription uploads disabled" width="100%" /></a>
      <p><strong>Public uploads disabled</strong><br/><sub>The demonstration interface does not accept prescription files.</sub></p>
    </td>
    <td width="50%" align="center">
      <a href="./screenshots/mobile-upload-disabled.png"><img src="./screenshots/mobile-upload-disabled.png" alt="CureLink mobile screen showing public prescription uploads disabled" width="100%" /></a>
      <p><strong>Mobile upload notice</strong><br/><sub>The same restriction remains visible on mobile.</sub></p>
    </td>
  </tr>
</table>

## About the project

CureLink is an independent demonstration built from the original CureLink interface. The hosted React application searches a fixed, read-only catalogue and displays synthetic pharmacy comparisons. The demo loads the catalogue once per page from the same site and runs searches in the browser.

The development source also contains prescription OCR and medicine-matching engineering. Those paths are not exposed by the public demo. OCR results require user review in the development workflow; independent clinical validation has not been completed.

## Features

- Responsive React interface for medicine search and sample price comparisons.
- Simulated pharmacy locations shown on a map.
- Explicit demonstration labels and a read-only JSON catalogue.
- Development OCR pipeline with file validation, bounded processing and user-confirmation controls.
- Floating navigation and a responsive map with OpenStreetMap tiles.

## Security and limitations

- The public demo accepts no prescription uploads and provides no medical guidance.
- All inventory, stock, prices and pharmacy locations are synthetic. They do not describe current pharmacy supply.
- Clinical accuracy and OCR performance have not been independently validated.
- Development-only upload controls validate file type, extension, signature and size. Prescription content is not written to application logs; these controls do not make the public demo a prescription service.
- Map markers use sample coordinates. Map tiles and provider marks are supplied by their respective services.
- The current public default branch is a showcase. Earlier public commits remain unchanged to preserve repository history.

## Technology

- React, TypeScript and Vite
- Leaflet for the demonstration map
- Node.js and Express in the private development source
- SQLite for local development and test fixtures
- Tesseract.js in the development OCR pipeline
- Vercel static hosting for the demo and read-only catalogue

## Source download and verification

Download the sanitized v2.0.0-rc.1 archive from the release page. The ZIP is **1,523,580 bytes**. Its SHA-256 is listed in [CHECKSUMS.txt](./CHECKSUMS.txt), together with the published checksum sidecar.

On Windows, run:

<pre><code>Get-FileHash .\CureLink-v2.0.0-rc.1-43de3bc2a87a.zip -Algorithm SHA256</code></pre>

On macOS or Linux, run:

<pre><code>shasum -a 256 CureLink-v2.0.0-rc.1-43de3bc2a87a.zip</code></pre>

The extracted source includes local development instructions and verification scripts. The private development repository contains the maintained source history, tests and configuration.

## Release history

- [v2.0.0-rc.1 demonstration prerelease](https://github.com/PratyushRaj03/CureLink/releases/tag/v2.0.0-rc.1) — independent static demonstration with simulated inventory.
- Historical release tags and assets remain available in the repository.

## Attribution

Developed by [Arpit Jain](https://www.arpitjain.dev/) and [Pratyush Raj Srivastava](https://www.pratyushsrivastava.in/).

CureLink originated in [Arpit Jain's repository](https://github.com/arpitt-jain/CureLink). The original interface and contributor attribution are preserved. Standalone v2 engineering, verification and demonstration deployment are by Pratyush Raj Srivastava. See the [ISC license](./LICENSE) and third-party notices in the source archive. Map data attribution belongs to [OpenStreetMap contributors](https://www.openstreetmap.org/copyright). No provider affiliation is implied.
