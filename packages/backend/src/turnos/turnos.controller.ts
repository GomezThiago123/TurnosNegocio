import type { Prisma } from '@prisma/client';
import type { Request, Response } from 'express';
import { z } from 'zod';
import { crearTurnoSchema, reprogramarTurnoSchema, validarDisponibilidad } from '@turnos/shared';
import { prisma } from '../db/prisma';
import {
  obtenerBloqueos,
  obtenerHorariosDeAtencion,
  obtenerTurnosOcupados,
} from '../disponibilidad/disponibilidad.repository';
import { asyncHandler } from '../utils/async-handler';
import { HttpError } from '../utils/http-error';
import { aTurnoConDetalleDTO } from './turnos.mapper';

const INCLUDE_DETALLE = { cliente: true, servicio: true } as const;

/**
 * POST /api/turnos — solo lo puede llamar un CLIENTE, para sacar un turno
 * propio (el dueño no crea turnos a nombre de otros en este alcance; ver
 * README del backend).
 *
 * Todo el bloque (leer servicio, validar disponibilidad, crear el turno)
 * corre dentro de una única transacción de Prisma. Sin esto habría una
 * ventana de carrera: dos requests simultáneos podrían leer "disponible" los
 * dos ANTES de que cualquiera de los dos escriba, y terminar creando turnos
 * superpuestos. Envolver todo en `$transaction` no lo hace 100% imposible en
 * cualquier motor de base de datos, pero con SQLite (que serializa
 * escrituras a nivel de archivo) reduce la ventana a un caso de laboratorio,
 * suficiente para el alcance de este proyecto.
 */
export const crearTurno = asyncHandler(async (req: Request, res: Response) => {
  const datos = crearTurnoSchema.parse(req.body);

  const turno = await prisma.$transaction(async (tx) => {
    const servicio = await tx.servicio.findUnique({ where: { id: datos.servicioId } });
    if (!servicio || !servicio.activo) {
      throw new HttpError(404, 'Servicio no encontrado o inactivo');
    }

    const inicio = new Date(datos.fechaInicio);
    const fin = new Date(inicio.getTime() + servicio.duracionMinutos * 60_000);

    await validarOFallar(tx, { inicio, fin });

    return tx.turno.create({
      data: {
        clienteId: req.usuario!.id,
        servicioId: servicio.id,
        fechaInicio: inicio,
        fechaFin: fin,
        duracionMinutosSnapshot: servicio.duracionMinutos,
        precioSnapshot: servicio.precio,
        estado: 'CONFIRMADO',
      },
      include: INCLUDE_DETALLE,
    });
  });

  res.status(201).json(aTurnoConDetalleDTO(turno));
});

/** CLIENTE sobre su propio turno, o DUENO sobre cualquiera. */
export const reprogramarTurno = asyncHandler(async (req: Request, res: Response) => {
  const id = parseId(req.params.id);
  const datos = reprogramarTurnoSchema.parse(req.body);

  const actualizado = await prisma.$transaction(async (tx) => {
    const turno = await tx.turno.findUnique({ where: { id } });
    if (!turno) throw new HttpError(404, 'Turno no encontrado');

    autorizarSobreTurno(req, turno);

    if (turno.estado !== 'CONFIRMADO') {
      throw new HttpError(409, 'Solo se pueden reprogramar turnos confirmados');
    }

    // Se usa la duración YA CONGELADA del turno (`duracionMinutosSnapshot`),
    // no la duración actual del servicio: si el dueño la cambió después de
    // esta reserva, este turno se coordinó con la duración vieja. Ver
    // decisión (b) en docs/MODELO_DE_DATOS.md.
    const inicio = new Date(datos.fechaInicio);
    const fin = new Date(inicio.getTime() + turno.duracionMinutosSnapshot * 60_000);

    await validarOFallar(tx, { inicio, fin, excluirTurnoId: turno.id });

    return tx.turno.update({
      where: { id },
      data: { fechaInicio: inicio, fechaFin: fin },
      include: INCLUDE_DETALLE,
    });
  });

  res.json(aTurnoConDetalleDTO(actualizado));
});

