# ALANKAAR — Official Fine Arts Forum Website | BBD Educational Group

Official digital archive, member directory, event chronicle, media gallery, and administration platform for **ALANKAAR — The Fine Arts Forum of BBD Educational Group**.

---

## Architecture & Tech Stack

- **Frontend:** React 18 + Vite + Tailwind CSS + React Router + Lucide Icons (`frontend/`)
- **Backend:** Python FastAPI + SQLAlchemy + SQLite + JWT Auth + bcrypt + OpenPyXL (`backend/`)
- **Database:** SQLite (`backend/alankaar.db`), automatically initialized and seeded from `Alankaar.xlsx` and verified visual assets on first startup.
- **Storage:** Organized local upload storage (`backend/uploads/`) behind an extensible storage abstraction (`backend/app/storage.py`).

---

## Source Data & Asset Integrity

- **Member Roster (`Alankaar.xlsx`):**
  - Sheet `Alankaar` is parsed into 5 teams: `Core Team` (14), `Management Team` (79), `Creative Team` (39), `Technical Team` (16), and `Media Team` (27) — **175 total rows preserved** without inventing missing fields or discarding records.
  - Duplicate phone/email pairs present in the source workbook are automatically detected and flagged for administrator review.
  - Designations are left unset unless explicitly present or assigned by an administrator.
- **Visual Assets:**
  - `logo.jpeg` → Official ALANKAAR emblem
  - `alankaar_family.jpg` → Hero visual & Group Photographs album
  - `aagaj-e-utk.jpg` → *Aagaj-e-Utkarsh* event & gallery
  - `pixelpersona.jpg` → *Pixel Persona* event & gallery
  - `rangoli.jpg`, `galle.jpg`, `images (1).jpg` → *Rangoli Competition* event & gallery
  - `gallery.jpg` → *Behind the Scenes* campus session & documentation

---

## Quick Setup (Development)

### 1. Environment Variables
Copy `.env.example` to `backend/.env` and update secrets before production deployment:

```bash
cp .env.example backend/.env
```

Key variables in `backend/.env`:
- `ALANKAAR_SECRET_KEY`: Random JWT signing secret
- `ALANKAAR_ADMIN_EMAIL`: Initial seeded administrator login email
- `ALANKAAR_ADMIN_PASSWORD`: Initial seeded administrator password (change immediately after first login)
- `ALANKAAR_DATABASE_URL`: `sqlite:///./alankaar.db` (or PostgreSQL connection string for production)

### 2. Run the Backend (FastAPI)

```bash
cd backend
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

On startup, the backend automatically:
1. Creates SQLite tables.
2. Seeds the initial admin user from environment variables.
3. Copies supplied brand/event/gallery images to `backend/uploads/`.
4. Imports `Alankaar.xlsx` into the `members` table if empty.
5. Seeds the 4 historical events (*Frame by Frame*, *Pixel Persona*, *Aagaj-e-Utkarsh*, *Rangoli Competition*) and gallery items.

### 3. Run the Frontend (React + Vite)

```bash
cd frontend
npm install
npm run dev
```

Visit **http://localhost:5173**. Vite proxies `/api` and `/uploads` requests to `http://127.0.0.1:8000`.

---

## Production Deployment

The repository is configured for single-origin production serving where **FastAPI** serves both the API (`/api/*`), uploaded media (`/uploads/*`), and the built React SPA (`frontend/dist/`).

### Option A: Docker / Docker Compose (Recommended)
1. Ensure `backend/.env` exists (copied from `.env.example`) with a strong `ALANKAAR_SECRET_KEY` and `ALANKAAR_ADMIN_PASSWORD`.
2. Build and start the container with persistent volumes for the SQLite database and uploaded media:
   ```bash
   docker compose up -d --build
   ```
3. Verify health at `http://localhost:8000/api/health`.

### Option B: Render (One-Click Blueprint via `render.yaml`)
1. Push the repository to GitHub and create a **New Blueprint** in Render pointing to [render.yaml](render.yaml).
2. Set `ALANKAAR_ADMIN_PASSWORD` in Render's environment prompt (`ALANKAAR_SECRET_KEY` auto-generates).
3. Render builds `frontend/dist`, installs `backend/requirements.txt`, mounts `/var/data` for persistent SQLite + uploads, and monitors `/api/health`.

### Option C: Direct Production Server (Windows / Linux)
- **Windows PowerShell:** `./start_prod.ps1`
- **Linux / macOS (Gunicorn + Uvicorn workers):** `./start_prod.sh`
- **PaaS (`Procfile`):** `web: cd backend && gunicorn app.main:app -k uvicorn.workers.UvicornWorker --bind 0.0.0.0:${PORT:-8000} --workers 2`

### Production Checklist
- Set `ALANKAAR_ENV=production` (disables interactive Swagger `/api/docs` and enables startup secret warnings).
- Set a unique random `ALANKAAR_SECRET_KEY` (at least 32–64 characters).
- Change the default administrator password immediately after first login (via **Logs & Inbox → Change Administrator Password**).
- For multi-instance horizontal scaling, set `ALANKAAR_DATABASE_URL` to a managed PostgreSQL instance (`postgresql://...`) instead of SQLite.
- Set `ALANKAAR_CORS_ORIGINS` to your exact production domain(s) (e.g. `https://alankaar.bbdu.ac.in`).

---

## Key Features

- **Public Website:** Home (with dynamic DB stats), About, Core Committee hierarchy, Searchable/Filterable Member Directory (with admin-controlled phone/email privacy protection), 4 Dedicated Team sections, 4 Event pages, Masonry Media Gallery with Lightbox, and Contact Form.
- **Admin Dashboard (`/admin/login`):** JWT-protected portal with Member CRUD, soft-archive & restore, profile photo uploads, global & per-member privacy toggles, Core Committee hierarchy editor, Duplicate detection, Event & Gallery management, Excel Inspect/Import/Export, Activity Logs, and Contact Inbox.
