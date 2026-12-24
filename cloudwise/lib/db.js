import { Pool } from 'pg';
const g = globalThis;
export const pool = (g.__cloudwisePool ??= new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.DATABASE_SSL === 'true' ? { rejectUnauthorized: false } : undefined,
}));
let ready;
// Creates the table and updated_at index on first use so the app works even before running `npm run db:init`.
export function ensureSchema() {
  if (!process.env.DATABASE_URL) return Promise.reject(new Error('DATABASE_URL is not set. Copy .env.example to .env and configure PostgreSQL.'));
  ready ??= pool.query(`
    CREATE TABLE IF NOT EXISTS scenarios (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      name TEXT NOT NULL CHECK (char_length(name) BETWEEN 1 AND 80),
      data JSONB NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
    );
    CREATE INDEX IF NOT EXISTS scenarios_updated_idx ON scenarios (updated_at DESC);
  `).catch((e) => { ready = undefined; throw e; });
  return ready;
}
