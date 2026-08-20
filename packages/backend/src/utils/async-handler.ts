import type { NextFunction, Request, Response } from 'express';

type AsyncRouteHandler = (req: Request, res: Response, next: NextFunction) => Promise<unknown>;

/**
 * Express 4 NO atrapa automáticamente los rechazos de promesas lanzados
 * dentro de un handler `async`: si no se capturan, el request queda
 * colgado y el error nunca llega a `errorHandler`. Este wrapper evita tener
 * que repetir un try/catch idéntico en cada controller.
 */
export function asyncHandler(fn: AsyncRouteHandler) {
  return (req: Request, res: Response, next: NextFunction) => {
    fn(req, res, next).catch(next);
  };
}
