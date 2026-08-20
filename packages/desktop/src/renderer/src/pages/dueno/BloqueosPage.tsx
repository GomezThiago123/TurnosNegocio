import { useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ApiError } from '@turnos/shared';
import { apiClient } from '../../api/client';
import { hoyISO } from '../../utils/turnos';

function combinarFechaYHora(fecha: string, hora: string): string {
  return new Date(`${fecha}T${hora}:00`).toISOString();
}

export function BloqueosPage() {
  const queryClient = useQueryClient();
  const [fecha, setFecha] = useState(hoyISO());
  const [horaInicio, setHoraInicio] = useState('00:00');
  const [horaFin, setHoraFin] = useState('23:59');
  const [motivo, setMotivo] = useState('');
  const [error, setError] = useState<string | null>(null);

  const { data: bloqueos, isLoading } = useQuery({
    queryKey: ['bloqueos'],
    queryFn: () => apiClient.bloqueos.listar(),
  });

  const invalidarBloqueos = () => queryClient.invalidateQueries({ queryKey: ['bloqueos'] });

  const crear = useMutation({
    mutationFn: () =>
      apiClient.bloqueos.crear({
        fechaInicio: combinarFechaYHora(fecha, horaInicio),
        fechaFin: combinarFechaYHora(fecha, horaFin),
        motivo: motivo.trim() === '' ? null : motivo,
      }),
    onSuccess: () => {
      setMotivo('');
      invalidarBloqueos();
    },
    onError: (err) => setError(err instanceof ApiError ? err.message : 'No se pudo crear el bloqueo'),
  });

  const eliminar = useMutation({
    mutationFn: (id: number) => apiClient.bloqueos.eliminar(id),
    onSuccess: invalidarBloqueos,
  });

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    crear.mutate();
  }

  return (
    <div>
      <h1>Bloqueos</h1>
      <p className="ayuda">Feriados, ausencias o cierres puntuales — no aparecen como horario disponible.</p>

      <section className="tarjeta">
        <h2>Nuevo bloqueo</h2>
        <form className="formulario formulario--horizontal" onSubmit={onSubmit}>
          <label>
            Fecha
            <input type="date" value={fecha} onChange={(e) => setFecha(e.target.value)} required />
          </label>
          <label>
            Desde
            <input type="time" value={horaInicio} onChange={(e) => setHoraInicio(e.target.value)} required />
          </label>
          <label>
            Hasta
            <input type="time" value={horaFin} onChange={(e) => setHoraFin(e.target.value)} required />
          </label>
          <label>
            Motivo (opcional)
            <input value={motivo} onChange={(e) => setMotivo(e.target.value)} placeholder="Feriado, vacaciones…" />
          </label>
          <button className="boton" disabled={crear.isPending}>
            {crear.isPending ? 'Guardando…' : 'Bloquear'}
          </button>
        </form>
        {error && <p className="mensaje-error">{error}</p>}
      </section>

      <section>
        <h2>Bloqueos vigentes</h2>
        {isLoading && <p className="ayuda">Cargando…</p>}
        {!isLoading && bloqueos?.length === 0 && <p className="ayuda">No hay bloqueos cargados.</p>}
        <ul className="lista-bloqueos">
          {bloqueos?.map((b) => (
            <li key={b.id}>
              <span>
                {new Date(b.fechaInicio).toLocaleString('es-AR')} → {new Date(b.fechaFin).toLocaleString('es-AR')}
                {b.motivo && ` · ${b.motivo}`}
              </span>
              <button
                className="boton boton--pequeno boton--peligro"
                disabled={eliminar.isPending}
                onClick={() => eliminar.mutate(b.id)}
              >
                Eliminar
              </button>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
