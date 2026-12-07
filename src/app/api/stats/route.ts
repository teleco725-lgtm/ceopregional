import { NextResponse } from 'next/server';
import { db } from '@/lib/db';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

// GET /api/stats — con manejo de errores para diagnosticar problemas de conexion
export async function GET() {
  try {
    const hoy = new Date();
    hoy.setHours(0, 0, 0, 0);
    const w = { verificationStatus: 'verified' as const, createdAt: { gte: hoy } };

    const [total, bySource, byCategory, bySeverity, byStatus, byTide, byCommune, byVerification, activeLast24h, highSeverity, fichasCount, fichasAbiertas, lastAlertAt] = await Promise.all([
      db.alert.count({ where: w }),
      db.alert.groupBy({ by: ['source'], _count: true, where: w }),
      db.alert.groupBy({ by: ['category'], _count: true, where: w }),
      db.alert.groupBy({ by: ['severity'], _count: true, where: w }),
      db.alert.groupBy({ by: ['status'], _count: true, where: w }),
      db.alert.groupBy({ by: ['tideLevel'], _count: true, where: { ...w, tideLevel: { not: null } } }),
      db.alert.groupBy({ by: ['commune'], _count: true, where: w }),
      db.alert.groupBy({ by: ['verificationStatus'], _count: true, where: w }),
      db.alert.count({ where: { createdAt: { gte: new Date(Date.now() - 86400000) }, status: { in: ['ACTIVA', 'EN_CURSO'] }, verificationStatus: 'verified' } }),
      db.alert.count({ where: { severity: { in: ['EMERGENCIA', 'CATASTROFE'] }, verificationStatus: 'verified', createdAt: { gte: hoy } } }),
      db.fibFicha.count(),
      db.fibFicha.count({ where: { status: 'ABIERTA' } }),
      db.alert.findFirst({ orderBy: { createdAt: 'desc' }, select: { createdAt: true } }),
    ]);

    return NextResponse.json({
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
    });
  } catch (error: any) {
    // Devolver el error exacto para diagnostico
    return NextResponse.json({
      error: 'Database connection failed',
      message: String(error?.message ?? error),
      code: error?.code,
      meta: error?.meta ? JSON.stringify(error.meta) : undefined,
      dbUrlSet: !!process.env.DATABASE_URL,
      dbUrlPrefix: process.env.DATABASE_URL ? process.env.DATABASE_URL.split('@')[0] + '@***' : 'NOT SET',
      neonVars: {
        POSTGRES_PRISMA_URL: !!process.env.POSTGRES_PRISMA_URL,
        POSTGRES_URL: !!process.env.POSTGRES_URL,
        DATABASE_URL_UNPOOLED: !!process.env.DATABASE_URL_UNPOOLED,
        POSTGRES_URL_NON_POOLING: !!process.env.POSTGRES_URL_NON_POOLING,
        PGHOST: process.env.PGHOST ?? 'NOT SET',
      },
      vercel: process.env.VERCEL,
    }, { status: 500 });
  }
}
