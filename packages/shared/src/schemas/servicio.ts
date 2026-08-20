import { z } from 'zod';

export const crearServicioSchema = z.object({
  nombre: z.string().trim().min(2, 'El nombre es obligatorio'),
  duracionMinutos: z
    .number()
    .int()
    .positive('La duración debe ser mayor a 0')
    .max(8 * 60, 'La duración no puede superar las 8 horas'),
  precio: z.number().nonnegative('El precio no puede ser negativo').nullable().optional(),
});
export type CrearServicioInput = z.infer<typeof crearServicioSchema>;

// Para editar, todos los campos son opcionales (PATCH parcial) + se puede
// activar/desactivar el servicio.
export const actualizarServicioSchema = crearServicioSchema.partial().extend({
  activo: z.boolean().optional(),
});
export type ActualizarServicioInput = z.infer<typeof actualizarServicioSchema>;
