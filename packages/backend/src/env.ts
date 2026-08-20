import 'dotenv/config';
import { z } from 'zod';

const envSchema = z.object({
  PORT: z.coerce.number().default(3001),
  DATABASE_URL: z.string().min(1, 'Falta DATABASE_URL en el .env'),
  JWT_SECRET: z.string().min(10, 'JWT_SECRET debe tener al menos 10 caracteres'),
});

// Falla rápido y con un mensaje claro si falta configuración, en vez de
// arrancar el servidor "a medias" y explotar más tarde con un error críptico.
export const env = envSchema.parse(process.env);
