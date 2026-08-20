import type { Request, Response } from 'express';
import { bloqueoSchema } from '@turnos/shared';
import { prisma } from '../db/prisma';
import { asyncHandler } from '../utils/async-handler';
import { HttpError } from '../utils/http-error';

export const listarBloqueos = asyncHandler(async (_req: Request, res: Response) => {
  const bloqueos = await prisma.bloqueo.findMany({ orderBy: { fechaInicio: 'asc' } });
  res.json(bloqueos);
});

export const crearBloqueo = asyncHandler(async (req: Request, res: Response) => {
  const datos = bloqueoSchema.parse(req.body);
  const bloqueo = await prisma.bloqueo.create({
    data: {
      fechaInicio: new Date(datos.fechaInicio),
      fechaFin: new Date(datos.fechaFin),
      motivo: datos.motivo ?? null,
    },
  });
  res.status(201).json(bloqueo);
});

export const eliminarBloqueo = asyncHandler(async (req: Request, res: Response) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) throw new HttpError(400, 'Id inválido');

  const bloqueo = await prisma.bloqueo.findUnique({ where: { id } });
  if (!bloqueo) throw new HttpError(404, 'Bloqueo no encontrado');

  await prisma.bloqueo.delete({ where: { id } });
  res.status(204).send();
});
