import type { NextFunction, Request, Response } from 'express';
import { ZodError } from 'zod';
import { HttpError } from '../utils/http-error';

/**
 * Middleware de errores centralizado — se registra una sola vez, al final de
 * `app.ts`, y captura tanto los `throw` sincrónicos como los errores que
 * `asyncHandler` reenvía con `next(err)`.
 *
 * Necesita EXACTAMENTE 4 parámetros: es la firma que usa Express para
 * reconocer que se trata de un error-handler (no de un middleware normal).
 */
export function errorHandler(err: unknown, _req: Request, res: Response, _next: NextFunction) {
  if (err instanceof ZodError) {
    res.status(400).json({
      error: 'Datos inválidos',
      detalles: err.issues.map((issue) => ({ campo: issue.path.join('.'), mensaje: issue.message })),
    });
    return;
  }

  if (err instanceof HttpError) {
    res.status(err.status).json({ error: err.message, motivo: err.motivo });
    return;
  }

  console.error(err);
  res.status(500).json({ error: 'Error interno del servidor' });
}
