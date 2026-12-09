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
for p in node /opt/homebrew/bin/node /usr/local/bin/node "$ROOT/.node/bin/node"; do
  if command -v "$p" >/dev/null 2>&1; then
    if "$p" -e 'const [a,b]=process.versions.node.split(".").map(Number); process.exit((a===22&&b>=13)||a>=24?0:1)' 2>/dev/null; then NODE="$p"; break; fi
  fi
done
if [ -z "$NODE" ]; then
  echo ">> Node.js not found - downloading a portable copy into the project (one time only)..."
  ARCH=$(uname -m); [ "$ARCH" = "x86_64" ] && ARCH="x64"
  NAME=$(curl -fsSL https://nodejs.org/dist/latest-v24.x/SHASUMS256.txt | grep "darwin-$ARCH.tar.gz" | awk '{print $2}')
  if [ -z "$NAME" ]; then echo "[!] Could not reach nodejs.org. Check your internet."; read -p "Press Enter to close..."; exit 1; fi
  mkdir -p "$ROOT/.node"
  curl -fL --progress-bar "https://nodejs.org/dist/latest-v24.x/$NAME" | tar -xz -C "$ROOT/.node" --strip-components 1
  NODE="$ROOT/.node/bin/node"
  if [ ! -x "$NODE" ]; then echo "[!] Node download failed."; read -p "Press Enter to close..."; exit 1; fi
fi
export PATH="$(dirname "$NODE"):$PATH"
echo "[ok] Node: $(node --version)"

echo ""
echo ">> Setting up backend..."
cd "$ROOT/backend"
[ -d venv ] || "$PY" -m venv venv
source venv/bin/activate
pip install -q --retries 10 --timeout 60 -r requirements.txt || { echo "[!] pip install failed"; read -p "Press Enter..."; exit 1; }
if [ ! -f .env ]; then
  cp .env.example .env
  SECRET=$(python -c "import secrets; print(secrets.token_hex(32))")
  sed -i '' "s/^SECRET_KEY=.*/SECRET_KEY=$SECRET/" .env
fi
lsof -ti tcp:8000 | xargs kill -9 2>/dev/null
uvicorn app.main:app --host 0.0.0.0 --port 8000 > "$ROOT/backend.log" 2>&1 &
API_PID=$!
trap 'kill $API_PID 2>/dev/null' EXIT
for i in $(seq 1 30); do curl -s http://localhost:8000/ >/dev/null && break; sleep 1; done
if curl -s http://localhost:8000/ >/dev/null; then
  echo "[ok] Backend running: http://localhost:8000/docs"
else
  echo "[!] Backend failed to start. See backend.log"; tail -20 "$ROOT/backend.log"
fi
echo "     Admin login: admin@ocuscan.app / Admin@12345"

echo ""
echo ">> Setting up mobile app (first time takes a few minutes)..."
cd "$ROOT/mobile"
if [ ! -x node_modules/.bin/expo ]; then
  npm install --no-fund --no-audit --fetch-retries 5 --fetch-timeout 120000
  if [ ! -x node_modules/.bin/expo ]; then echo "[!] npm install failed (network). Run this file again."; read -p "Press Enter to close..."; exit 1; fi
fi
echo ""
echo "=============================================================="
echo " Phone: open Expo Go and scan the QR code below (same Wi-Fi)"
echo " Browser: the web version opens automatically"
echo " Stop everything: press Ctrl+C or close this window"
echo "=============================================================="
./node_modules/.bin/expo start --web
