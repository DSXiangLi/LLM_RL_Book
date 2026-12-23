#!/usr/bin/env bash
set -euo pipefail

LAB_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$LAB_DIR"

PYTHON="${PYTHON:-python}"
if ! command -v "$PYTHON" >/dev/null 2>&1; then
  PYTHON=python3
fi

PORT="${PORT:-8765}"
URL="${URL:-http://127.0.0.1:${PORT}}"
CONFIG="${LAB_CONFIG:-configs/cloudstudio-t4.json}"
mkdir -p runs

health() {
  "$PYTHON" - "$URL" >/dev/null 2>&1 <<'PY'
import sys
import urllib.request
try:
    urllib.request.urlopen(sys.argv[1] + "/api/health", timeout=2).read()
except Exception:
    raise SystemExit(1)
PY
}

if ! health; then
  echo "[cloudstudio] starting lab server (preset: $CONFIG) ..."
  LAB_CONFIG="$CONFIG" PORT="$PORT" nohup bash scripts/cloudstudio_start.sh \
    > runs/cloudstudio-server.log 2>&1 &
  for _ in $(seq 1 600); do
    if health; then
      break
    fi
    sleep 2
  done
  if ! health; then
    echo "[cloudstudio] server did not become healthy. Last log lines:" >&2
    tail -40 runs/cloudstudio-server.log >&2 || true
    exit 1
  fi
fi

exec "$PYTHON" scripts/run_full_flow.py --url "$URL" --config "$CONFIG" "$@"
