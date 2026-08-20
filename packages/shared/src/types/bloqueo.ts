/**
 * Excepción puntual al horario de atención habitual (feriado, ausencia,
 * cierre temprano un día concreto). A diferencia de `HorarioAtencion`, que es
 * una regla recurrente, un `Bloqueo` es un rango de fecha/hora específico.
 */
export interface Bloqueo {
  id: number;
  fechaInicio: string; // ISO datetime
  fechaFin: string; // ISO datetime
  motivo: string | null;
}
