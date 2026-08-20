import type { NextFunction, Request, Response } from 'express';
import type { Rol } from '@turnos/shared';
import { verificarToken, type JwtPayload } from '../auth/auth.service';
import { HttpError } from '../utils/http-error';

declare global {
  namespace Express {
    interface Request {
      /** Payload del JWT ya verificado. Lo setea `requireAuth`. */
      usuario?: JwtPayload;
    }
  }
}

/**
 * Exige un `Authorization: Bearer <token>` válido. En este proyecto TODOS
 * los endpoints salvo /api/auth/registro y /api/auth/login pasan por acá —
 * es una simplificación deliberada (no hay una noción de "catálogo público
 * sin login"), ver docs/ARQUITECTURA.md.
 */
export function requireAuth(req: Request, _res: Response, next: NextFunction) {
  const header = req.headers.authorization;
  if (!header?.startsWith('Bearer ')) {
    throw new HttpError(401, 'No autenticado');
  }

  const token = header.slice('Bearer '.length);
  try {
    req.usuario = verificarToken(token);
  } catch {
    throw new HttpError(401, 'Token inválido o expirado');
  }

  next();
}

/** Debe usarse SIEMPRE después de `requireAuth` en la cadena de middlewares. */
export function requireRole(rol: Rol) {
  return (req: Request, _res: Response, next: NextFunction) => {
    if (req.usuario?.rol !== rol) {
      throw new HttpError(403, 'No tenés permiso para esta acción');
    }
    next();
  };
}
