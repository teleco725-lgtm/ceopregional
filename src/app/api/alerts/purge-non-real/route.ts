import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { isAlertVigente, getTTL, PROVINCES } from '@/lib/province-mapping';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';
export const maxDuration = 90;

interface PurgeLog {
  id: string;
  source: string;
  commune: string;
  province: string | null;
  title: string;
  createdAt: string;
  motivo: string;
  ttlHoras: number;
  edadHoras: number;
}

// POST /api/alerts/purge-non-real
// Aplica filtrado temporal regional (TTL diferenciado por tipo de fuente):
// - Fuentes operacionales (Bomberos/Carabineros/Guardiamarina/Radios/Muni): TTL 4h
// - Boletines de Estado (SENAPRED/CONAF/SHOA): TTL 12h
// - Debe ser "de hoy" + dentro del TTL → vigente
// - Lo que no cumple → PURGADO (eliminado del mapa)
export async function POST() {
  const ahora = new Date();
  const allAlerts = await db.alert.findMany({
    where: { verificationStatus: { not: 'false' } },
    orderBy: { createdAt: 'desc' },
    take: 500,
    select: { id: true, source: true, commune: true, province: true, title: true, createdAt: true },
  });

  const purgeLog: PurgeLog[] = [];
  const idsToDelete: string[] = [];

  for (const a of allAlerts) {
    const check = isAlertVigente(a.source, a.createdAt, ahora);
    if (!check.vigente) {
      idsToDelete.push(a.id);
      const edadHoras = (ahora.getTime() - new Date(a.createdAt).getTime()) / (60 * 60 * 1000);
      purgeLog.push({
        id: a.id,
        source: a.source,
        commune: a.commune,
        province: a.province,
        title: a.title,
        createdAt: a.createdAt.toISOString(),
        motivo: check.motivo,
        ttlHoras: getTTL(a.source) / (60 * 60 * 1000),
        edadHoras: +edadHoras.toFixed(1),
      });
    }
  }

  // Eliminar las no vigentes
  let deletedCount = 0;
  if (idsToDelete.length > 0) {
    // SQLite no soporte deleteMany con 'in' para grandes listas, hacer en lotes
    for (let i = 0; i < idsToDelete.length; i += 100) {
      const batch = idsToDelete.slice(i, i + 100);
      const r = await db.alert.deleteMany({ where: { id: { in: batch } } });
      deletedCount += r.count;
    }
  }

  // También eliminar las marcadas como false
  const falseDeleted = await db.alert.deleteMany({
    where: { verificationStatus: 'false' },
  });

  const remaining = await db.alert.count();
  const byProvince = await db.alert.groupBy({ by: ['province'], _count: true });
  const bySource = await db.alert.groupBy({ by: ['source'], _count: true });

  return NextResponse.json({
    message: 'Filtrado temporal regional completado',
    fechaFiltro: ahora.toISOString(),
    purged: {
      ttlExpired: deletedCount,
      falseAlerts: falseDeleted.count,
      total: deletedCount + falseDeleted.count,
    },
    remaining,
    byProvince: byProvince.map((p) => ({ province: p.province ?? 'Sin asignar', count: p._count })),
    bySource: bySource.map((s) => ({ source: s.source, count: s._count })),
    purgeLog: purgeLog.slice(0, 50),
    criteria: {
      operational: '4h TTL (CBV2, Carabineros, Guardiamarina, Radios, Muni-DES)',
      bulletins: '12h TTL (SENAPRED, CONAF, SHOA)',
      rule: 'Vigente = esDeHoy AND edad <= TTL. Lo demás se purga.',
    },
  });
}
