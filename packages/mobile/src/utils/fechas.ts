import { aFechaISO } from './turnos';

/** Medianoche local del día que contiene a `fecha`. */
export function inicioDelDia(fecha: Date): Date {
  return new Date(`${aFechaISO(fecha)}T00:00:00`);
}

/** Último instante local del día que contiene a `fecha`. */
export function finDelDia(fecha: Date): Date {
  return new Date(`${aFechaISO(fecha)}T23:59:59.999`);
}

/** Lunes (00:00 local) de la semana que contiene a `fecha`. */
export function inicioDeSemana(fecha: Date): Date {
  const dia = inicioDelDia(fecha);
  const diaSemana = dia.getDay(); // 0 = domingo
  const diasHastaLunes = diaSemana === 0 ? -6 : 1 - diaSemana;
  dia.setDate(dia.getDate() + diasHastaLunes);
  return dia;
}

/** Domingo (23:59:59 local) de la semana que contiene a `fecha`. */
export function finDeSemana(fecha: Date): Date {
  const fin = inicioDeSemana(fecha);
  fin.setDate(fin.getDate() + 6);
  fin.setHours(23, 59, 59, 999);
  return fin;
}
