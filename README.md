# PurpleLab

**PurpleLab** is an interactive Purple Team training and cyber attack simulation platform built with React 19, TypeScript, Vite, and Tailwind CSS v4. It brings offensive (Red Team) attack simulations and defensive (Blue Team) detection, log monitoring, and MITRE ATT&CK analysis together in one dark-mode security workbench.

## Features

- **Dashboard**: Real-time overview of simulation activity, active lab containers, detection rate, alert severity breakdown, and MITRE ATT&CK tactic coverage.
- **Lab Environments**: Manage isolated vulnerable target containers (OWASP Juice Shop, DVWA, OWASP WebGoat) with start/stop/reset controls, resource metrics, and Docker commands.
- **Attack Simulation**: Execute multi-phase attack scenarios (SQL Injection, Stored XSS, Credential Brute Force, Directory Traversal) with live terminal streaming, defensive countermeasures, and CVE references.
- **Log Monitor**: Filterable Apache Combined Format HTTP access logs with debounced search and toggleable IOC annotations.
- **Detection Engine**: Enable/disable Sigma detection rules, inspect YAML rule definitions, and review known false positives.
- **Attack Analysis**: Trace each simulation run from attack execution through logs, correlated alerts, and lessons learned.
- **MITRE ATT&CK Mapping**: Full 14-tactic Enterprise matrix highlighting covered techniques and detection guidance.
- **Reports**: Generate assessment summaries and export reports as Markdown.

## Tech Stack

- **Frontend**: React 19, TypeScript, React Router DOM 7
- **Styling**: Tailwind CSS v4 (`@tailwindcss/vite`)
- **Charts & Icons**: Recharts 3, Lucide React
- **Build & Lint**: Vite 8, `tsc -b`, `oxlint`

## Local Development

```bash
# 1. Install dependencies
npm install

# 2. Start the local dev server
npm run dev
```

Open the URL printed in your terminal (typically `http://localhost:5173`). On the login screen, click **Demo Login (Quick Access)** or sign in with any credentials.

## Verification Commands

```bash
# Type check
npx tsc -b --noEmit

# Lint
npm run lint

# Production build & local preview
npm run build
npm run preview
```

## Deploying to Production

SPA routing configs are already included for static hosting providers:

- **Vercel**: [`vercel.json`](./vercel.json) handles client-side route rewrites. Deploy via `npx vercel --prod` or by importing the repository in Vercel.
- **Netlify / Cloudflare Pages**: [`public/_redirects`](./public/_redirects) handles fallback routing to `index.html`. Build command: `npm run build`, publish directory: `dist`.

## Connecting a Real Backend

By default, pages import `mockApi` from `src/data/mockApi.ts`. A REST client adapter is provided in `src/data/api.ts` (configured via `VITE_API_URL`, defaulting to `http://localhost:8000`) with matching method signatures.
