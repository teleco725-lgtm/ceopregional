import { NextResponse } from 'next/server';
import { getAlertEngine } from '@/lib/alert-engine';
import type { AlertSourceKey } from '@/lib/alert-types';

// POST /api/alerts/simulate
// Fuerza la emisión inmediata de una alerta desde la fuente indicada.
export async function POST(req: Request) {
  let body: any;
  try { body = await req.json(); } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
  }
  const source = body?.source as AlertSourceKey;
  if (!source) {
    return NextResponse.json({ error: 'source requerido' }, { status: 400 });
  }
  const engine = getAlertEngine();
  engine.simulate(source);
  return NextResponse.json({ ok: true, source });
}
