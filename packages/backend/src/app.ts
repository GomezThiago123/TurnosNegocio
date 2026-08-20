import cors from 'cors';
import express, { type Express } from 'express';
import { authRouter } from './auth/auth.routes';
import { bloqueosRouter } from './bloqueos/bloqueos.routes';
import { disponibilidadRouter } from './disponibilidad/disponibilidad.routes';
import { horariosRouter } from './horarios/horarios.routes';
import { errorHandler } from './middlewares/error-handler';
import { serviciosRouter } from './servicios/servicios.routes';
import { turnosRouter } from './turnos/turnos.routes';

export function crearApp(): Express {
  const app = express();

  app.use(cors());
  app.use(express.json());

  app.get('/api/salud', (_req, res) => res.json({ ok: true }));

  app.use('/api/auth', authRouter);
  app.use('/api/servicios', serviciosRouter);
  app.use('/api/horarios-atencion', horariosRouter);
  app.use('/api/bloqueos', bloqueosRouter);
  app.use('/api/disponibilidad', disponibilidadRouter);
  app.use('/api/turnos', turnosRouter);

  // Va al final: Express solo lo trata como manejador de errores por tener
  // 4 parámetros (err, req, res, next).
  app.use(errorHandler);

  return app;
}
