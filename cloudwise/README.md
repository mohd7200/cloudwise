# CloudWise - Cloud Cost Optimization & Auto Scaling Advisor

Next.js 14 (App Router) + React + Tailwind CSS + Recharts + PostgreSQL, all JavaScript.

## Features
- **Cost Calculator** - AWS, Azure, Google Cloud, DigitalOcean and Linode compared on vCPU, RAM, storage, bandwidth, workload type and pricing model (on-demand / reserved / spot). Hourly, monthly, yearly totals, cheapest option and savings.
- **Auto Scaling Simulator** - 24-hour traffic patterns, min/max instances, target utilization, scaling events, SLA breaches and cost vs a fixed-size fleet.
- **Service Model Advisor** (IaaS / PaaS / SaaS) and **Deployment Advisor** (Public / Private / Hybrid / Community) using weighted, explainable rules.
- **Dashboard** with KPI cards, charts and a recommendation summary.
- **Scenarios** - save, update, delete, reload from PostgreSQL, share via `/?s=<id>`; three sample scenarios included.
- **Export utilities** (`lib/export.js`) - pure CSV and JSON serializers for cost comparisons, scaling simulations and scenarios.
- **Health endpoint** (`GET /api/health`) for uptime and configuration checks.
- Dark/light mode, responsive sidebar, validation and error handling everywhere.

## Setup
```bash
cd cloudwise
npm install
cp .env.example .env        # set DATABASE_URL
createdb cloudwise          # or use any hosted PostgreSQL (Neon, Supabase...)
npm run db:init             # optional - the API also creates the table and index on first use
npm run dev                 # http://localhost:3000
npm test                    # unit tests for calculations, pricing, samples and export helpers
```
Quick database with Docker: `docker run -d -p 5432:5432 -e POSTGRES_PASSWORD=postgres -e POSTGRES_DB=cloudwise postgres:16`
Without a database the calculators still work; only saving/loading scenarios shows an error.

## How the calculations work
- **Pricing** lives in `lib/pricing.js` (illustrative list prices - edit them). Compute = (vCPU x vCPU price + RAM x RAM price) x workload factor x (1 - commitment discount) x instances x hours. Storage = GB x price x factor. Bandwidth = (GB - free allowance) x egress rate. All figures are **estimates**, not quotes.
- **Auto scaling**: needed instances = ceil(traffic / (capacity per instance x target utilization)), clamped to min/max. Capacity for each hour is sized from the previous hour's traffic (provisioning lag), so sudden spikes can breach the SLA. SLA = share of requests served.
- **Advisors**: each 1-5 rating is normalised to -1..+1 and multiplied by per-option weights (`SERVICE_WEIGHTS`, `DEPLOY_WEIGHTS` in `lib/calc.js`). The top contributing factors are shown as the reasoning.

## Documentation & CI
- [REST API reference](docs/api.md)
- [Architecture overview](docs/architecture.md)
- [Validation checklist](docs/validation-checklist.md)
- GitHub Actions runs `npm test` on pushes and pull requests to `main` (`.github/workflows/ci.yml`).

## Structure
`lib/` pure engine, pricing, export helpers, samples, db | `app/api/health` readiness check | `app/api/scenarios` REST API (GET/POST, GET/PUT/DELETE by id) | `components/` UI and charts | `tests/` Jest | `db/schema.sql` | `docs/` API, architecture and validation docs
