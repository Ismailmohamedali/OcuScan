#!/bin/bash
cd "$(dirname "$0")"
ROOT="$(pwd)"
echo "=============================="
echo "        OcuScan launcher"
echo "=============================="

PY=""
for c in python3.13 python3.12 python3.11 python3.10 python3; do
  for d in /opt/homebrew/bin /usr/local/bin /Library/Frameworks/Python.framework/Versions/Current/bin ""; do
    p="${d:+$d/}$c"
    if command -v "$p" >/dev/null 2>&1; then
      if "$p" -c 'import sys; sys.exit(0 if sys.version_info >= (3,10) else 1)' 2>/dev/null; then PY="$p"; break 2; fi
    fi
  done
done
if [ -z "$PY" ]; then
  echo ""
  echo "[!] Python 3.10+ is required. Install it from https://www.python.org/downloads/macos/ then run this file again."
  read -p "Press Enter to close..."; exit 1
fi
echo "[ok] Python: $($PY --version)"

NODE=""
for p in node /opt/homebrew/bin/node /usr/local/bin/node; do
  if command -v "$p" >/dev/null 2>&1; then NODE="$p"; break; fi
done
if [ -z "$NODE" ]; then
  echo ""
  echo "[!] Node.js is required. Install the LTS version from https://nodejs.org then run this file again."
  read -p "Press Enter to close..."; exit 1
fi
export PATH="$(dirname "$NODE"):$PATH"
echo "[ok] Node: $(node --version)"

echo ""
echo ">> Setting up backend..."
cd "$ROOT/backend"
[ -d venv ] || "$PY" -m venv venv
source venv/bin/activate
pip install -q --upgrade pip >/dev/null
pip install -q -r requirements.txt || { echo "[!] pip install failed"; read -p "Press Enter..."; exit 1; }
if [ ! -f .env ]; then
  cp .env.example .env
  SECRET=$(python -c "import secrets; print(secrets.token_hex(32))")
  sed -i '' "s/^SECRET_KEY=.*/SECRET_KEY=$SECRET/" .env
fi
lsof -ti tcp:8000 | xargs kill -9 2>/dev/null
uvicorn app.main:app --host 0.0.0.0 --port 8000 > "$ROOT/backend.log" 2>&1 &
API_PID=$!
trap 'kill $API_PID 2>/dev/null' EXIT
sleep 3
if curl -s http://localhost:8000/ >/dev/null; then
  echo "[ok] Backend running: http://localhost:8000/docs"
else
  echo "[!] Backend failed to start. See backend.log"; tail -20 "$ROOT/backend.log"
fi
echo "     Admin login: admin@ocuscan.app / Admin@12345"

echo ""
echo ">> Setting up mobile app (first time takes a few minutes)..."
cd "$ROOT/mobile"
[ -d node_modules ] || npm install --no-fund --no-audit
echo ""
echo "=============================================================="
echo " Phone: open Expo Go and scan the QR code below (same Wi-Fi)"
echo " Browser: the web version opens automatically"
echo " Stop everything: press Ctrl+C or close this window"
echo "=============================================================="
npx expo start --web
