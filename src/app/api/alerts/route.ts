import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getCached, setCached } from '@/lib/cache';
import { safeError, validateAlertInput, auditLog } from '@/lib/security';

// GET /api/alerts
// Filtros: source, category, severity, status, commune, sector, tideLevel, since, q, limit
export async function GET(req: Request) {
  const cacheKey = new URL(req.url).pathname + new URL(req.url).search;
  const cached = getCached("alerts:" + cacheKey);
  if (cached) return NextResponse.json(cached);

  const url = new URL(req.url);
  const params = url.searchParams;

  const where: any = {};
  if (params.get('source')) where.source = params.get('source')!;
  if (params.get('category')) where.category = params.get('category')!;
  if (params.get('severity')) where.severity = params.get('severity')!;
  if (params.get('status')) where.status = params.get('status')!;
  if (params.get('commune')) where.commune = params.get('commune')!;
  if (params.get('sector')) where.sector = { contains: params.get('sector')! };
  if (params.get('tideLevel')) where.tideLevel = params.get('tideLevel')!;
  if (params.get('verification')) where.verificationStatus = params.get('verification')!;
  if (params.get('since')) {
    const d = new Date(params.get('since')!);
    if (!isNaN(d.getTime())) where.createdAt = { gte: d };
  }
  if (params.get('q')) {
    const q = params.get('q')!;
    where.OR = [
      { title: { contains: q } },
      { description: { contains: q } },
      { sector: { contains: q } },
    ];
  }

  const limit = Math.min(parseInt(params.get('limit') ?? '100', 10) || 100, 500);
  const alerts = await db.alert.findMany({
    where,
    orderBy: { createdAt: 'desc' },
    take: limit,
  });

  return NextResponse.json({ alerts, count: alerts.length });
}

// POST /api/alerts - Crear alerta manual (operador)
export async function POST(req: Request) {
  let body: any;
  try {
    body = await req.json();
  // Validación de input (Ley 21.663 - ciberseguridad)
  const validation = validateAlertInput(body);
  if (!validation.valid) {
    return NextResponse.json({ error: "Input inválido", errors: validation.errors }, { status: 400 });
  }
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
  }

  try {
    const created = await db.alert.create({
      data: {
        externalId: body.externalId ?? `MAN-${Date.now().toString(36).toUpperCase()}`,
        source: body.source ?? 'SENAPRED',
        category: body.category ?? 'OTRO',
        severity: body.severity ?? 'AVISO',
        status: body.status ?? 'ACTIVA',
        title: body.title ?? 'Alerta manual',
        description: body.description ?? '',
        region: body.region ?? 'Valparaíso',
        commune: body.commune ?? 'Viña del Mar',
        sector: body.sector ?? null,
        latitude: Number(body.latitude ?? -33.024),
        longitude: Number(body.longitude ?? -71.55),
        tideLevel: body.tideLevel ?? null,
        windSpeedKt: body.windSpeedKt ?? null,
        humidity: body.humidity ?? null,
        temperature: body.temperature ?? null,
        rawPayload: body.rawPayload ? JSON.stringify(body.rawPayload) : null,
      },
    });
    return NextResponse.json({ id: created.id, alert: created }, { status: 201 });
  } catch (e: any) {
    return NextResponse.json(safeError(e), { status: 500 });
  }
}
