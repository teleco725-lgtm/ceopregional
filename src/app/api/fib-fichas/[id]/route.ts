import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { safeError, auditLog } from '@/lib/security';

// GET /api/fib-fichas/[id]
export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const ficha = await db.fibFicha.findUnique({ where: { id }, include: { alert: true } });
  if (!ficha) return NextResponse.json({ error: 'not_found' }, { status: 404 });
  return NextResponse.json({ ficha });
}

// PATCH /api/fib-fichas/[id]
export async function PATCH(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  let body: any;
  try { body = await req.json(); } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
  }
  const data: any = {};
  for (const k of [
    'level', 'status', 'address', 'zone', 'affectedPeople', 'evacuated',
    'injured', 'deceased', 'homesAffected', 'servicesAffected', 'assignedTo', 'notes',
  ]) {
    if (body[k] !== undefined) {
      data[k] = ['affectedPeople','evacuated','injured','deceased','homesAffected','servicesAffected'].includes(k)
        ? Number(body[k]) : body[k];
    }
  }
  if (body.involvedBodies !== undefined) data.involvedBodies = JSON.stringify(body.involvedBodies);
  if (body.resourcesDeployed !== undefined) data.resourcesDeployed = JSON.stringify(body.resourcesDeployed);

  try {
    const updated = await db.fibFicha.update({ where: { id }, data });
    return NextResponse.json({ ficha: updated });
  } catch (e: any) {
    return NextResponse.json(safeError(e), { status: 500 });
  }
}

// DELETE /api/fib-fichas/[id]
export async function DELETE(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  try {
    await db.fibFicha.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: 'not_found' }, { status: 404 });
  }
}
