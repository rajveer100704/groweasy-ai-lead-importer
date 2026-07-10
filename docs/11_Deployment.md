# Deployment Guide

## GrowEasy AI Lead Importer

---

## 1. Overview

| Service | Platform | Auto-deploy |
|---|---|---|
| Frontend | Vercel | On push to `main` |
| Backend | Render | On push to `main` |

---

## 2. Backend Deployment (Render)

### Steps

1. Go to [render.com](https://render.com) → New → Web Service
2. Connect your GitHub repository
3. Configure:

| Setting | Value |
|---|---|
| Name | `groweasy-ai-lead-importer` |
| Root Directory | `backend` |
| Environment | `Node` |
| Build Command | `npm install && npm run build` |
| Start Command | `npm start` |
| Instance Type | Free |

4. Add Environment Variables:

| Key | Value |
|---|---|
| `GEMINI_API_KEY` | Your Gemini API key |
| `BATCH_SIZE` | `20` |
| `MAX_FILE_SIZE_MB` | `10` |
| `MAX_ROWS` | `1000` |
| `CORS_ORIGIN` | `https://groweasy-importer.vercel.app` |
| `NODE_ENV` | `production` |

5. Deploy.
6. Note your backend URL: `https://groweasy-ai-lead-importer.onrender.com`

---

## 3. Frontend Deployment (Vercel)

### Steps

1. Go to [vercel.com](https://vercel.com) → New Project
2. Import your GitHub repository
3. Configure:

| Setting | Value |
|---|---|
| Framework Preset | Next.js |
| Root Directory | `frontend` |
| Build Command | `npm run build` |
| Output Directory | `.next` |

4. Add Environment Variables:

| Key | Value |
|---|---|
| `NEXT_PUBLIC_API_URL` | `https://groweasy-ai-lead-importer.onrender.com` |

5. Deploy.
6. Note your frontend URL: `https://groweasy-importer.vercel.app`

---

## 4. Update CORS After Deployment

After Vercel gives you the URL, update Render's `CORS_ORIGIN` variable to match. Redeploy if needed.

---

## 5. Local Development

### Prerequisites

- Node.js 20 LTS
- npm 10+
- A Google AI Studio Gemini API key ([get one here](https://aistudio.google.com))

### Quick Start

```bash
# Clone
git clone https://github.com/<your-username>/groweasy-ai-importer.git
cd groweasy-ai-importer

# Backend
cd backend
cp .env.example .env
# Edit .env — add your GEMINI_API_KEY
npm install
npm run dev

# Frontend (new terminal)
cd frontend
cp .env.local.example .env.local
# Edit .env.local — NEXT_PUBLIC_API_URL=http://localhost:3001
npm install
npm run dev
```

Frontend: http://localhost:3000  
Backend: http://localhost:3001

---

## 6. Docker (Local Parity)

```bash
# Build and run both services
docker compose up --build

# Stop
docker compose down
```

Docker is for local development parity. Production deploys directly to Vercel/Render.

---

## 7. Environment Files

### backend/.env.example
```env
PORT=3001
GEMINI_API_KEY=your_gemini_api_key_here
BATCH_SIZE=20
MAX_FILE_SIZE_MB=10
MAX_ROWS=1000
NODE_ENV=development
CORS_ORIGIN=http://localhost:3000
```

### frontend/.env.local.example
```env
NEXT_PUBLIC_API_URL=http://localhost:3001
```

**Never commit `.env` or `.env.local` to the repository.**  
Both are listed in `.gitignore`.
