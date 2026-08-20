import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ApiError, type Servicio } from '@turnos/shared';
import { apiClient } from '../../api/client';
import { SelectorDeHorario } from '../../components/SelectorDeHorario';
import { formatearFechaHora } from '../../utils/turnos';

/**
 * El flujo de "sacar turno" cubre, en un solo lugar, tres requisitos del
 * enunciado: ver servicios disponibles con su duración (paso 1), ver
 * horarios disponibles según el servicio elegido (paso 2) y sacar el turno
 * (paso 3).
 */
export function NuevoTurnoPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [servicio, setServicio] = useState<Servicio | null>(null);
  const [inicioElegido, setInicioElegido] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const { data: servicios, isLoading } = useQuery({
    queryKey: ['servicios'],
    queryFn: () => apiClient.servicios.listar(),
  });

  const crearTurno = useMutation({
    mutationFn: () => apiClient.turnos.crear({ servicioId: servicio!.id, fechaInicio: inicioElegido! }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['mis-turnos'] });
      navigate('/turnos/mios');
    },
    onError: (err) => setError(err instanceof ApiError ? err.message : 'No se pudo sacar el turno'),
  });

  return (
    <div>
      <h1>Sacar un turno</h1>

      <section className="tarjeta">
        <h2>1. Elegí un servicio</h2>
        {isLoading && <p className="ayuda">Cargando servicios…</p>}
        <div className="grilla-servicios">
          {servicios?.map((s) => (
            <button
              type="button"
              key={s.id}
              className={`servicio-card ${servicio?.id === s.id ? 'servicio-card--activo' : ''}`}
              onClick={() => {
                setServicio(s);
                setInicioElegido(null);
                setError(null);
              }}
            >
              <strong>{s.nombre}</strong>
              <span>{s.duracionMinutos} min</span>
              {s.precio != null && <span>${s.precio}</span>}
            </button>
          ))}
        </div>
      </section>

      {servicio && (
        <section className="tarjeta">
          <h2>2. Elegí día y horario</h2>
          <SelectorDeHorario
            servicioId={servicio.id}
            seleccionado={inicioElegido}
            onSeleccionar={(inicio) => {
              setInicioElegido(inicio);
              setError(null);
            }}
          />
        </section>
      )}

      {servicio && inicioElegido && (
        <section className="tarjeta">
          <h2>3. Confirmar</h2>
          <p>
            <strong>{servicio.nombre}</strong> — {formatearFechaHora(inicioElegido)}
          </p>
          {error && <p className="mensaje-error">{error}</p>}
          <button className="boton" disabled={crearTurno.isPending} onClick={() => crearTurno.mutate()}>
            {crearTurno.isPending ? 'Confirmando…' : 'Confirmar turno'}
          </button>
        </section>
      )}
    </div>
  );
}
