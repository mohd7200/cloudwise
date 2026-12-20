import { NextResponse } from 'next/server';
import { ensureSchema } from './db';
export const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const fail = (msg, status = 400, details) => NextResponse.json({ error: msg, details }, { status });
export async function guarded(fn) {
  try { await ensureSchema(); return await fn(); }
  catch (e) { console.error(e); return fail(e.message?.includes('DATABASE_URL') ? e.message : 'Database error. Check that PostgreSQL is running and DATABASE_URL is correct.', 500); }
}
export async function readBody(req) { try { return await req.json(); } catch { return null; } }
