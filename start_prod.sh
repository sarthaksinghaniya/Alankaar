#!/usr/bin/env bash
set -euo pipefail

echo "Building ALANKAAR frontend production bundle..."
cd frontend
npm ci
npm run build
cd ..

echo "Starting ALANKAAR unified production server on port ${PORT:-8000}..."
cd backend
export ALANKAAR_ENV="${ALANKAAR_ENV:-production}"
exec gunicorn app.main:app -k uvicorn.workers.UvicornWorker --bind "0.0.0.0:${PORT:-8000}" --workers "${WEB_CONCURRENCY:-2}"
