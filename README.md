# PurpleLab

**PurpleLab** is an interactive Purple Team training and cyber attack simulation platform built with **React 19, TypeScript, Vite, Tailwind CSS v4**, and a **Node.js backend API** (`server/`). It brings offensive (Red Team) attack simulations and defensive (Blue Team) Sigma detection, log monitoring, alert triage, and MITRE ATT&CK analysis together in one workbench.

## Architecture & Features

- **Real Backend API (`server/`) + Automatic Browser Sandbox Fallback**:
  - **Node.js Backend (`server/index.mjs`)**: Zero-dependency REST API on port `8000` with `scrypt` salted password hashing, HMAC-SHA256 JWT authentication, persistent JSON database (`server/data/db.json`), and a real Sigma YAML detection engine (`server/sigmaEngine.mjs`).
  - **Hybrid Frontend Client (`src/data/mockApi.ts` + `src/data/api.ts`)**: Automatically connects to `/api/*` when the backend server is running (`Live API` mode), and cleanly falls back to a `localStorage`-persisted browser engine (`Sandbox` mode) with the same Sigma matcher when deployed purely as a static site.
- **Dashboard**: Real-time KPI cards, skeleton loading states, Simulation & Alert timeline, Alert Severity breakdown, MITRE ATT&CK tactic radar, and clickable Recent Detection Alerts with inline triage.
- **Lab Environments**: Manage isolated target containers (**OWASP Juice Shop**, **DVWA**, **OWASP WebGoat**) with start/stop/reset controls, CPU/RAM metrics, and copyable Docker commands.
- **Attack Simulation**: Execute **6 multi-phase attack scenarios** (SQL Injection, Stored XSS, Hydra Brute Force, Directory Traversal, WebGoat IDOR Enumeration, and WebGoat JWT `alg=none` Bypass) with live terminal command echo, progress tracking, and real Sigma rule verification.
- **Log Monitor**: Filterable Apache Combined Format HTTP access logs with debounced search and toggleable IOC annotations.
- **Detection Engine & Alerts Triage**: Toggle Sigma rules On/Off (directly controlling whether attacks trigger alerts), test any Sigma rule against captured logs, and triage alerts (`new` → `investigating` → `resolved` / `false_positive`).
- **Attack Analysis**: Trace each simulation run from attack execution through logs, correlated alerts, and lessons learned.
- **MITRE ATT&CK Mapping**: Full 14-tactic Enterprise matrix highlighting covered techniques and detection guidance.
- **Reports**: Generate assessment summaries, export Markdown (`.md`), or Print / Save PDF.

## Running Locally (Full Stack: Frontend + Backend)

```bash
# 1. Install dependencies
npm install

# 2. Start BOTH the Node.js backend (:8000) and Vite frontend (:5173)
npm run dev:all
```

Or run them in two separate terminals:

```bash
# Terminal 1: Backend API server (http://localhost:8000)
npm run server

# Terminal 2: Vite dev server (http://localhost:5173, proxies /api -> :8000)
npm run dev
```

Open `http://localhost:5173`. On the Sign In screen, click **Demo Login (Quick Access)** or sign in with:
- **Email**: `abhishek@purplelab.local`
- **Password**: `purplelab123`

## Verification Commands

```bash
# Type check
npx tsc -b --noEmit

# Lint
npm run lint

# Production build
npm run build
```

## Deploying Live

- **Frontend (Vercel / Netlify)**: [vercel.json](./vercel.json) and [public/_redirects](./public/_redirects) are configured for SPA routing. On Vercel without a hosted backend, PurpleLab runs automatically in persistent browser `Sandbox` mode.
- **Full-Stack Backend (Render / Railway / Fly / VPS)**: Deploy `npm run server` (set `PORT` and `JWT_SECRET` env vars) and set `VITE_API_URL=https://your-backend-url` in your frontend host environment variables so the live site uses `Live API` mode.
