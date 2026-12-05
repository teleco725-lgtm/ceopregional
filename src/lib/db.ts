import { PrismaClient } from '@prisma/client'

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined
}

export const db =
  globalForPrisma.prisma ??
  new PrismaClient({
    // Mantener log silencioso para no llenar dev.log
    log: [],
  })

if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = db