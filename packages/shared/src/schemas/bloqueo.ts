import { z } from 'zod';

export const bloqueoSchema = z
  .object({
    fechaInicio: z.string().datetime({ message: 'fechaInicio debe ser un datetime ISO válido' }),
    fechaFin: z.string().datetime({ message: 'fechaFin debe ser un datetime ISO válido' }),
    motivo: z.string().trim().max(200).nullable().optional(),
  })
  .refine((data) => new Date(data.fechaInicio) < new Date(data.fechaFin), {
    message: 'fechaInicio debe ser anterior a fechaFin',
    path: ['fechaFin'],
  });
export type BloqueoInput = z.infer<typeof bloqueoSchema>;
