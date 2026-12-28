#!/usr/bin/env bash
set -euo pipefail
chapter="${1:?usage: refresh-ref-cards.sh <chapter>}"
cd "$(dirname "$0")/.."
npm run content:build
python3 bin/extract-ref-shots.py --chapter "$chapter"
if grep -q 'data-kind="code"' "content/chapters/${chapter}.html"; then
  python3 bin/extract-code-shots.py --chapter "$chapter"
fi
python3 bin/inject-ref-cards.py --chapter "$chapter"
npm run content:build
