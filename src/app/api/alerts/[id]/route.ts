import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { safeError, auditLog } from '@/lib/security';

// GET /api/alerts/[id]
export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const alert = await db.alert.findUnique({ where: { id }, include: { fibFichas: true, logs: true } });
  if (!alert) return NextResponse.json({ error: 'not_found' }, { status: 404 });
  return NextResponse.json({ alert });
}

// PATCH /api/alerts/[id]
export async function PATCH(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  let body: any;
  try { body = await req.json(); } catch { return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 }); }

  const data: any = {};
  for (const k of ['status', 'severity', 'description', 'sector', 'tideLevel', 'verificationStatus', 'verificationNote', 'verifiedBy']) {
    if (body[k] !== undefined) data[k] = body[k];
  }
  if (body.verificationStatus !== undefined) {
    data.verifiedAt = new Date();
  }

  try {
    const updated = await db.alert.update({ where: { id }, data });
    return NextResponse.json({ alert: updated });
  } catch (e: any) {
    return NextResponse.json(safeError(e), { status: 500 });
  }
}

// DELETE /api/alerts/[id]
export async function DELETE(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  try {
    await db.alert.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: 'not_found' }, { status: 404 });
  }
}
