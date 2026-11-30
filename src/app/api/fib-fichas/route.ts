import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { safeError, validateFibInput, auditLog } from '@/lib/security';

// GET /api/fib-fichas?status=...&alertId=...
export async function GET(req: Request) {
  const url = new URL(req.url);
  const params = url.searchParams;
  const where: any = {};
  if (params.get('status')) where.status = params.get('status')!;
  if (params.get('alertId')) where.alertId = params.get('alertId')!;
  if (params.get('commune')) where.commune = params.get('commune')!;

  const fichas = await db.fibFicha.findMany({
    where,
    orderBy: { createdAt: 'desc' },
    take: 200,
    include: { alert: { select: { id: true, title: true, source: true, category: true } } },
  });
  return NextResponse.json({ fichas, count: fichas.length });
}

// POST /api/fib-fichas - Crear ficha de registro de operativo
export async function POST(req: Request) {
  let body: any;
  try { body = await req.json(); } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
  }

  // Generar número correlativo: FIB-2024-00001
  const year = new Date().getFullYear();
  const last = await db.fibFicha.findFirst({
    where: { fichaNumber: { startsWith: `FIB-${year}-` } },
    orderBy: { fichaNumber: 'desc' },
  });
  let n = 1;
  if (last) {
    const m = last.fichaNumber.match(/FIB-\d{4}-(\d+)/);
    if (m) n = parseInt(m[1], 10) + 1;
  }
  const fichaNumber = `FIB-${year}-${String(n).padStart(5, '0')}`;

  try {
    const created = await db.fibFicha.create({
      data: {
        fichaNumber,
        alertId: body.alertId ?? null,
        level: body.level ?? 'CARDINAL',
        commune: body.commune ?? 'Viña del Mar',
        address: body.address ?? null,
        zone: body.zone ?? null,
        affectedPeople: Number(body.affectedPeople ?? 0),
        evacuated: Number(body.evacuated ?? 0),
        injured: Number(body.injured ?? 0),
        deceased: Number(body.deceased ?? 0),
        homesAffected: Number(body.homesAffected ?? 0),
        servicesAffected: Number(body.servicesAffected ?? 0),
        involvedBodies: JSON.stringify(body.involvedBodies ?? []),
        resourcesDeployed: JSON.stringify(body.resourcesDeployed ?? []),
        status: body.status ?? 'ABIERTA',
        assignedTo: body.assignedTo ?? null,
        notes: body.notes ?? null,
      },
    });
    return NextResponse.json({ id: created.id, ficha: created }, { status: 201 });
  } catch (e: any) {
    return NextResponse.json(safeError(e), { status: 500 });
  }
}
