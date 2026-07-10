# Nexus Protocol — Enterprise Blockchain Admin Dashboard

A full-stack Web3 enterprise admin platform built with **React 19 + Vite** (frontend) and **FastAPI** (backend), featuring MongoDB Atlas integration, SMTP email/OTP authentication, real-time crypto telemetry, and smart contract management.

---

## Local Development Setup

### Prerequisites

| Tool | Minimum Version | How to check |
|------|----------------|--------------|
| Python | 3.11+ (3.13.x tested) | `python --version` |
| Node.js | 18+ (v25.x tested) | `node --version` |
| npm | 8+ | `npm --version` |
| MongoDB | Atlas account or local 6.0+ | — |

---

### 1. Clone & Configure Environment

```bash
# Clone the repository
git clone <your-repo-url>
cd BlockChain

# Create your .env file from the example template
copy .env.example .env
```

Edit `.env` and fill in your real credentials. The file has these required variables:

```
FREE_CRYPTO_API_KEY=    # CoinGecko API key
MONGO_URI=              # MongoDB Atlas connection string (preferred for local dev)
MONGO_URL=              # Fallback/Docker MongoDB URL
SMTP_SERVER=            # SMTP host (e.g. smtp.gmail.com)
SMTP_PORT=              # SMTP port (e.g. 587)
SMTP_USER=              # Your email address
SMTP_PASS=              # Your Gmail app password
```

> **Never commit your `.env` file.** It is listed in `.gitignore`.

---

### 2. Backend Setup

The backend is a **FastAPI** application located in `backend/main.py`.

```bash
# From the project root — create the virtual environment
cd backend
python -m venv venv

# Install dependencies using the venv interpreter directly
# (avoids PowerShell activation policy issues)
venv\Scripts\python.exe -m pip install --upgrade pip
venv\Scripts\python.exe -m pip install -r requirements.txt
```

**Required Python packages** (from `backend/requirements.txt`):
- `fastapi>=0.110.0`
- `uvicorn[standard]>=0.28.0`
- `pydantic>=2.6.0`
- `pymongo>=4.6.0`
- `dnspython>=2.6.0`
- `python-dotenv>=1.0.0`

---

### 3. Frontend Setup

```bash
# From the project root
npm install
```

---

## Running Locally

### Option A — Quick Start (two separate terminals)

**Terminal 1 — Backend:**
```bash
cd BlockChain\backend
venv\Scripts\python.exe -m uvicorn main:app --reload --host 0.0.0.0 --port 8000
```

**Terminal 2 — Frontend:**
```bash
cd BlockChain
npm run dev
```

### Option B — Batch Scripts (Windows)

Double-click or run from the project root:

```bash
# Opens backend and frontend in two separate windows automatically
start-project.bat

# Or start individually:
start-backend.bat   # Terminal 1
start-frontend.bat  # Terminal 2
```

---

## Local URLs

| Service | URL |
|---------|-----|
| **Frontend** | http://localhost:5173 |
| **Backend API** | http://localhost:8000 |
| **Interactive Docs** | http://localhost:8000/docs |
| **OpenAPI JSON** | http://localhost:8000/openapi.json |

---

## MongoDB Configuration

The backend automatically selects the MongoDB URI in this order:
1. `MONGO_URI` from `.env` — MongoDB Atlas cloud connection (recommended for local dev)
2. `MONGO_URL` from `.env` — Local or Docker MongoDB URL
3. Falls back to in-memory storage if both fail

> **Docker note:** The `MONGO_URL=mongodb://mongodb:27017/...` in docker-compose.yml uses the Docker internal hostname `mongodb`. This hostname is **not resolvable** when running the backend directly from a Windows terminal. For local terminal development, use your Atlas `MONGO_URI` or a local MongoDB instance (`mongodb://localhost:27017/...`).

---

## Docker (Optional)

If you prefer to run everything in Docker:

```bash
docker-compose up --build
```

This starts the frontend (nginx, port 5173→80), backend (port 8000), and MongoDB (port 27017) in containers.

---

## Windows Troubleshooting

### `ModuleNotFoundError: No module named 'app'`
You ran `uvicorn app.main:app` — there is no `app/` package. The correct command is:
```
venv\Scripts\python.exe -m uvicorn main:app --reload --port 8000
```
(Run this **from inside the `backend/` directory**.)

### PowerShell `Activate.ps1` script blocked
Use the venv interpreter directly instead of activating:
```
venv\Scripts\python.exe -m pip install -r requirements.txt
venv\Scripts\python.exe -m uvicorn main:app --reload --port 8000
```

### MongoDB SSL handshake error on Python 3.13
Python 3.13 changed default SSL behavior. The connection already includes `tlsInsecure=True` to work around this. If Atlas still fails, the backend falls back to in-memory user storage — all other features continue to work normally.

### Frontend CORS errors
The Vite dev server is pre-configured to proxy all `/api` requests to `http://localhost:8000` (see `vite.config.js`). No CORS errors should occur when running both servers locally. The backend also has `allow_origins=["*"]` for development.

### Port already in use
If port 8000 is occupied:
```
venv\Scripts\python.exe -m uvicorn main:app --reload --port 8001
```
Then update `vite.config.js` proxy target accordingly.

### `npm run dev` doesn't start
Run `npm install` first to install node_modules.

---

## Architecture Overview

```
BlockChain/
├── backend/
│   ├── main.py          ← FastAPI app, all API routes
│   ├── requirements.txt ← Python dependencies
│   └── venv/            ← Python virtual environment (not committed)
├── src/
│   ├── api.js           ← All frontend API calls (uses Vite proxy)
│   ├── App.jsx          ← Main React application
│   └── components/      ← UI components
├── contracts/           ← Solidity smart contract source files
├── .env                 ← Your credentials (not committed)
├── .env.example         ← Template with placeholder values
├── vite.config.js       ← Vite config + /api proxy to backend
├── start-backend.bat    ← Windows: start backend
├── start-frontend.bat   ← Windows: start frontend
└── start-project.bat    ← Windows: start both at once
```
