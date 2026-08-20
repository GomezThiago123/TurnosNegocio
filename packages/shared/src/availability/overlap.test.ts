import { describe, expect, it } from 'vitest';
import { seSuperponen } from './overlap';

describe('seSuperponen', () => {
  it('detecta dos intervalos que se cruzan', () => {
    const a = { inicio: new Date('2026-08-24T10:00:00'), fin: new Date('2026-08-24T11:00:00') };
    const b = { inicio: new Date('2026-08-24T10:30:00'), fin: new Date('2026-08-24T11:30:00') };
    expect(seSuperponen(a, b)).toBe(true);
    expect(seSuperponen(b, a)).toBe(true); // simétrico
  });

  it('NO considera superpuestos dos turnos consecutivos (uno termina cuando el otro arranca)', () => {
    const a = { inicio: new Date('2026-08-24T10:00:00'), fin: new Date('2026-08-24T11:00:00') };
    const b = { inicio: new Date('2026-08-24T11:00:00'), fin: new Date('2026-08-24T12:00:00') };
    expect(seSuperponen(a, b)).toBe(false);
  });

  it('detecta un intervalo totalmente contenido dentro de otro', () => {
    const a = { inicio: new Date('2026-08-24T09:00:00'), fin: new Date('2026-08-24T18:00:00') };
    const b = { inicio: new Date('2026-08-24T10:00:00'), fin: new Date('2026-08-24T10:30:00') };
    expect(seSuperponen(a, b)).toBe(true);
  });

  it('no considera superpuestos intervalos sin relación', () => {
    const a = { inicio: new Date('2026-08-24T09:00:00'), fin: new Date('2026-08-24T10:00:00') };
    const b = { inicio: new Date('2026-08-24T14:00:00'), fin: new Date('2026-08-24T15:00:00') };
    expect(seSuperponen(a, b)).toBe(false);
  });
});
