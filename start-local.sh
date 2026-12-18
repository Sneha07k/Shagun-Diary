#!/usr/bin/env sh
# Plan B: run Shagun Diary on this laptop. Usage: ./start-local.sh [--user NAME] [--api-only] [--stop] [--reset]
here="$(cd "$(dirname "$0")" && pwd)"
py="$here/backend/.venv/bin/python"
if [ ! -x "$py" ]; then
  echo "Backend venv missing. Run once:  cd backend && python3.13 -m venv .venv && .venv/bin/pip install -r requirements-dev.txt"
  exit 1
fi
exec "$py" "$here/backend/scripts/start_local.py" "$@"
