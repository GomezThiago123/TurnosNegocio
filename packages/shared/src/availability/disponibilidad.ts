import type { Bloqueo } from '../types/bloqueo';
import type { HorarioAtencion } from '../types/horario-atencion';
import { seSuperponen, type Intervalo } from './overlap';

/**
 * Lo mínimo que hace falta de un turno existente para chequear
 * superposición. Se recibe así (en vez del tipo `Turno` completo) para que
 * quien llama a estas funciones no tenga que armar objetos completos — y
 * para dejar explícito que acá solo importan las fechas.
 *
 * IMPORTANTE: quien arma este array es responsable de:
 *  - filtrar solo turnos en estado CONFIRMADO (un turno CANCELADO no ocupa
 *    horario),
 *  - excluir el propio turno cuando se está reprogramando uno existente.
 */
export interface TurnoOcupado {
  fechaInicio: string; // ISO datetime
  fechaFin: string; // ISO datetime
}

export type MotivoNoDisponible =
  | 'FUERA_DE_HORARIO_DE_ATENCION'
  | 'SUPERPUESTO_CON_BLOQUEO'
  | 'SUPERPUESTO_CON_OTRO_TURNO';

export interface ResultadoValidacion {
  disponible: boolean;
  motivo?: MotivoNoDisponible;
}

export interface ValidarDisponibilidadParams {
  inicio: Date;
  fin: Date;
  horariosDeAtencion: HorarioAtencion[];
  bloqueos: Bloqueo[];
  turnosOcupados: TurnoOcupado[];
}

/**
 * La función AUTORITATIVA: decide si el rango [inicio, fin) se puede
 * reservar. El backend la llama siempre antes de crear o reprogramar un
 * turno — es la única fuente de verdad de "qué es válido".
 *
 * Chequea, en orden:
 *  1. Que el rango completo entre dentro de una franja de horario de
 *     atención de ese día de la semana (no alcanza con que el INICIO esté
 *     dentro del horario: si el horario es 9-13 y 16-20, un servicio de 60
 *     minutos a las 12:30 terminaría a las 13:30, fuera de esa franja, y no
 *     hay que ofrecerlo aunque haya "hueco" hasta las 16).
 *  2. Que no se superponga con ningún bloqueo (feriado, ausencia).
 *  3. Que no se superponga con ningún otro turno ya confirmado.
 */
export function validarDisponibilidad(params: ValidarDisponibilidadParams): ResultadoValidacion {
  const { inicio, fin, horariosDeAtencion, bloqueos, turnosOcupados } = params;

  const diaSemana = inicio.getDay();
  const fechaISO = formatearFechaLocal(inicio);

  const dentroDeAlgunaFranja = horariosDeAtencion
    .filter((franja) => franja.diaSemana === diaSemana)
    .some((franja) => {
      const inicioFranja = combinarFechaYHora(fechaISO, franja.horaInicio);
      const finFranja = combinarFechaYHora(fechaISO, franja.horaFin);
      return inicio >= inicioFranja && fin <= finFranja;
    });

  if (!dentroDeAlgunaFranja) {
    return { disponible: false, motivo: 'FUERA_DE_HORARIO_DE_ATENCION' };
  }

  const candidato: Intervalo = { inicio, fin };

  const chocaConBloqueo = bloqueos.some((bloqueo) =>
    seSuperponen(candidato, { inicio: new Date(bloqueo.fechaInicio), fin: new Date(bloqueo.fechaFin) })
  );
  if (chocaConBloqueo) {
    return { disponible: false, motivo: 'SUPERPUESTO_CON_BLOQUEO' };
  }

  const chocaConTurno = turnosOcupados.some((turno) =>
    seSuperponen(candidato, { inicio: new Date(turno.fechaInicio), fin: new Date(turno.fechaFin) })
  );
  if (chocaConTurno) {
    return { disponible: false, motivo: 'SUPERPUESTO_CON_OTRO_TURNO' };
  }

  return { disponible: true };
}

