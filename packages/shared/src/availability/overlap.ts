export interface Intervalo {
  inicio: Date;
  fin: Date;
}

/**
 * Determina si dos intervalos de tiempo se superponen.
 *
 * Los intervalos son semiabiertos [inicio, fin): el instante `fin` no forma
 * parte del intervalo. Así, un turno que termina a las 10:00 NO se considera
 * superpuesto con uno que arranca a las 10:00 — es el comportamiento que se
 * espera de una agenda (el horario "10:00" queda libre apenas termina el
 * turno anterior).
 */
export function seSuperponen(a: Intervalo, b: Intervalo): boolean {
  return a.inicio < b.fin && b.inicio < a.fin;
}
