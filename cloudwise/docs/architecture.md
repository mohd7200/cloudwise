# CloudWise Architecture

CloudWise is a Next.js 14 (App Router) JavaScript application structured around a pure, side-effect-free calculation engine and an optional PostgreSQL persistence layer.

## Layers

1. **Pricing catalog (`lib/pricing.js`)**
   - Defines illustrative USD list rates for AWS, Azure, Google Cloud, DigitalOcean, and Linode (Akamai).
   - Stores commitment discounts (`ondemand`, `reserved`, `spot`) and workload overhead multipliers (`web`, `database`, `analytics`, `ml`).
2. **Calculation engine (`lib/calc.js`)**
   - Zero I/O, fully unit-tested with Jest.
   - `validateWorkload` / `compareCosts`: validates integer instance counts, bounds, workload types, and commitment tiers before ranking providers cheapest-first.
   - `validateScaling` / `trafficProfile` / `simulateScaling`: simulates 24 hours of reactive auto scaling with a 1-hour provisioning lag (`capacity(h)` sized from `traffic(h-1)`), detecting scaling events and SLA breaches.
   - `adviseService` / `adviseDeployment`: normalizes 1-5 ratings to `[-1, +1]`, applies transparent weight tables, and returns ranked options with top contributing reasons.
   - `validateScenario`: shared validator used by both the UI and API routes.
3. **Export helpers (`lib/export.js`)**
   - Pure RFC-4180 CSV escaping and JSON serialization for cost comparisons, 24-hour scaling tables, and scenario payloads.
4. **Database layer (`lib/db.js`, `db/schema.sql`, `scripts/init-db.js`)**
   - PostgreSQL connection pooling via `pg` cached on `globalThis` for Next.js hot reloads.
   - `ensureSchema()` creates both the `scenarios` table and the `scenarios_updated_idx` index on first use.
   - If `DATABASE_URL` is unset, calculators and advisors remain fully usable; only scenario persistence fails with a clear 500 response.
5. **REST API (`app/api/`)**
   - `/api/health`: lightweight status endpoint reporting `databaseConfigured`.
   - `/api/scenarios` and `/api/scenarios/[id]`: CRUD handlers wrapped in `guarded()` error handling with UUID and schema validation.
6. **UI (`app/`, `components/`)**
   - Interactive dashboard, calculator forms, Recharts visualizations, and scenario sharing via `/?s=<id>`.

## Verification

- GitHub Actions (`.github/workflows/ci.yml`) runs `npm test` in `cloudwise/` on pushes and pull requests to `main`.
- Manual checks live in [validation-checklist.md](validation-checklist.md).
