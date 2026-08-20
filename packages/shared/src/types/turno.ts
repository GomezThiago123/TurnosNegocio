import type { Servicio } from './servicio';
import type { Usuario } from './usuario';

export type EstadoTurno = 'CONFIRMADO' | 'CANCELADO' | 'COMPLETADO';

export interface Turno {
  id: number;
  clienteId: number;
  servicioId: number;
  fechaInicio: string; // ISO datetime
  /**
   * Se persiste explícitamente (no se recalcula siempre desde el servicio)
   * para poder validar superposición con una sola consulta SQL. Ver
   * decisión (a) en docs/MODELO_DE_DATOS.md.
   */
  fechaFin: string; // ISO datetime
  /**
   * "Foto" de la duración/precio del servicio al momento de sacar el turno,
   * para que editar el servicio después no altere turnos ya reservados. Ver
   * decisión (b) en docs/MODELO_DE_DATOS.md.
   */
  duracionMinutosSnapshot: number;
  precioSnapshot: number | null;
  /** Ver decisión (c) en docs/MODELO_DE_DATOS.md: se usa estado en vez de borrar. */
  estado: EstadoTurno;
  canceladoPorId: number | null;
  createdAt: string;
  updatedAt: string;
}

/**
 * Versión "expandida" que devuelve el backend en listados (agenda,
 * historial), con los datos de cliente y servicio embebidos para que el
 * frontend no tenga que pedirlos aparte.
 */
export interface TurnoConDetalle extends Turno {
  cliente: Pick<Usuario, 'id' | 'nombre' | 'email'>;
  servicio: Pick<Servicio, 'id' | 'nombre' | 'duracionMinutos' | 'precio'>;
}
