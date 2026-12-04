import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getCached, setCached } from '@/lib/cache';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function GET() {
  const cached = getCached("stats");
  if (cached) return NextResponse.json(cached);

  const hoy = new Date();
  hoy.setHours(0, 0, 0, 0);
  const whereHoy = { verificationStatus: 'verified' as const, createdAt: { gte: hoy } };
  const since24h = new Date(Date.now() - 24 * 60 * 60 * 1000);

  // Todas las queries en paralelo (mucho más rápido)
  const [
    total, bySource, byCategory, bySeverity, byStatus,
    byTide, byCommune, byVerification, activeLast24h, highSeverity,
    fichasCount, fichasAbiertas, lastAlertAt
  ] = await Promise.all([
    db.alert.count({ where: whereHoy }),
    db.alert.groupBy({ by: ['source'], _count: true, where: whereHoy }),
    db.alert.groupBy({ by: ['category'], _count: true, where: whereHoy }),
    db.alert.groupBy({ by: ['severity'], _count: true, where: whereHoy }),
    db.alert.groupBy({ by: ['status'], _count: true, where: whereHoy }),
    db.alert.groupBy({ by: ['tideLevel'], _count: true, where: { ...whereHoy, tideLevel: { not: null } } }),
    db.alert.groupBy({ by: ['commune'], _count: true, where: whereHoy }),
    db.alert.groupBy({ by: ['verificationStatus'], _count: true, where: whereHoy }),
    db.alert.count({ where: { createdAt: { gte: since24h }, status: { in: ['ACTIVA', 'EN_CURSO'] }, verificationStatus: 'verified' } }),
    db.alert.count({ where: { severity: { in: ['EMERGENCIA', 'CATASTROFE'] }, verificationStatus: 'verified', createdAt: { gte: hoy } } }),
    db.fibFicha.count(),
    db.fibFicha.count({ where: { status: 'ABIERTA' } }),
    db.alert.findFirst({ orderBy: { createdAt: 'desc' }, select: { createdAt: true } }),
  ]);

  const response = {
    total,
    bySource: bySource.map((s: any) => ({ source: s.source, count: s._count })),
    byCategory: byCategory.map((s: any) => ({ category: s.category, count: s._count })),
    bySeverity: bySeverity.map((s: any) => ({ severity: s.severity, count: s._count })),
    byStatus: byStatus.map((s: any) => ({ status: s.status, count: s._count })),
    byTide: byTide.map((s: any) => ({ tideLevel: s.tideLevel, count: s._count })),
    byCommune: byCommune.map((s: any) => ({ commune: s.commune, count: s._count })),
    byVerification: byVerification.map((s: any) => ({ status: s.verificationStatus, count: s._count })),
    activeLast24h,
    highSeverity,
    fichasCount,
    fichasAbiertas,
    lastAlertAt: lastAlertAt?.createdAt ?? null,
  };
  setCached("stats", response, 15000);
  return NextResponse.json(response);
}
