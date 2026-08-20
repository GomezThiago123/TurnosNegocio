/** 0 = domingo … 6 = sábado (igual que `Date.prototype.getDay()` en JS). */
export type DiaSemana = 0 | 1 | 2 | 3 | 4 | 5 | 6;

/**
 * Una franja horaria recurrente semanal (ej: "lunes de 09:00 a 13:00").
 * Es una plantilla que se repite cada semana, no un evento de un día
 * concreto — para eso está `Bloqueo`.
 *
 * Puede haber varias franjas para el mismo `diaSemana` (ej. mañana y tarde).
 */
export interface HorarioAtencion {
  id: number;
  diaSemana: DiaSemana;
  /** Formato 24hs "HH:mm", ej. "09:00". */
  horaInicio: string;
  /** Formato 24hs "HH:mm", ej. "13:00". */
  horaFin: string;
}
