import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import type { AlertCategory, AlertSeverity } from '@/lib/alert-types';

// POST /api/alerts/ingest
// Endpoint interno para que el mini-service alerts-service persista alertas
// emitidas por cada fuente. Deduplica por (externalId, source).
export async function POST(req: Request) {
  let body: any;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
  }

  const externalId: string | undefined = body?.externalId;
  const source: string = body?.source;
  if (!externalId || !source) {
    return NextResponse.json({ error: 'externalId y source son obligatorios' }, { status: 400 });
  }

  // Dedup por (externalId, source)
  const existing = await db.alert.findFirst({
    where: { externalId, source },
    select: { id: true },
  });
  if (existing) {
    return NextResponse.json({ id: existing.id, duplicated: true }, { status: 409 });
  }

  try {
    const created = await db.alert.create({
      data: {
        externalId,
        source,
        category: (body.category as AlertCategory) ?? 'OTRO',
        severity: (body.severity as AlertSeverity) ?? 'INFO',
        status: body.status ?? 'ACTIVA',
        title: body.title ?? '(sin título)',
        description: body.description ?? '',
        region: body.region ?? 'Valparaíso',
        commune: body.commune ?? 'Viña del Mar',
        sector: body.sector ?? null,
        latitude: Number(body.latitude ?? 0),
        longitude: Number(body.longitude ?? 0),
        tideLevel: body.tideLevel ?? null,
        windSpeedKt: body.windSpeedKt ?? null,
        humidity: body.humidity ?? null,
        temperature: body.temperature ?? null,
        rawPayload: body.rawPayload ? JSON.stringify(body.rawPayload) : null,
      },
    });
    await db.notificationLog.create({
      data: {
        alertId: created.id,
        channel: 'websocket',
        status: 'sent',
        payload: JSON.stringify({ title: created.title, severity: created.severity }),
      },
    });
    return NextResponse.json({ id: created.id, duplicated: false }, { status: 201 });
  } catch (e: any) {
    return NextResponse.json(safeError(e), { status: 500 });
  }
}
