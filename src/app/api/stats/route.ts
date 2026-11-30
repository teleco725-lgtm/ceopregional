import { NextResponse } from 'next/server';
import { db } from '@/lib/db';

// GET /api/stats
// Estadísticas — SOLO alertas verificadas del día de hoy.
// Cero simulaciones. Todos los números reflejan datos reales.
export async function GET() {
  const hoy = new Date();
  hoy.setHours(0, 0, 0, 0);

  // Solo contar verified de hoy
  const whereHoy = { verificationStatus: 'verified', createdAt: { gte: hoy } };
  const total = await db.alert.count({ where: whereHoy });
  const bySource = await db.alert.groupBy({ by: ['source'], _count: true, where: whereHoy, orderBy: { _count: { source: 'desc' } } });
  const byCategory = await db.alert.groupBy({ by: ['category'], _count: true, where: whereHoy });
  const bySeverity = await db.alert.groupBy({ by: ['severity'], _count: true, where: whereHoy });
  const byStatus = await db.alert.groupBy({ by: ['status'], _count: true, where: whereHoy });
  const byTide = await db.alert.groupBy({ by: ['tideLevel'], _count: true, where: { ...whereHoy, tideLevel: { not: null } } });
  const byCommune = await db.alert.groupBy({ by: ['commune'], _count: true, where: whereHoy, orderBy: { _count: { commune: 'desc' } } });
  const byVerification = await db.alert.groupBy({ by: ['verificationStatus'], _count: true, where: whereHoy });

  // Alertas activas (ultimas 24h)
  const since24h = new Date(Date.now() - 24 * 60 * 60 * 1000);
  const activeLast24h = await db.alert.count({
    where: { createdAt: { gte: since24h }, status: { in: ['ACTIVA', 'EN_CURSO'] }, verificationStatus: 'verified' },
  });
  const highSeverity = await db.alert.count({
    where: { severity: { in: ['EMERGENCIA', 'CATASTROFE'] }, verificationStatus: 'verified', createdAt: { gte: hoy } },
  });

  const fichasCount = await db.fibFicha.count();
  const fichasAbiertas = await db.fibFicha.count({ where: { status: 'ABIERTA' } });

  return NextResponse.json({
    total,
    bySource: bySource.map((s) => ({ source: s.source, count: s._count })),
    byCategory: byCategory.map((s) => ({ category: s.category, count: s._count })),
    bySeverity: bySeverity.map((s) => ({ severity: s.severity, count: s._count })),
    byStatus: byStatus.map((s) => ({ status: s.status, count: s._count })),
    byTide: byTide.map((s) => ({ tideLevel: s.tideLevel, count: s._count })),
    byCommune: byCommune.map((s) => ({ commune: s.commune, count: s._count })),
    byVerification: byVerification.map((s) => ({ status: s.verificationStatus, count: s._count })),
    activeLast24h,
    highSeverity,
    fichasCount,
    fichasAbiertas,
    lastAlertAt: (await db.alert.findFirst({ orderBy: { createdAt: 'desc' }, select: { createdAt: true } }))?.createdAt ?? null,
  });
}
