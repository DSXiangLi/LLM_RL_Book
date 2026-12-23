#!/usr/bin/env bash
set -euo pipefail

LAB_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$LAB_DIR"

PYTHON="${PYTHON:-python}"
if ! command -v "$PYTHON" >/dev/null 2>&1; then
  PYTHON=python3
fi
export PYTHONUNBUFFERED=1

if ! "$PYTHON" -c "import fastapi, uvicorn" >/dev/null 2>&1; then
  "$PYTHON" -m pip install -r requirements.txt
fi
if ! "$PYTHON" -c "import torch, transformers, datasets, peft" >/dev/null 2>&1; then
  "$PYTHON" -m pip install -r requirements-train.txt
fi

export LAB_CONFIG="${LAB_CONFIG:-configs/cloudstudio-t4.json}"
echo "[cloudstudio] preset: $LAB_CONFIG"
echo "[cloudstudio] lab: $LAB_DIR"
exec "$PYTHON" lab_server.py --host 0.0.0.0 --port "${PORT:-8765}"
