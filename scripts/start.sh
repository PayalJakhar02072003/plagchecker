#!/usr/bin/env bash
set -e

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

# Ensure env files exist
for pair in "backend/.env:backend/.env.example" "nlp-service/.env:nlp-service/.env.example" "frontend/.env.local:frontend/.env.local.example"; do
  target="${pair%%:*}"
  example="${pair##*:}"
  if [ ! -f "$target" ] && [ -f "$example" ]; then
    cp "$example" "$target"
    echo "Created $target from example"
  fi
done

# Install root runner deps (concurrently) if missing
if [ ! -d node_modules/concurrently ]; then
  echo "==> Installing start script dependencies..."
  npm install
fi

# Install service deps if any are missing
for dir in nlp-service backend frontend; do
  if [ ! -d "$dir/node_modules" ]; then
    echo "==> Installing $dir dependencies..."
    npm install --prefix "$dir"
  fi
done

echo ""
echo "==> Starting PlagCheck"
echo "    NLP service  -> http://localhost:8000"
echo "    Backend API  -> http://localhost:5000"
echo "    Frontend     -> http://localhost:3000"
echo ""
echo "Press Ctrl+C to stop all services."
echo ""

npm run dev
