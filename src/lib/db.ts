import { PrismaClient } from '@prisma/client'

// Priorizar Neon sobre Vercel Postgres.
// La integracion de Neon en Vercel crea POSTGRES_PRISMA_URL y POSTGRES_URL.
// Vercel Postgres crea DATABASE_URL con su propio formato (postgres://fba3...).
// Si POSTGRES_PRISMA_URL existe (Neon), usarla siempre.
if (process.env.POSTGRES_PRISMA_URL) {
  process.env.DATABASE_URL = process.env.POSTGRES_PRISMA_URL;
} else if (process.env.POSTGRES_URL && !process.env.DATABASE_URL?.includes('neon.tech')) {
  process.env.DATABASE_URL = process.env.POSTGRES_URL;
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
