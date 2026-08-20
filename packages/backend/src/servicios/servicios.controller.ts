import type { Request, Response } from 'express';
import { actualizarServicioSchema, crearServicioSchema } from '@turnos/shared';
import { prisma } from '../db/prisma';
import { asyncHandler } from '../utils/async-handler';
import { HttpError } from '../utils/http-error';

export const listarServicios = asyncHandler(async (req: Request, res: Response) => {
  // El cliente solo debe ver servicios activos para sacar un turno nuevo. El
  // dueño puede pedir también los inactivos con ?todos=true (para
  // reactivarlos, o para que sigan viéndose asociados a turnos viejos).
  const incluirInactivos = req.usuario!.rol === 'DUENO' && req.query.todos === 'true';

  const servicios = await prisma.servicio.findMany({
    where: incluirInactivos ? {} : { activo: true },
    orderBy: { nombre: 'asc' },
  });

  res.json(servicios);
});

export const crearServicio = asyncHandler(async (req: Request, res: Response) => {
  const datos = crearServicioSchema.parse(req.body);
  const servicio = await prisma.servicio.create({ data: datos });
  res.status(201).json(servicio);
});

export const actualizarServicio = asyncHandler(async (req: Request, res: Response) => {
  const id = parseId(req.params.id);
  const datos = actualizarServicioSchema.parse(req.body);

  await asegurarQueExiste(id);

  const servicio = await prisma.servicio.update({ where: { id }, data: datos });
  res.json(servicio);
});

/**
 * DELETE es, en rigor, un soft-delete: desactiva el servicio en vez de
 * borrar la fila, para no romper turnos históricos que lo referencian (ver
 * decisión en docs/MODELO_DE_DATOS.md).
 */
export const desactivarServicio = asyncHandler(async (req: Request, res: Response) => {
  const id = parseId(req.params.id);
  await asegurarQueExiste(id);
  const servicio = await prisma.servicio.update({ where: { id }, data: { activo: false } });
  res.json(servicio);
});

function parseId(raw: string): number {
  const id = Number(raw);
  if (!Number.isInteger(id)) throw new HttpError(400, 'Id inválido');
  return id;
}

async function asegurarQueExiste(id: number): Promise<void> {
  const servicio = await prisma.servicio.findUnique({ where: { id } });
  if (!servicio) throw new HttpError(404, 'Servicio no encontrado');
}
