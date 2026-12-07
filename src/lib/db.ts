import { PrismaClient } from '@prisma/client'

// Priorizar Neon sobre Vercel Postgres.
// Buscar cualquier URL de Neon disponible y usar connection pooling.
function resolveNeonUrl(): string | null {
  const candidates = [
    process.env.POSTGRES_PRISMA_URL,
    process.env.POSTGRES_URL,
    process.env.POSTGRES_URL_NON_POOLING,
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
  let url = neonUrl
    .replace('&channel_binding=require', '')
    .replace('?channel_binding=require&', '?')
    .replace('?channel_binding=require', '');
  // Asegurar que use el pooler (pgbouncer) para evitar "too many connections"
  if (!url.includes('-pooler') && !url.includes('pgbouncer=true')) {
    url = url.replace(/\.neon\.tech/, '-pooler.neon.tech').replace(/([^s])$/, '$1&pgbouncer=true');
  }
  process.env.DATABASE_URL = url;
}

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined
}

export const db =
  globalForPrisma.prisma ??
  new PrismaClient({
    log: [],
    datasources: {
      db: {
        url: process.env.DATABASE_URL,
      },
    },
  })

if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = db
