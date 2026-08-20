import type { TurnoConDetalle } from '@turnos/shared';

/** El primer turno CONFIRMADO cuyo inicio todavía no llegó, o undefined. */
export function obtenerProximoTurno(turnos: TurnoConDetalle[]): TurnoConDetalle | undefined {
  const ahora = new Date();
  return [...turnos]
    .filter((t) => t.estado === 'CONFIRMADO' && new Date(t.fechaInicio) > ahora)
    .sort((a, b) => new Date(a.fechaInicio).getTime() - new Date(b.fechaInicio).getTime())[0];
}

export function formatearFechaHora(iso: string): string {
  return new Date(iso).toLocaleString('es-AR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatearHora(iso: string): string {
  return new Date(iso).toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit' });
}

export function formatearFecha(fecha: Date): string {
  return fecha.toLocaleDateString('es-AR', { weekday: 'short', day: 'numeric', month: 'short' });
}

/** "YYYY-MM-DD" en horario LOCAL (evita el corrimiento de un día que da `toISOString()` cerca de medianoche). */
export function aFechaISO(fecha: Date): string {
  const offset = fecha.getTimezoneOffset();
  return new Date(fecha.getTime() - offset * 60_000).toISOString().slice(0, 10);
}
