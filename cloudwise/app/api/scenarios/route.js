import { NextResponse } from 'next/server';
import { pool } from '../../../lib/db';
import { guarded, fail, readBody } from '../../../lib/api';
import { validateScenario } from '../../../lib/calc';
export const dynamic = 'force-dynamic';

export const GET = () => guarded(async () => {
  const { rows } = await pool.query('SELECT id, name, updated_at FROM scenarios ORDER BY updated_at DESC LIMIT 100');
  return NextResponse.json({ items: rows });
});

export const POST = (req) => guarded(async () => {
  const body = await readBody(req);
  const errors = validateScenario(body);
  if (errors.length) return fail('Invalid scenario', 422, errors);
  const { rows } = await pool.query('INSERT INTO scenarios (name, data) VALUES ($1, $2) RETURNING id, name, updated_at', [body.name.trim(), body.data]);
  return NextResponse.json(rows[0], { status: 201 });
});
