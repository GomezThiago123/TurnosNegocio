import type { Request, Response } from 'express';
import { z } from 'zod';
import { calcularHorariosDisponibles } from '@turnos/shared';
import { prisma } from '../db/prisma';
import { asyncHandler } from '../utils/async-handler';
import { HttpError } from '../utils/http-error';
import { obtenerBloqueos, obtenerHorariosDeAtencion, obtenerTurnosOcupados } from './disponibilidad.repository';

const disponibilidadQuerySchema = z.object({
  servicioId: z.coerce.number().int().positive(),
  fecha: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'fecha debe tener formato YYYY-MM-DD'),
  // Override opcional de duración — lo usa la pantalla de "reprogramar": ahí
  // se quiere previsualizar disponibilidad con la duración YA CONGELADA del
  // turno (duracionMinutosSnapshot), no con la duración actual del servicio,
  // que pudo haber cambiado desde que se sacó el turno original. Si no viene,
  // se usa la duración vigente del servicio (caso normal: "sacar turno nuevo").
  duracionMinutos: z.coerce.number().int().positive().optional(),
});

/**
 * GET /api/disponibilidad?servicioId=1&fecha=2026-08-24[&duracionMinutos=30]
 *
 * Punto de entrada que usa la pantalla de "sacar turno": dado un servicio y
 * un día, devuelve los horarios de inicio disponibles. Reutiliza
 * `calcularHorariosDisponibles` de @turnos/shared — la misma función que ya
 * está probada con 13 tests unitarios — así que acá no hay lógica de
 * disponibilidad propia, solo se juntan los datos desde la base.
 */
export const consultarDisponibilidad = asyncHandler(async (req: Request, res: Response) => {
  const { servicioId, fecha, duracionMinutos } = disponibilidadQuerySchema.parse(req.query);

  const servicio = await prisma.servicio.findUnique({ where: { id: servicioId } });
  if (!servicio || !servicio.activo) {
    throw new HttpError(404, 'Servicio no encontrado o inactivo');
  }

  const [horariosDeAtencion, bloqueos, turnosOcupados] = await Promise.all([
    obtenerHorariosDeAtencion(),
    obtenerBloqueos(),
    obtenerTurnosOcupados(),
  ]);

  const slots = calcularHorariosDisponibles({
    fecha,
    duracionMinutos: duracionMinutos ?? servicio.duracionMinutos,
    horariosDeAtencion,
    bloqueos,
    turnosOcupados,
  });

  res.json(slots.map((slot) => ({ inicio: slot.inicio.toISOString(), fin: slot.fin.toISOString() })));
});