export interface SlotDisponible {
  inicio: Date;
  fin: Date;
}

export interface CalcularHorariosDisponiblesParams {
  /** Día a calcular, formato "YYYY-MM-DD". */
  fecha: string;
  /** Duración del servicio elegido, en minutos. */
  duracionMinutos: number;
  horariosDeAtencion: HorarioAtencion[];
  bloqueos: Bloqueo[];
  turnosOcupados: TurnoOcupado[];
  /** Cada cuántos minutos se ofrece un horario de inicio candidato. Default 15. */
  pasoMinutos?: number;
  /** Instante actual — inyectable para tests; por defecto `new Date()`. */
  ahora?: Date;
}

const PASO_MINUTOS_POR_DEFECTO = 15;

/**
 * Arma la lista de horarios de inicio disponibles para un día y un servicio
 * dado. Recorre cada franja de atención del día en pasos de `pasoMinutos` y,
 * para cada candidato, reutiliza `validarDisponibilidad` — la MISMA función
 * que usa el backend para aceptar o rechazar una reserva. Así es imposible
 * que el frontend "ofrezca" un horario que el backend después rechace: si
 * hay que cambiar una regla de disponibilidad, se cambia en un solo lugar.
 */
export function calcularHorariosDisponibles(
  params: CalcularHorariosDisponiblesParams
): SlotDisponible[] {
  const {
    fecha,
    duracionMinutos,
    horariosDeAtencion,
    bloqueos,
    turnosOcupados,
    pasoMinutos = PASO_MINUTOS_POR_DEFECTO,
    ahora = new Date(),
  } = params;

  const diaSemana = combinarFechaYHora(fecha, '00:00').getDay();
  const franjasDelDia = horariosDeAtencion.filter((franja) => franja.diaSemana === diaSemana);

  const slots: SlotDisponible[] = [];

  for (const franja of franjasDelDia) {
    const inicioFranja = combinarFechaYHora(fecha, franja.horaInicio);
    const finFranja = combinarFechaYHora(fecha, franja.horaFin);

    for (
      let inicio = inicioFranja;
      sumarMinutos(inicio, duracionMinutos) <= finFranja;
      inicio = sumarMinutos(inicio, pasoMinutos)
    ) {
      if (inicio < ahora) continue; // no ofrecer horarios que ya pasaron

      const fin = sumarMinutos(inicio, duracionMinutos);
      const resultado = validarDisponibilidad({
        inicio,
        fin,
        horariosDeAtencion,
        bloqueos,
        turnosOcupados,
      });

      if (resultado.disponible) {
        slots.push({ inicio, fin });
      }
    }
  }

  return slots;
}

/**
 * Combina una fecha "YYYY-MM-DD" con una hora "HH:mm" en un `Date`.
 *
 * Se arma el string sin sufijo de zona horaria (sin "Z") a propósito: el
 * estándar ECMA-262 dice que un datetime ISO SIN zona horaria se interpreta
 * en hora LOCAL del motor que lo ejecuta. Como se asume que backend y
 * frontends corren en la misma zona horaria (ver docs/ARQUITECTURA.md —
 * este TP no contempla soporte multi-timezone), esto alcanza para que todas
 * las comparaciones de fechas sean consistentes.
 */
function combinarFechaYHora(fechaISO: string, horaHHmm: string): Date {
  return new Date(`${fechaISO}T${horaHHmm}:00`);
}

function sumarMinutos(fecha: Date, minutos: number): Date {
  return new Date(fecha.getTime() + minutos * 60_000);
}

function formatearFechaLocal(fecha: Date): string {
  const anio = fecha.getFullYear();
  const mes = String(fecha.getMonth() + 1).padStart(2, '0');
  const dia = String(fecha.getDate()).padStart(2, '0');
  return `${anio}-${mes}-${dia}`;
}
