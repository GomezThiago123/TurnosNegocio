import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { apiClient } from '../api/client';
import { formatearHora, hoyISO } from '../utils/turnos';

interface Props {
  servicioId: number;
  /**
   * Override de duración: lo usa la pantalla de "reprogramar" para
   * previsualizar con la duración YA CONGELADA del turno
   * (`duracionMinutosSnapshot`), no con la duración actual del servicio.
   */
  duracionMinutos?: number;
  seleccionado?: string | null;
  onSeleccionar: (inicioISO: string) => void;
}

/**
 * Elige un día y muestra los horarios disponibles ese día para el servicio
 * indicado, consultando GET /api/disponibilidad — el mismo endpoint que ya
 * corre `calcularHorariosDisponibles()` de @turnos/shared en el backend. Se
 * reutiliza tanto en "Sacar turno" como en "Reprogramar".
 */
export function SelectorDeHorario({ servicioId, duracionMinutos, seleccionado, onSeleccionar }: Props) {
  const [fecha, setFecha] = useState(hoyISO());

  const {
    data: slots,
    isLoading,
    isError,
  } = useQuery({
    queryKey: ['disponibilidad', servicioId, fecha, duracionMinutos],
    queryFn: () => apiClient.disponibilidad.consultar(servicioId, fecha, duracionMinutos),
  });

  return (
    <div className="selector-horario">
      <label>
        Elegí un día
        <input type="date" value={fecha} min={hoyISO()} onChange={(e) => setFecha(e.target.value)} />
      </label>

      {isLoading && <p className="ayuda">Buscando horarios…</p>}
      {isError && <p className="mensaje-error">No se pudo cargar la disponibilidad.</p>}
      {!isLoading && !isError && slots?.length === 0 && <p className="ayuda">No hay horarios disponibles ese día.</p>}

      <div className="grilla-horarios">
        {slots?.map((slot) => (
          <button
            type="button"
            key={slot.inicio}
            className={`horario-btn ${seleccionado === slot.inicio ? 'horario-btn--activo' : ''}`}
            onClick={() => onSeleccionar(slot.inicio)}
          >
            {formatearHora(slot.inicio)}
          </button>
        ))}
      </div>
    </div>
  );
}
