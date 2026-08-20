import { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { ApiError, type TurnoConDetalle } from '@turnos/shared';
import { apiClient } from '../api/client';
import { SelectorDeHorario } from './SelectorDeHorario';

interface Props {
  turno: TurnoConDetalle;
  onCancelar: () => void;
  onConfirmado: () => void;
}

/**
 * Panel de reprogramación reutilizado tanto en "Mis turnos" (cliente, sobre
 * su propio turno) como en la Agenda (dueño, sobre cualquier turno) — la
 * única diferencia entre ambos casos la resuelve el backend según el rol.
 */
export function ReprogramarPanel({ turno, onCancelar, onConfirmado }: Props) {
  const [inicioElegido, setInicioElegido] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const reprogramar = useMutation({
    mutationFn: () => apiClient.turnos.reprogramar(turno.id, { fechaInicio: inicioElegido! }),
    onSuccess: onConfirmado,
    onError: (err) => setError(err instanceof ApiError ? err.message : 'No se pudo reprogramar el turno'),
  });

  return (
    <div className="panel-reprogramar">
      <SelectorDeHorario
        servicioId={turno.servicioId}
        duracionMinutos={turno.duracionMinutosSnapshot}
        seleccionado={inicioElegido}
        onSeleccionar={(inicio) => {
          setInicioElegido(inicio);
          setError(null);
        }}
      />

      {error && <p className="mensaje-error">{error}</p>}

      <div className="turno-card__acciones">
        <button
          className="boton boton--pequeno"
          disabled={!inicioElegido || reprogramar.isPending}
          onClick={() => reprogramar.mutate()}
        >
          {reprogramar.isPending ? 'Guardando…' : 'Confirmar nuevo horario'}
        </button>
        <button className="boton boton--pequeno boton--secundario" onClick={onCancelar}>
          Volver
        </button>
      </div>
    </div>
  );
}
