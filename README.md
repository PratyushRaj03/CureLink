# 🏥 CureLink Med Platform

**v2.0.0-rc.1 · Local demonstration only**

Search a sample medicine catalogue and explore simulated pharmacy locations. There is no verified live stock feed, clinical validation or public OCR service in this candidate. Never upload patient data. The historical hosted demo is a separate deployment.

[Release notes](docs/RELEASE.md) · [Verification](docs/TESTING.md) · [Staging and rollback](docs/DEPLOYMENT.md) · [Privacy](docs/SECURITY_AND_PRIVACY.md)

Original UI by [arpitt-jain](https://github.com/arpitt-jain/CureLink) at 500dd6e. Phase 1 and 2 engineering by Pratyush Raj Srivastava. Existing Git history and v1.0.0 remain intact.

## 🛠️ Technology Stack

**Frontend**
- **Framework:** React 19 & Vite
- **Styling:** Vanilla CSS (Modern Variables, Flexbox/Grid, IntersectionObserver Animations)
- **Mapping:** React-Leaflet (`leaflet`)
- **Icons:** Lucide React

**Backend**
- **Server Environment:** Node.js (Express 5.x)
- **Database:** `better-sqlite3`
- **Machine Learning / File Parsing:** Tesseract.js (OCR), PDF-Parse, Multer (Memory Storage)
- **Execution Engine:** TSX (TypeScript runtime engine)

## 📦 Getting Started

### Prerequisites
Use Node.js 22.20.0 and npm as tested. Install Chrome for browser tests.

### 1. Installation

Clone this repository to your local machine:
```bash
git clone --branch feature/curelink-v2-core https://github.com/PratyushRaj03/CureLink.git
cd CureLink
```

Install backend dependencies:
```bash
cd backend
npm ci
```

Install frontend dependencies:
```bash
cd ../frontend
npm ci
```

### 2. Environment Variables

In the `backend` folder, duplicate `.env.example` as `.env`:
```bash
cp .env.example .env
```
Set the backend port, database path and browser origins in `backend/.env`. Copy `frontend/.env.example` to `frontend/.env` for a custom API URL. Run the following commands from the project root in separate terminals.

### 3. Running the Platform

**Starting the Backend Data Engine**
The backend scripts automatically initialize the SQLite DB and map the CSV dataset upon first run.

```bash
cd backend
npm run dev
# The backend will be accessible locally on http://127.0.0.1:4000
```

**Starting the Frontend Client**
In an additional terminal, navigate to the frontend directory:

```bash
cd frontend
npm run dev
# The frontend will be accessible locally on http://localhost:5173
```

## 📂 Architecture Overview

```yaml
CureLink/
├── backend/
│   ├── db/
│   │   ├── importCSV.ts    # 250K+ row Medicine data enrichment tool
│   │   ├── pharmacy.db     # SQLite generated DB
│   │   └── setup.ts        # Automated Schema & Seed logic
│   ├── routes/
│   │   └── api.ts          # Core REST API utilizing Haversine spatial math
│   └── server.ts           # Express Application Entry
└── frontend/
    └── src/
        ├── components/     # ComparisonPanel, NearbyMap, PrescriptionResults, OCRUpload 
        ├── App.tsx         # Main Landing Entry with scroll-reveal logic
        ├── index.css       # Core Design Tokens
        └── types.ts        # Comprehensive TS Interfaces
```

## 🛡️ License

This project is licensed under the ISC License.