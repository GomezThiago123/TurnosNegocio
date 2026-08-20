export interface Servicio {
  id: number;
  nombre: string;
  /** Duración en minutos. Es la unidad que usa toda la lógica de disponibilidad. */
  duracionMinutos: number;
  /** Precio informativo. No hay facturación en el alcance de este proyecto. */
  precio: number | null;
  /**
   * Un servicio "inactivo" ya no se ofrece para sacar turnos nuevos, pero se
   * conserva para no romper el historial de turnos que lo referencian.
   */
  activo: boolean;
  createdAt: string; // ISO datetime
}
