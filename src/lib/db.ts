import { PrismaClient } from '@prisma/client'

// Priorizar Neon sobre Vercel Postgres.
// La integracion de Neon crea POSTGRES_PRISMA_URL, POSTGRES_URL, DATABASE_URL_UNPOOLED.
// Vercel Postgres crea DATABASE_URL con formato postgres://fba3...
// Buscar cualquier URL de Neon disponible.
function resolveNeonUrl(): string | null {
  const candidates = [
    process.env.POSTGRES_PRISMA_URL,
    process.env.POSTGRES_URL,
    process.env.DATABASE_URL_UNPOOLED,
    process.env.DATABASE_URL,
  ];
  for (const url of candidates) {
    if (url && url.includes('neon.tech')) return url;
  }
  return null;
}

const neonUrl = resolveNeonUrl();
if (neonUrl) {
  // Limpiar channel_binding=require que Prisma no soporta
  process.env.DATABASE_URL = neonUrl.replace('&channel_binding=require', '').replace('?channel_binding=require&', '?');
}

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined
}

export const db =
  globalForPrisma.prisma ??
  new PrismaClient({
    log: [],
  })

if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = db
