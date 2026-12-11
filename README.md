# S.H.I.E.L.D. AI — Task Delegating Orchestrator Agent

Full-stack web application for planning, decomposing, delegating, and monitoring software, hardware, and hybrid projects.

- **Frontend:** React 18 + Vite (`frontend/`, dev server on port `5173`)
- **Backend:** FastAPI + Uvicorn (`backend/`, default port `8010`)
- **Database:** MongoDB (local or Atlas via `MONGO_URI`) with automatic verified **SQLite** fallback (`backend/shield_agent.db`)

---

## Single Command to Start the Full App

From the project root (or inside `frontend/`), run:

```bash
npm run dev
```

What `npm run dev` does automatically:
1. Checks port `8010` — if the S.H.I.E.L.D. backend is already running, it reuses it cleanly without crashing; if another program occupies `8010`, it picks the next free port automatically.
2. Starts the FastAPI backend (`backend/main.py`) using `.venv` Python and verifies database reachability (**MongoDB** `ping` or **SQLite** `SELECT 1`) via `/api/health` before opening the frontend.
3. Starts the Vite frontend on `http://localhost:5173` and proxies all API routes (`/api`, `/projects`, `/tasks`, `/issues`, `/evaluation`, `/me`, `/auth`) directly to the live backend port — no CORS errors and no hardcoded `localhost` URLs in frontend code.

Then open **`http://localhost:5173`** in your browser. Press `Ctrl + C` once to stop both servers cleanly.

---

## Other Useful Commands

| Command | Purpose |
|---|---|
| `npm run dev` | Starts backend + verifies DB + starts Vite frontend together |
| `npm run build` | Builds the production React bundle into `frontend/dist` |
| `npm start` | Runs the production FastAPI server serving both the built UI and API on `http://localhost:8010` |
| `npm run dev:backend` | Starts only the FastAPI backend (with port-conflict protection) |
| `npm run dev:frontend` | Starts only the Vite frontend |
| `npm run check:startup` | Starts the backend, verifies `/api/health` & DB reachability, and exits cleanly |

### Optional Windows `.bat` Shortcuts
You no longer need to run `.bat` files separately when using `npm run dev`. They remain available as optional Windows double-click shortcuts:
- `start_dev.bat` — optional wrapper that runs `npm run dev`
- `start_app.bat` — optional production launcher serving the built UI + API on `http://localhost:8010`

---

## Prerequisites & First-Time Setup

1. **Node.js** `>= 18` (verified with `v24.11.1`) and **npm** (`node -v`, `npm -v`)
2. **Python** `>= 3.10` (verified with `3.14.6` in `.venv`)
3. **Install dependencies** (only needed on a fresh clone):
   ```powershell
   # Backend virtual environment & Python packages
   python -m venv .venv
   .\.venv\Scripts\pip.exe install -r backend\requirements.txt

   # Frontend packages
   npm --prefix frontend install
   ```
4. **Environment variables** (`backend/.env`, optional for local dev):
   - `MONGO_URI` / `MONGO_DB_NAME` / `SHIELD_USE_MONGO=true` — connect to local MongoDB or MongoDB Atlas. If MongoDB isn't running locally, the backend automatically initializes and verifies SQLite at `backend/shield_agent.db` (importing any existing legacy JSON data once).
   - `GEMINI_API_KEY` / `SHIELD_USE_GEMINI=true` — optional Gemini LLM mode.
   - `PORT` / `BACKEND_PORT` — override default backend port (`8010`).

---

## Cloud Deployment (Always-On)

To keep the web app + backend running permanently online without your PC, this repo includes a multi-stage `Dockerfile`, `render.yaml`, and `railway.json` that build `frontend/dist` and launch `backend/main.py` on a single HTTPS URL.
