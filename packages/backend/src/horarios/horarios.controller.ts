import type { Request, Response } from 'express';
import { z } from 'zod';
import { horarioAtencionSchema } from '@turnos/shared';
import { prisma } from '../db/prisma';
import { asyncHandler } from '../utils/async-handler';

export const listarHorarios = asyncHandler(async (_req: Request, res: Response) => {
  const horarios = await prisma.horarioAtencion.findMany({
    orderBy: [{ diaSemana: 'asc' }, { horaInicio: 'asc' }],
  });
  res.json(horarios);
});

// Se reemplaza la grilla semanal COMPLETA en cada edición, en vez de ofrecer
// un CRUD franja por franja: el dueño edita la semana entera desde un solo
// formulario y no hace falta sincronizar ids entre frontend y backend. Ver
// decisión en docs/ARQUITECTURA.md.
const reemplazarHorariosSchema = z.array(horarioAtencionSchema).max(50);

export const reemplazarHorarios = asyncHandler(async (req: Request, res: Response) => {
  const datos = reemplazarHorariosSchema.parse(req.body);

  const horarios = await prisma.$transaction(async (tx) => {
    await tx.horarioAtencion.deleteMany();
    if (datos.length > 0) {
      await tx.horarioAtencion.createMany({ data: datos });
    }
    return tx.horarioAtencion.findMany({ orderBy: [{ diaSemana: 'asc' }, { horaInicio: 'asc' }] });
  });

  res.json(horarios);
});
