import { PrismaClient } from '@prisma/client';

// Una única instancia de PrismaClient para toda la app: evita agotar el pool
// de conexiones creando un cliente nuevo por request.
export const prisma = new PrismaClient();
