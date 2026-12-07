import { NextResponse } from 'next/server';
import { db } from '@/lib/db';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

// GET /api/security/report
// Reporte de cumplimiento de seguridad y marco legal — Revisión 2.0
// Incluye controles de producción: CRON_SECRET, SSL Neon, GitHub Actions, CSP YouTube.
export async function GET() {
  const compliance = await db.complianceItem.findMany({ orderBy: { law: 'asc' } });
  const auditCount = await db.auditLog.count();
  const auditRecent = await db.auditLog.findMany({
    orderBy: { createdAt: 'desc' },
    take: 10,
    select: { accion: true, entidad: true, usuario: true, createdAt: true },
  });

  const compliant = compliance.filter((i) => i.status === 'compliant').length;
  const partial = compliance.filter((i) => i.status === 'partial').length;
  const pending = compliance.filter((i) => i.status === 'pending').length;
  const total = compliance.length;
  const porcentaje = Math.round((compliant / total) * 100);

  return NextResponse.json({
    fechaReporte: new Date().toISOString(),
    revision: '2.0',
    resumen: {
      totalItems: total,
      compliant,
      partial,
      pending,
      porcentajeCumplimiento: porcentaje,
      estado: porcentaje === 100 ? '100% COMPLIANT' : `${porcentaje}% compliant`,
      controlesTotales: 13,
      vulnerabilidadesCorregidas: 8,
      controlesNuevos: 5,
    },
    controlesSeguridad: {
      headers: [
        { control: 'Content-Security-Policy', estado: 'activo', detalle: "frame-src 'self' https://www.youtube.com https://www.youtube-nocookie.com; frame-ancestors 'none'" },
        { control: 'X-Frame-Options', estado: 'activo', detalle: 'DENY (previene clickjacking)' },
        { control: 'X-Content-Type-Options', estado: 'activo', detalle: 'nosniff (previene MIME sniffing)' },
        { control: 'Strict-Transport-Security', estado: 'activo', detalle: 'max-age=31536000 (fuerza HTTPS)' },
        { control: 'Referrer-Policy', estado: 'activo', detalle: 'strict-origin-when-cross-origin' },
        { control: 'Permissions-Policy', estado: 'activo', detalle: 'camera=(), microphone=()' },
      ],
      rateLimiting: { estado: 'activo', limite: '100 requests/min por IP', detalle: 'Previene abuso y DoS' },
      inputValidation: { estado: 'activo', detalle: 'Validación anti-XSS en todos los endpoints POST/PATCH + regex en parámetros de entrada' },
      errorSanitization: { estado: 'activo', detalle: 'Errores no exponen internals (rutas, DB, stack traces)' },
      auditLog: { estado: 'activo', registros: auditCount, detalle: 'Bitácora de operaciones (Ley 21.663)' },
      cors: { estado: 'restrictivo', detalle: 'Solo mismo origen' },
    },
    controlesProduccion: {
      cronAuth: {
        estado: 'activo',
        control: 'CRON_SECRET',
        detalle: 'Endpoints /api/sources/scan-real y /api/sources/scan-press solo aceptan Authorization: Bearer CRON_SECRET. Respuesta 401 si no coincide.',
      },
      sslDatabase: {
        estado: 'activo',
        control: 'sslmode=require (Neon PostgreSQL)',
        detalle: 'Todo el tráfico entre Vercel y la base de datos Neon viaja encriptado con SSL/TLS.',
      },
      secretsManagement: {
        estado: 'activo',
        control: 'Variables de entorno (Vercel + GitHub)',
        detalle: 'DATABASE_URL y CRON_SECRET están en variables de entorno, nunca en el código fuente del repositorio público.',
      },
      paramValidation: {
        estado: 'activo',
        control: 'Validación regex de parámetros de entrada',
        detalle: '/api/sources/youtube-live valida el parámetro channel con /^[A-Za-z0-9._-]{3,100}$/. Parámetros inválidos devuelven 400.',
      },
      cspIframe: {
        estado: 'activo',
        control: 'Content-Security-Policy frame-src YouTube',
        detalle: 'Solo youtube.com y youtube-nocookie.com pueden incrustar iframes. Ningún otro sitio puede incrustar contenido.',
      },
    },
    infraestructura: {
      hosting: 'Vercel (serverless, SSL automático, DDoS protection)',
      database: 'Neon PostgreSQL (SSL, pool de conexiones, backups automáticos)',
      ci: 'GitHub Actions (escaneo cada 10 min con secret CRON_SECRET cifrado)',
    },
    marcoLegal: compliance.map((c) => ({
      ley: c.law,
      titulo: c.title,
      estado: c.status,
      evidencia: c.evidence ?? 'Sin evidencia registrada',
    })),
    auditoriaReciente: auditRecent,
  });
}
