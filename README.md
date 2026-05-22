# Academic Plagiarism Checker

Full JavaScript stack: **React (Next.js)** frontend, **Node.js (Express)** API, and **Node.js** NLP service.

## Services

| Service | Port | Stack |
|---|---|---|
| Frontend | 3000 | Next.js + React |
| Backend | 5000 | Node.js + Express + Prisma |
| NLP Service | 8000 | Node.js + Express |
| MySQL | 3306 | Database |

## Quick Start

**First time only** (from project root `plag/`):
```bash
npm run setup
```

**Start everything** (NLP + backend + frontend):
```bash
npm start
```

These also work from `backend/`, `frontend/`, or `nlp-service/`:
```bash
npm run setup      # first time
npm run start:all  # start all services
```

Open **http://localhost:3000**

## Deploy to production

See **[DEPLOY.md](./DEPLOY.md)** for Vercel (frontend) + Render (backend & NLP) + cloud MySQL.

---

## Local Setup (manual, without scripts)

### 1. NLP Service
```bash
cd nlp-service
npm install
cp .env.example .env
npm run dev
```

### 2. Backend
```bash
cd backend
npm install
cp .env.example .env
# Edit .env — set DATABASE_URL to your MySQL connection, e.g.:
# mysql://root:your_password@localhost:3306/plagiarism_db
npx prisma migrate dev --name init
npm run dev
```

### 3. Frontend
```bash
cd frontend
npm install
cp .env.local.example .env.local
npm run dev
```

## Docker Setup
```bash
cp backend/.env.example backend/.env
cp nlp-service/.env.example nlp-service/.env
cp frontend/.env.local.example frontend/.env.local
# In backend/.env use host "mysql" for Docker:
# DATABASE_URL=mysql://plaguser:password@mysql:3306/plagiarism_db
docker-compose up --build
```
