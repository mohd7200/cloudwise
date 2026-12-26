# CloudWise — Cloud Cost Optimization & Auto Scaling Advisor

## 1. Project Overview
- **Project name:** CloudWise
- **Name:** Mohd Suhail
- **University roll number:** `2500320100727`
- **Problem chosen:** Problem 2 — CloudWise
- **Summary:** Web app comparing cloud costs, simulating auto scaling, and recommending cloud models.

---

## 2. System Parameters
Core simulation parameters and pricing catalogs are centralized so they can be inspected or adjusted easily:

| Parameter | Value | Where it is set |
| --- | --- | --- |
| Target utilization | `70%` per instance (default; configurable `10–100%`) | `cloudwise/lib/samples.js` (`DEFAULT_DATA.scaling.targetUtilization`) |
| Minimum instances | `1` minimum allowed (`minInstances` validated `1–1000`; default `2` in sample) | `cloudwise/lib/calc.js` (`validateScaling`), `cloudwise/lib/samples.js` |
| Scale-up delay | `1 hour` reactive lag (`capacity(h)` sized from `traffic(h-1)`) | `cloudwise/lib/calc.js` (`simulateScaling`) |
| Pricing catalog | Configurable illustrative provider rates, discounts, workload factors | `cloudwise/lib/pricing.js` (`PRICING`) |
| Health metadata | `roll_no`, `problem: 2`, dynamic Git `commit` SHA | `cloudwise/app/api/health/route.js`, `cloudwise/next.config.js` |

Formula used in `cloudwise/lib/calc.js`:
`instances_needed = clamp(ceil(traffic / (requestsPerInstance * targetUtilization / 100)), minInstances, maxInstances)`

---

## 3. Technical Architecture

![CloudWise Architecture Diagram](cloudwise/docs/architecture.png)

- **PNG Diagram:** [`cloudwise/docs/architecture.png`](cloudwise/docs/architecture.png)
- **PDF Diagram:** [`cloudwise/docs/architecture.pdf`](cloudwise/docs/architecture.pdf)
- **Architecture Notes:** [`cloudwise/docs/architecture.md`](cloudwise/docs/architecture.md)

| Layer | Platform | Service Model | Why Selected |
| --- | --- | --- | --- |
| **Frontend (UI)** | Vercel Hobby (Global Edge Network) | **PaaS** | Zero-config Next.js 14 deployment, automatic HTTPS, fast CDN delivery |
| **Backend (API)** | Vercel Serverless Functions (`app/api/`) | **PaaS / FaaS** | Stateless HTTP handlers, scales to zero, no server administration |
| **Database** | PostgreSQL (`pg` + JSONB schema, compatible with Neon / Supabase Free) | **PaaS / DBaaS** | Managed relational + JSONB storage over SSL for saved scenarios |
| **Object Storage** | Not needed | — | No binary uploads; CSV/JSON exports are generated client-side (`lib/export.js`) |
| **Source Control & CI** | GitHub (public repo) + GitHub Actions | **SaaS** | Version control, PR history, automated Jest unit tests on every push |

---

## 4. Proof of Zero Cost
Every platform used is strictly on a **free plan**:
- **Vercel Hobby:** Free personal tier (static edge + serverless functions; pauses on limit, never billed).
- **PostgreSQL (Neon Free / Supabase Free):** Free hosted tier for `scenarios` persistence (configure `DATABASE_URL` and `DATABASE_SSL=true` in Vercel Environment Variables).
- **GitHub Free + GitHub Actions:** Free public repository and CI minutes for running `npm test`.
- **Confirmation:** No credit or debit card was entered, and no paid or pay-as-you-go plan was started.

---

## 5. Scaling to 800 Users
- **What happens if 800 students open the app at once:**
  - Frontend pages and calculation logic (`lib/pricing.js`, `lib/calc.js`, `lib/export.js`) are served from Vercel's CDN and execute in the user's browser — they absorb 800 concurrent users with minimal server load.
  - `GET /health` and `GET /api/health` are stateless and do not touch PostgreSQL, so they respond quickly from serverless functions.
- **What fails first:**
  - Concurrent **scenario reads/writes** (`/api/scenarios`) hitting a free-tier PostgreSQL database (`DATABASE_URL` connection limits, cold-start latency on Neon scale-to-zero, or pool exhaustion across serverless instances).
- **How elasticity handles it:**
  - Vercel automatically spins up parallel stateless serverless function instances on demand and scales back to zero when idle.
  - For the database layer, using a pooled connection string (e.g., Neon PgBouncer / Supabase Supavisor), caching hot reads, and reusing the `pg` pool on `globalThis` (`lib/db.js`) prevents connection exhaustion.

---

## 6. Setup and API

### Run Locally
```bash
cd cloudwise
npm install
cp .env.example .env      # fill in your PostgreSQL DATABASE_URL
npm run db:init           # optional — API auto-creates table and index on first use
npm run dev               # http://localhost:3000
npm test                  # runs Jest unit tests
```

### Environment Variable Names (from `cloudwise/.env.example`)
- `DATABASE_URL` — PostgreSQL connection string
- `DATABASE_SSL` — `true` for hosted SSL databases (Neon, Supabase, etc.), `false` locally
- `ROLL_NO` *(optional override)* — defaults to `2500320100727`

### API Endpoints
Full reference: [`cloudwise/docs/api.md`](cloudwise/docs/api.md)

| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/health` *(rewrites to `/api/health`)* | Returns `{ roll_no, problem, commit, status, service, databaseConfigured, timestamp }` |
| `GET` | `/api/health` | Same health check response directly |
| `GET` | `/api/scenarios` | Lists the 100 most recently updated saved scenarios |
| `POST` | `/api/scenarios` | Validates and saves a new scenario in PostgreSQL (`201 Created`) |
| `GET` | `/api/scenarios/:id` | Fetches one saved scenario by UUID |
| `PUT` | `/api/scenarios/:id` | Updates a saved scenario by UUID |
| `DELETE` | `/api/scenarios/:id` | Deletes a saved scenario by UUID |

---

## 7. Important Links
- **Live Demo (Frontend):** https://cloudwise-cloudwise-green.vercel.app/
- **Health Endpoint (`/health`):** https://cloudwise-cloudwise-green.vercel.app/health
- **Health Endpoint (`/api/health`):** https://cloudwise-cloudwise-green.vercel.app/api/health
- **Public GitHub Repository:** https://github.com/mohd7200/cloudwise
- **Architecture Diagram (PNG):** https://github.com/mohd7200/cloudwise/blob/main/cloudwise/docs/architecture.png
- **Architecture Diagram (PDF):** https://github.com/mohd7200/cloudwise/blob/main/cloudwise/docs/architecture.pdf
- **Demo Video (2–3 min):** *(Add your Unlisted YouTube or Google Drive link here before submission)*

---

## 8. Declaration
I confirm that this project is my own individual work (**Mohd Suhail**, Roll No: `2500320100727`), built using free plans only, and that I can explain every part of it.

**AI tools used:** AI coding assistant (used for code scaffolding, debugging, writing unit tests, documentation, and architecture diagram generation).
