import { PrismaClient } from '@prisma/client'

// Fallback directo a Neon (Región US East 1).
// La integracion de Vercel Postgres sobrescribe DATABASE_URL con su propia
// base de datos, ignorando las variables manuales. Este fallback garantiza
// que siempre se conecte a Neon.
const NEON_FALLBACK_URL = 'postgresql://neondb_owner:npg_kPg8X0HbIyRV@ep-dry-firefly-bc62redf-pooler.c-16.us-east-1.aws.neon.tech/neondb?sslmode=require';

// Buscar URL de Neon en las variables de entorno
function resolveNeonUrl(): string {
  const candidates = [
    process.env.POSTGRES_PRISMA_URL,
    process.env.POSTGRES_URL,
    process.env.POSTGRES_URL_NON_POOLING,
    process.env.DATABASE_URL_UNPOOLED,
    process.env.DATABASE_URL,
  ];
  for (const url of candidates) {
    if (url && url.includes('neon.tech')) {
      return url
        .replace('&channel_binding=require', '')
        .replace('?channel_binding=require&', '?')
        .replace('?channel_binding=require', '');
    }
  }
  // Si no se encuentra ninguna URL de Neon, usar el fallback directo
  return NEON_FALLBACK_URL;
}

const databaseUrl = resolveNeonUrl();
process.env.DATABASE_URL = databaseUrl;

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined
}

export const db =
  globalForPrisma.prisma ??
  new PrismaClient({
    log: [],
    datasources: {
      db: {
        url: databaseUrl,
      },
    },
  })

if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = db
