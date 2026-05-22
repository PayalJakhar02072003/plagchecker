#!/usr/bin/env bash
set -e

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

echo "==> PlagCheck first-time setup"

# Env files
if [ ! -f backend/.env ]; then
  cp backend/.env.example backend/.env
  echo "Created backend/.env — update DATABASE_URL if needed"
fi

if [ ! -f nlp-service/.env ]; then
  cp nlp-service/.env.example nlp-service/.env
  echo "Created nlp-service/.env"
fi

if [ ! -f frontend/.env.local ]; then
  cp frontend/.env.local.example frontend/.env.local
  echo "Created frontend/.env.local"
fi

echo "==> Installing dependencies..."
npm run install:all

echo "==> Generating Prisma client..."
(cd backend && npx prisma generate)

echo "==> Applying database migrations..."
if (cd backend && npx prisma migrate deploy); then
  echo "Migrations applied."
else
  echo "Migration skipped or failed — check backend/.env and MySQL, then run:"
  echo "  cd backend && npx prisma migrate deploy"
fi

echo ""
echo "Setup complete. Start everything with:"
echo "  npm start"
echo "  or: ./scripts/start.sh"
