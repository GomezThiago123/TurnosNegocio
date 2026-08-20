import { describe, expect, it } from 'vitest';
import type { Bloqueo } from '../types/bloqueo';
import type { DiaSemana, HorarioAtencion } from '../types/horario-atencion';
import { calcularHorariosDisponibles, validarDisponibilidad, type TurnoOcupado } from './disponibilidad';

// Se calcula dinámicamente el día de la semana de la fecha de prueba en vez
// de "hardcodearlo", para que el test no dependa de saber de memoria qué día
// cae el 24/08/2026.
const FECHA = '2026-08-24';
const DIA_SEMANA = new Date(`${FECHA}T00:00:00`).getDay() as DiaSemana;

const horarioMañanaYTarde: HorarioAtencion[] = [
  { id: 1, diaSemana: DIA_SEMANA, horaInicio: '09:00', horaFin: '13:00' },
  { id: 2, diaSemana: DIA_SEMANA, horaInicio: '16:00', horaFin: '20:00' },
];

function fecha(hora: string): Date {
  return new Date(`${FECHA}T${hora}:00`);
}

describe('validarDisponibilidad', () => {
  it('acepta un horario dentro de una franja de atención sin choques', () => {
    const resultado = validarDisponibilidad({
      inicio: fecha('10:00'),
      fin: fecha('10:30'),
      horariosDeAtencion: horarioMañanaYTarde,
      bloqueos: [],
      turnosOcupados: [],
    });
    expect(resultado).toEqual({ disponible: true });
  });

  it('rechaza un horario fuera de cualquier franja de atención', () => {
    const resultado = validarDisponibilidad({
      inicio: fecha('08:00'),
      fin: fecha('08:30'),
      horariosDeAtencion: horarioMañanaYTarde,
      bloqueos: [],
      turnosOcupados: [],
    });
    expect(resultado).toEqual({ disponible: false, motivo: 'FUERA_DE_HORARIO_DE_ATENCION' });
  });

  it('rechaza un turno que empieza dentro de una franja pero termina después (cruza el hueco del mediodía)', () => {
    // Franja de la mañana termina 13:00. Un servicio de 60' a las 12:30
    // terminaría 13:30, fuera de esa franja y sin llegar a la de la tarde.
    const resultado = validarDisponibilidad({
      inicio: fecha('12:30'),
      fin: fecha('13:30'),
      horariosDeAtencion: horarioMañanaYTarde,
      bloqueos: [],
      turnosOcupados: [],
    });
    expect(resultado).toEqual({ disponible: false, motivo: 'FUERA_DE_HORARIO_DE_ATENCION' });
  });

  it('rechaza un horario que se superpone con un bloqueo (feriado/ausencia)', () => {
    const bloqueos: Bloqueo[] = [
      { id: 1, fechaInicio: fecha('09:00').toISOString(), fechaFin: fecha('13:00').toISOString(), motivo: 'Feriado' },
    ];
    const resultado = validarDisponibilidad({
      inicio: fecha('10:00'),
      fin: fecha('10:30'),
      horariosDeAtencion: horarioMañanaYTarde,
      bloqueos,
      turnosOcupados: [],
    });
    expect(resultado).toEqual({ disponible: false, motivo: 'SUPERPUESTO_CON_BLOQUEO' });
  });

  it('rechaza un horario que se superpone con otro turno ya confirmado', () => {
    const turnosOcupados: TurnoOcupado[] = [
      { fechaInicio: fecha('10:00').toISOString(), fechaFin: fecha('10:45').toISOString() },
    ];
    const resultado = validarDisponibilidad({
      inicio: fecha('10:30'),
      fin: fecha('11:00'),
      horariosDeAtencion: horarioMañanaYTarde,
      bloqueos: [],
      turnosOcupados,
    });
    expect(resultado).toEqual({ disponible: false, motivo: 'SUPERPUESTO_CON_OTRO_TURNO' });
  });

  it('acepta un turno que arranca justo cuando termina el anterior', () => {
    const turnosOcupados: TurnoOcupado[] = [
      { fechaInicio: fecha('10:00').toISOString(), fechaFin: fecha('10:45').toISOString() },
    ];
    const resultado = validarDisponibilidad({
      inicio: fecha('10:45'),
      fin: fecha('11:15'),
      horariosDeAtencion: horarioMañanaYTarde,
      bloqueos: [],
      turnosOcupados,
    });
    expect(resultado).toEqual({ disponible: true });
  });
});

describe('calcularHorariosDisponibles', () => {
  it('genera un slot por cada paso dentro de la franja que alcanza a completar la duración del servicio', () => {
    const horario: HorarioAtencion[] = [{ id: 1, diaSemana: DIA_SEMANA, horaInicio: '09:00', horaFin: '10:00' }];

    const slots = calcularHorariosDisponibles({
      fecha: FECHA,
      duracionMinutos: 30,
      horariosDeAtencion: horario,
      bloqueos: [],
      turnosOcupados: [],
      pasoMinutos: 30,
      ahora: fecha('00:00'),
    });

    // Franja de 1 hora, servicio de 30', paso de 30' -> exactamente 2 slots: 09:00 y 09:30.
    expect(slots).toHaveLength(2);
    expect(slots[0].inicio.toISOString()).toBe(fecha('09:00').toISOString());
    expect(slots[1].inicio.toISOString()).toBe(fecha('09:30').toISOString());
  });

  it('no ofrece un slot que se superpone con un turno ya ocupado', () => {
    const horario: HorarioAtencion[] = [{ id: 1, diaSemana: DIA_SEMANA, horaInicio: '09:00', horaFin: '10:00' }];
    const turnosOcupados: TurnoOcupado[] = [
      { fechaInicio: fecha('09:30').toISOString(), fechaFin: fecha('10:00').toISOString() },
    ];

    const slots = calcularHorariosDisponibles({
      fecha: FECHA,
      duracionMinutos: 30,
      horariosDeAtencion: horario,
      bloqueos: [],
      turnosOcupados,
      pasoMinutos: 30,
      ahora: fecha('00:00'),
    });

    expect(slots).toHaveLength(1);
    expect(slots[0].inicio.toISOString()).toBe(fecha('09:00').toISOString());
  });

  it('no ofrece slots que ya pasaron respecto de "ahora"', () => {
    const horario: HorarioAtencion[] = [{ id: 1, diaSemana: DIA_SEMANA, horaInicio: '09:00', horaFin: '10:00' }];

    const slots = calcularHorariosDisponibles({
      fecha: FECHA,
      duracionMinutos: 30,
      horariosDeAtencion: horario,
      bloqueos: [],
      turnosOcupados: [],
      pasoMinutos: 30,
      ahora: fecha('09:15'), // ya pasaron las 09:00
    });

    expect(slots).toHaveLength(1);
    expect(slots[0].inicio.toISOString()).toBe(fecha('09:30').toISOString());
  });
});
