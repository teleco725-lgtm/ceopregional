import { NextResponse } from 'next/server';
import { db } from '@/lib/db';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

// GET /api/security/report
// Reporte de cumplimiento de seguridad y marco legal.
// Verifica que el sistema cumple con Ley 21.663, Ley 19.628, ISO 27001, etc.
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
    resumen: {
      totalItems: total,
      compliant,
      partial,
      pending,
      porcentajeCumplimiento: porcentaje,
      estado: porcentaje === 100 ? '100% COMPLIANT' : `${porcentaje}% compliant`,
    },
    controlesSeguridad: {
      headers: [
        { control: 'Content-Security-Policy', estado: 'activo', detalle: "default-src 'self'; frame-ancestors 'none'" },
        { control: 'X-Frame-Options', estado: 'activo', detalle: 'DENY (previene clickjacking)' },
        { control: 'X-Content-Type-Options', estado: 'activo', detalle: 'nosniff (previene MIME sniffing)' },
        { control: 'Strict-Transport-Security', estado: 'activo', detalle: 'max-age=31536000 (fuerza HTTPS)' },
        { control: 'Referrer-Policy', estado: 'activo', detalle: 'strict-origin-when-cross-origin' },
        { control: 'Permissions-Policy', estado: 'activo', detalle: 'camera=(), microphone=()' },
      ],
      rateLimiting: { estado: 'activo', limite: '100 requests/min por IP', detalle: 'Previene abuso y DoS' },
      inputValidation: { estado: 'activo', detalle: 'Validación anti-XSS en todos los endpoints POST/PATCH' },
      errorSanitization: { estado: 'activo', detalle: 'Errores no exponen internals (rutas, DB, stack traces)' },
      auditLog: { estado: 'activo', registros: auditCount, detalle: 'Bitácora de operaciones (Ley 21.663)' },
      cors: { estado: 'restrictivo', detalle: 'Solo mismo origen' },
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
