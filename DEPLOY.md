# Deploying PlagCheck

Vercel hosts **only the Next.js frontend**. The backend, NLP service, and MySQL must run elsewhere (Render + a MySQL host is the simplest free-tier setup).

```
┌─────────────┐     ┌─────────────┐     ┌─────────────┐     ┌─────────────┐
│   Vercel    │────▶│   Render    │────▶│   Render    │     │   MySQL     │
│  Frontend   │     │   Backend   │────▶│ NLP Service │     │  (cloud)    │
│  :443       │     │   :443      │     │   :443      │     │   :3306     │
└─────────────┘     └─────────────┘     └─────────────┘     └─────────────┘
```

---

## Step 1 — MySQL (database)

Use any hosted MySQL (Railway, PlanetScale, Aiven, Amazon RDS, etc.).

1. Create a database named `plagiarism_db`
2. Note the connection URL, e.g.:
   ```
   mysql://USER:PASSWORD@HOST:3306/plagiarism_db
   ```
3. Run the SQL from `database/plagcheck_setup.sql` in your provider’s console (skip user creation if the host manages users)

---

## Step 2 — Backend + NLP on Render (one click)

1. Create a **free MySQL database** (Railway, Aiven, etc.) and copy the connection URL
2. Go to [render.com/blueprints](https://dashboard.render.com/blueprints)
3. **New Blueprint Instance** → connect repo `PayalJakhar02072003/plag`
4. When prompted, set:
   - `DATABASE_URL` → your cloud MySQL URL
   - `FRONTEND_URL` → leave blank for now (add Vercel URL after Step 4)
5. Deploy both services (`plagcheck-api` + `plagcheck-nlp`)
6. Copy the backend URL, e.g. `https://plagcheck-api.onrender.com`

### Manual setup (alternative)

1. Push this repo to **GitHub**
2. Go to [render.com](https://render.com) → **New → Web Service**
3. Connect the repo
4. Settings:

   | Field | Value |
   |---|---|
   | **Root Directory** | `backend` |
   | **Runtime** | Node |
   | **Build Command** | `npm install && npx prisma generate && npx prisma migrate deploy` |
   | **Start Command** | `npm start` |

5. **Environment variables:**

   | Key | Value |
   |---|---|
   | `DATABASE_URL` | Your MySQL URL |
   | `JWT_SECRET` | Long random string (32+ chars) |
   | `NLP_SERVICE_URL` | NLP service URL (Step 3) — add after NLP is live |
   | `FRONTEND_URL` | Your Vercel URL (Step 4) — e.g. `https://your-app.vercel.app` |
   | `UPLOAD_DIR` | `./uploads` |

6. Deploy and copy the URL, e.g. `https://plagcheck-api.onrender.com`

---

## Step 3 — NLP service on Render

The NLP service loads an ML model (~100MB+) and needs **at least 1–2 GB RAM**.

1. **New → Web Service** (same repo)
2. Settings:

   | Field | Value |
   |---|---|
   | **Root Directory** | `nlp-service` |
   | **Runtime** | Node |
   | **Build Command** | `npm install` |
   | **Start Command** | `npm start` |

3. Pick a plan with enough memory (free tier may be slow on first request while the model downloads).
4. Copy the URL, e.g. `https://plagcheck-nlp.onrender.com`
5. Go back to the **backend** service on Render and set:
   ```
   NLP_SERVICE_URL=https://plagcheck-nlp.onrender.com
   ```
   Redeploy the backend.

---

## Step 4 — Frontend on Vercel

### Option A — Vercel Dashboard (recommended)

1. Go to [vercel.com](https://vercel.com) → **Add New → Project**
2. Import your GitHub repo
3. Settings:

   | Field | Value |
   |---|---|
   | **Framework Preset** | Next.js |
   | **Root Directory** | `frontend` |

4. **Environment variables:**

   | Key | Value |
   |---|---|
   | `NEXT_PUBLIC_API_URL` | Backend URL from Step 2, e.g. `https://plagcheck-api.onrender.com` |

5. Click **Deploy**

### Option B — Vercel CLI

```bash
npm i -g vercel
cd frontend
vercel
```

When prompted, set **Root Directory** to `frontend` if deploying from the repo root.

Add the env var in the Vercel dashboard or CLI:

```bash
vercel env add NEXT_PUBLIC_API_URL production
# paste: https://plagcheck-api.onrender.com
```

---

## Step 5 — Final checks

1. **Backend health:** open `https://YOUR-BACKEND.onrender.com/health` → `{ "status": "ok" }`
2. **NLP health:** open `https://YOUR-NLP.onrender.com/health` → `{ "status": "ok" }`
3. **Frontend:** open your Vercel URL → register → run a check

4. On Render, set backend `FRONTEND_URL` to your exact Vercel URL (no trailing slash):
   ```
   FRONTEND_URL=https://your-app.vercel.app
   ```

---

## Environment summary

| Service | Variable | Example |
|---|---|---|
| **Vercel (frontend)** | `NEXT_PUBLIC_API_URL` | `https://plagcheck-api.onrender.com` |
| **Render (backend)** | `DATABASE_URL` | `mysql://user:pass@host:3306/plagiarism_db` |
| **Render (backend)** | `JWT_SECRET` | random secret |
| **Render (backend)** | `NLP_SERVICE_URL` | `https://plagcheck-nlp.onrender.com` |
| **Render (backend)** | `FRONTEND_URL` | `https://your-app.vercel.app` |

---

## Notes

- **Render free tier** services sleep after inactivity; the first request may take 30–60 seconds.
- **NLP first request** can be slow while the model downloads.
- **File uploads** on Render use ephemeral disk; files are deleted after analysis (by design in this app).
- You **cannot** run the backend or NLP service on Vercel — they need a long-running Node server and more memory than Vercel allows.