/** CLIENTE sobre su propio turno, o DUENO sobre cualquiera. */
export const cancelarTurno = asyncHandler(async (req: Request, res: Response) => {
  const id = parseId(req.params.id);

  const turno = await prisma.turno.findUnique({ where: { id } });
  if (!turno) throw new HttpError(404, 'Turno no encontrado');

  autorizarSobreTurno(req, turno);

  if (turno.estado === 'CANCELADO') {
    throw new HttpError(409, 'El turno ya estaba cancelado');
  }

  const actualizado = await prisma.turno.update({
    where: { id },
    data: { estado: 'CANCELADO', canceladoPorId: req.usuario!.id },
    include: INCLUDE_DETALLE,
  });

  res.json(aTurnoConDetalleDTO(actualizado));
});

/**
 * GET /api/turnos/mis-turnos (CLIENTE) — devuelve TODOS los turnos del
 * cliente autenticado, ordenados del más reciente al más viejo. El backend
 * no separa "próximo" de "historial": es una sola query barata y el
 * frontend, que de todos modos necesita "ahora" para pintar la UI, decide
 * cuál es el próximo turno (el primer CONFIRMADO con fechaInicio futura)
 * sin que el backend tenga que duplicar esa noción de "ahora".
 */
export const listarMisTurnos = asyncHandler(async (req: Request, res: Response) => {
  const turnos = await prisma.turno.findMany({
    where: { clienteId: req.usuario!.id },
    include: INCLUDE_DETALLE,
    orderBy: { fechaInicio: 'desc' },
  });

  res.json(turnos.map(aTurnoConDetalleDTO));
});

const agendaQuerySchema = z.object({
  desde: z.string().datetime().optional(),
  hasta: z.string().datetime().optional(),
});

/** GET /api/turnos (DUENO) — la agenda completa, opcionalmente acotada a un rango. */
export const listarAgenda = asyncHandler(async (req: Request, res: Response) => {
  const { desde, hasta } = agendaQuerySchema.parse(req.query);

  const turnos = await prisma.turno.findMany({
    where: {
      ...(desde ? { fechaFin: { gte: new Date(desde) } } : {}),
      ...(hasta ? { fechaInicio: { lte: new Date(hasta) } } : {}),
    },
    include: INCLUDE_DETALLE,
    orderBy: { fechaInicio: 'asc' },
  });

  res.json(turnos.map(aTurnoConDetalleDTO));
});

// --- helpers internos ---

function parseId(raw: string): number {
  const id = Number(raw);
  if (!Number.isInteger(id)) throw new HttpError(400, 'Id inválido');
  return id;
}

function autorizarSobreTurno(req: Request, turno: { clienteId: number }): void {
  const esDueño = req.usuario!.rol === 'DUENO';
  const esElMismoCliente = turno.clienteId === req.usuario!.id;
  if (!esDueño && !esElMismoCliente) {
    throw new HttpError(403, 'No podés operar sobre el turno de otro cliente');
  }
}

async function validarOFallar(
  db: Prisma.TransactionClient,
  params: { inicio: Date; fin: Date; excluirTurnoId?: number }
): Promise<void> {
  const [horariosDeAtencion, bloqueos, turnosOcupados] = await Promise.all([
    obtenerHorariosDeAtencion(db),
    obtenerBloqueos(db),
    obtenerTurnosOcupados(db, params.excluirTurnoId),
  ]);

  const resultado = validarDisponibilidad({
    inicio: params.inicio,
    fin: params.fin,
    horariosDeAtencion,
    bloqueos,
    turnosOcupados,
  });

  if (!resultado.disponible) {
    throw new HttpError(409, 'El horario elegido ya no está disponible', resultado.motivo);
  }
}
