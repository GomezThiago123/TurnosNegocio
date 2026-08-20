import { Prisma, type PrismaClient } from '@prisma/client';
import type { Bloqueo, DiaSemana, HorarioAtencion, TurnoOcupado } from '@turnos/shared';
import { prisma as prismaGlobal } from '../db/prisma';

/**
 * Estas funciones aceptan opcionalmente un cliente/transacción de Prisma en
 * vez de usar siempre la instancia global. Esto le permite a
 * `turnos.controller` correrlas DENTRO de la misma transacción que crea o
 * reprograma el turno, para cerrar la ventana de carrera entre "leer
 * disponibilidad" y "escribir el turno" (ver comentario en turnos.controller.ts).
 */
type ClientePrisma = PrismaClient | Prisma.TransactionClient;

export async function obtenerHorariosDeAtencion(db: ClientePrisma = prismaGlobal): Promise<HorarioAtencion[]> {
  const filas = await db.horarioAtencion.findMany();
  return filas.map((fila) => ({ ...fila, diaSemana: fila.diaSemana as DiaSemana }));
}

export async function obtenerBloqueos(db: ClientePrisma = prismaGlobal): Promise<Bloqueo[]> {
  const filas = await db.bloqueo.findMany();
  return filas.map((fila) => ({
    id: fila.id,
    fechaInicio: fila.fechaInicio.toISOString(),
    fechaFin: fila.fechaFin.toISOString(),
    motivo: fila.motivo,
  }));
}

/**
 * Turnos CONFIRMADOS que ocupan horario (los CANCELADOS no cuentan).
 * `excluirTurnoId` se usa al reprogramar, para no chocar contra sí mismo.
 */
export async function obtenerTurnosOcupados(
  db: ClientePrisma = prismaGlobal,
  excluirTurnoId?: number
): Promise<TurnoOcupado[]> {
  const filas = await db.turno.findMany({
    where: {
      estado: 'CONFIRMADO',
      ...(excluirTurnoId ? { id: { not: excluirTurnoId } } : {}),
    },
    select: { fechaInicio: true, fechaFin: true },
  });
  return filas.map((fila) => ({
    fechaInicio: fila.fechaInicio.toISOString(),
    fechaFin: fila.fechaFin.toISOString(),
  }));
}
