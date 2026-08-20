import { z } from 'zod';

const HORA_REGEX = /^([01]\d|2[0-3]):[0-5]\d$/; // "HH:mm" en 24hs

export const horarioAtencionSchema = z
  .object({
    diaSemana: z.number().int().min(0).max(6),
    horaInicio: z.string().regex(HORA_REGEX, 'Formato de hora inválido (HH:mm)'),
    horaFin: z.string().regex(HORA_REGEX, 'Formato de hora inválido (HH:mm)'),
  })
  // Comparación de strings "HH:mm" con cero a la izquierda: ordena igual que
  // el tiempo real, no hace falta parsear a Date para saber cuál es anterior.
  .refine((data) => data.horaInicio < data.horaFin, {
    message: 'horaInicio debe ser anterior a horaFin',
    path: ['horaFin'],
  });
export type HorarioAtencionInput = z.infer<typeof horarioAtencionSchema>;
