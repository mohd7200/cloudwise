import { NextResponse } from 'next/server';
import { pool } from '../../../../lib/db';
import { guarded, fail, readBody, UUID } from '../../../../lib/api';
import { validateScenario } from '../../../../lib/calc';
export const dynamic = 'force-dynamic';
const bad = (id) => (UUID.test(id) ? null : fail('Invalid scenario id', 400));

export const GET = (_req, { params }) => bad(params.id) || guarded(async () => {
  const { rows } = await pool.query('SELECT id, name, data, updated_at FROM scenarios WHERE id = $1', [params.id]);
  return rows[0] ? NextResponse.json(rows[0]) : fail('Scenario not found', 404);
});

export const PUT = (req, { params }) => bad(params.id) || guarded(async () => {
  const body = await readBody(req);
  const errors = validateScenario(body);
  if (errors.length) return fail('Invalid scenario', 422, errors);
  const { rows } = await pool.query('UPDATE scenarios SET name = $2, data = $3, updated_at = now() WHERE id = $1 RETURNING id, name, updated_at', [params.id, body.name.trim(), body.data]);
  return rows[0] ? NextResponse.json(rows[0]) : fail('Scenario not found', 404);
});

export const DELETE = (_req, { params }) => bad(params.id) || guarded(async () => {
  const { rowCount } = await pool.query('DELETE FROM scenarios WHERE id = $1', [params.id]);
  return rowCount ? NextResponse.json({ ok: true }) : fail('Scenario not found', 404);
});
