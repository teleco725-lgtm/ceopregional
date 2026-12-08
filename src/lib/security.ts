import { db } from '@/lib/db';

// ============================================================
// UTILIDADES DE SEGURIDAD Y CUMPLIMIENTO LEGAL
// Ley 21.663 (Ciberseguridad) · Ley 19.628 (Protección de Datos)
// ============================================================

// --- Sanitización de errores: no exponer internals ---
export function safeError(e: unknown): { error: string } {
  // En producción, no exponer detalles internos
  const msg = e instanceof Error ? e.message : String(e);
  // Filtrar información sensible
  const sanitized = msg
    .replace(/database|prisma|sqlite|file:\/\S+/gi, '[interno]')
    .replace(/at\s+\S+\s+\(.*?\)/g, '')
    .replace(/\/home\/\S+/g, '[ruta]')
    .trim();
  return { error: sanitized || 'Error interno del servidor' };
}

// --- Registro de auditoría ---
export async function auditLog(params: {
  accion: string;
  entidad: string;
  entityId?: string;
  usuario?: string;
  ip?: string;
  detalle?: string;
}) {
  try {
    await db.auditLog.create({ data: params });
  } catch {
    // No fallar la operación principal si el log falla
  }
}

// --- Validación de input para Alert ---
export function validateAlertInput(body: any): { valid: boolean; errors: string[]; data?: any } {
  const errors: string[] = [];
  if (!body) { errors.push('Cuerpo vacío'); return { valid: false, errors }; }

  // Validar campos requeridos
  if (body.title && typeof body.title !== 'string') errors.push('title debe ser texto');
  if (body.title && body.title.length > 300) errors.push('title demasiado largo (máx 300)');
  if (body.description && typeof body.description === 'string' && body.description.length > 2000)
    errors.push('description demasiado larga (máx 2000)');

  // Validar coordenadas
  if (body.latitude !== undefined) {
    const lat = Number(body.latitude);
    if (isNaN(lat) || lat < -90 || lat > 90) errors.push('latitude inválida');
  }
  if (body.longitude !== undefined) {
    const lng = Number(body.longitude);
    if (isNaN(lng) || lng < -180 || lng > 180) errors.push('longitude inválida');
  }

  // Prevenir inyección: filtrar caracteres peligrosos en campos de texto
  const textFields = ['title', 'description', 'sector', 'commune', 'assignedTo', 'notes'];
  for (const field of textFields) {
    if (body[field] && typeof body[field] === 'string') {
      if (/<script|javascript:|on\w+=/i.test(body[field])) {
        errors.push(`${field} contiene contenido no permitido`);
      }
    }
  }

  return { valid: errors.length === 0, errors, data: body };
}

// --- Validación de input para FIB Ficha ---
export function validateFibInput(body: any): { valid: boolean; errors: string[]; data?: any } {
  const errors: string[] = [];
  if (!body) { errors.push('Cuerpo vacío'); return { valid: false, errors }; }

  // Validar números (no negativos)
  const numFields = ['affectedPeople', 'evacuated', 'injured', 'deceased', 'homesAffected', 'servicesAffected'];
  for (const field of numFields) {
    if (body[field] !== undefined) {
      const val = Number(body[field]);
      if (isNaN(val) || val < 0 || val > 1000000) errors.push(`${field} debe ser un número válido (0-1000000)`);
    }
  }

  // Prevenir inyección en campos de texto
  const textFields = ['address', 'zone', 'assignedTo', 'notes', 'commune'];
  for (const field of textFields) {
    if (body[field] && typeof body[field] === 'string') {
      if (/<script|javascript:|on\w+=/i.test(body[field])) {
        errors.push(`${field} contiene contenido no permitido`);
      }
      if (body[field].length > 500) errors.push(`${field} demasiado largo (máx 500)`);
    }
  }

  // Validar que involvedBodies y resourcesDeployed sean arrays
  if (body.involvedBodies && !Array.isArray(body.involvedBodies)) {
    errors.push('involvedBodies debe ser una lista');
  }
  if (body.resourcesDeployed && !Array.isArray(body.resourcesDeployed)) {
    errors.push('resourcesDeployed debe ser una lista');
  }

  return { valid: errors.length === 0, errors, data: body };
}

// --- Verificar acceso a datos personales (Ley 19.628) ---
// Las fichas de registro de operativo contienen datos de víctimas. Solo personal autorizado.
export const RESTRICTED_ENTITIES = ['FibFicha'];
export const DATA_PROTECTION_NOTE =
  'Los datos personales en fichas de registro de operativo están protegidos por la Ley 19.628. ' +
  'Solo personal autorizado del COEP puede acceder. Los reportes públicos anonimizan los datos.';
