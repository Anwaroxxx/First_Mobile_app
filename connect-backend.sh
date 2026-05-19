#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
FRONTEND_DIR="$SCRIPT_DIR/Frontend"
API_FILE="$FRONTEND_DIR/constants/Api.ts"
BACKEND_PORT="${BACKEND_PORT:-8000}"
BACKEND_HOST="${BACKEND_HOST:-}"

if [[ -z "$BACKEND_HOST" ]]; then
  if command -v ip >/dev/null 2>&1; then
    BACKEND_HOST="$(ip route get 1.1.1.1 2>/dev/null | awk '/src/ {print $7; exit}')"
  fi

  if [[ -z "$BACKEND_HOST" && command -v hostname >/dev/null 2>&1 ]]; then
    BACKEND_HOST="$(hostname -I | awk '{print $1}')"
  fi
fi

if [[ -z "$BACKEND_HOST" ]]; then
  cat <<'EOF' >&2
Could not automatically detect your machine IP.
Run with BACKEND_HOST=192.168.x.x ./connect-backend.sh
EOF
  exit 1
fi

BASE_URL="http://${BACKEND_HOST}:${BACKEND_PORT}/api"

if [[ ! -f "$API_FILE" ]]; then
  echo "Error: Api.ts not found at $API_FILE" >&2
  exit 1
fi

python3 - <<PY
import re
from pathlib import Path
path = Path(r'''$API_FILE''')
text = path.read_text()
new_text, count = re.subn(r"export const BASE_URL = '.*?';", f"export const BASE_URL = '{BASE_URL}';", text)
if count == 0:
    raise SystemExit('Error: BASE_URL export line not found in Api.ts')
path.write_text(new_text)
PY

printf 'Connected frontend to backend at %s\n' "$BASE_URL"
printf 'Now run:\n  cd Backend && php artisan serve --host=0.0.0.0 --port=%s\n  cd ../Frontend && npx expo start\n' "$BACKEND_PORT"
