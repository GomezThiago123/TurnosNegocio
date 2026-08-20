import { z } from 'zod';

// `clienteId` NO viaja en el body al crear un turno: el backend lo toma del
// usuario autenticado (o, si es el dueño creando un turno a nombre de un
// cliente existente, de un endpoint separado — ver docs del backend).
export const crearTurnoSchema = z.object({
  servicioId: z.number().int().positive(),
  fechaInicio: z.string().datetime({ message: 'fechaInicio debe ser un datetime ISO válido' }),
});
export type CrearTurnoInput = z.infer<typeof crearTurnoSchema>;

export const reprogramarTurnoSchema = z.object({
  fechaInicio: z.string().datetime({ message: 'fechaInicio debe ser un datetime ISO válido' }),
});
export type ReprogramarTurnoInput = z.infer<typeof reprogramarTurnoSchema>;
