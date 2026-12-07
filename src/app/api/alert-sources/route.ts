import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getAlertEngine } from '@/lib/alert-engine';

// GET /api/alert-sources
// Devuelve el estado consolidado de las fuentes: metadata + estado en DB.
// Calcula "fuentes activas" desde la BD (última alerta reciente por fuente),
// no desde la memoria del proceso (que no persiste en serverless).
export async function GET() {
  const rows = await db.alertSource.findMany();

  // Consultar última alerta por fuente (para determinar si está activa)
  const recentThreshold = new Date(Date.now() - 24 * 60 * 60 * 1000); // últimas 24h
  const recentBySource = await db.alert.groupBy({
    by: ['source'],
    _max: { createdAt: true },
    where: { createdAt: { gte: recentThreshold } },
  });
  const recentMap = new Map(recentBySource.map((r) => [r.source, r._max.createdAt]));

  const DEFAULTS = [
    { id: 'SENAPRED', displayName: 'SENAPRED', category: 'official' },
    { id: 'SHOA', displayName: 'SHOA (Mareas y Oceanografía)', category: 'maritime' },
    { id: 'GUARDIAMARINA', displayName: 'Directemar / Autoridad Marítima / Guardiamarina', category: 'maritime' },
    { id: 'CBV2', displayName: 'CBV2 - Cuerpo de Bomberos Viña del Mar', category: 'fire' },
    { id: 'CARABINEROS', displayName: 'Carabineros de Chile', category: 'police' },
    { id: 'RADIOS', displayName: 'Radios comunitarias y radioaficionados', category: 'radio' },
  ];
  const merged = DEFAULTS.map((d) => {
    const r = rows.find((x) => x.id === d.id);
    const lastAlert = recentMap.get(d.id);
    const isActive = !!lastAlert && (Date.now() - new Date(lastAlert).getTime()) < 24 * 60 * 60 * 1000;
    return {
      id: d.id,
      displayName: d.displayName,
      category: d.category,
      enabled: r?.enabled ?? true,
      lastPoll: r?.lastPoll ?? lastAlert ?? null,
      lastStatus: isActive ? 'OK' : (r?.lastStatus ?? 'UNKNOWN'),
      notes: r?.notes ?? null,
      endpoint: r?.endpoint ?? null,
      updatedAt: r?.updatedAt ?? null,
    };
  });
  return NextResponse.json({ sources: merged });
}

// PATCH /api/alert-sources?id=... - actualizar enabled / notes
export async function PATCH(req: Request) {
  const url = new URL(req.url);
  const id = url.searchParams.get('id');
  if (!id) return NextResponse.json({ error: 'id requerido' }, { status: 400 });
  let body: any;
  try { body = await req.json(); } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
  }

  const data: any = { updatedAt: new Date() };
  if (body.enabled !== undefined) data.enabled = body.enabled;
  if (body.notes !== undefined) data.notes = body.notes;
  if (body.endpoint !== undefined) data.endpoint = body.endpoint;
  if (body.lastStatus !== undefined) data.lastStatus = body.lastStatus;
  if (body.lastPoll !== undefined) data.lastPoll = new Date(body.lastPoll);

  try {
    const updated = await db.alertSource.upsert({
      where: { id },
      create: { id, ...data, displayName: id },
      update: data,
    });
    // Reenviar el toggle al motor de alertas (singleton server-side)
    // para que el emisor de la fuente se pause/reanude en vivo.
    if (body.enabled !== undefined) {
      try {
        getAlertEngine().toggleSource(id as any, body.enabled);
      } catch {}
    }
    return NextResponse.json({ source: updated });
  } catch (e: any) {
    return NextResponse.json(safeError(e), { status: 500 });
  }
}
