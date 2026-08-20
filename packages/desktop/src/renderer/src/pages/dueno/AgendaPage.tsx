import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '../../api/client';
import { ReprogramarPanel } from '../../components/ReprogramarPanel';
import { TurnoCard } from '../../components/TurnoCard';
import { finDeSemana, finDelDia, inicioDeSemana, inicioDelDia } from '../../utils/fechas';
import { hoyISO } from '../../utils/turnos';

type Vista = 'dia' | 'semana';

export function AgendaPage() {
  const queryClient = useQueryClient();
  const [vista, setVista] = useState<Vista>('dia');
  const [fecha, setFecha] = useState(hoyISO());
  const [reprogramando, setReprogramando] = useState<number | null>(null);

  const desde = vista === 'dia' ? inicioDelDia(fecha) : inicioDeSemana(fecha);
  const hasta = vista === 'dia' ? finDelDia(fecha) : finDeSemana(fecha);

  const { data: turnos, isLoading } = useQuery({
    queryKey: ['agenda', desde.toISOString(), hasta.toISOString()],
    queryFn: () => apiClient.turnos.agenda(desde.toISOString(), hasta.toISOString()),
  });

  const invalidarAgenda = () => queryClient.invalidateQueries({ queryKey: ['agenda'] });

  const cancelar = useMutation({
    mutationFn: (id: number) => apiClient.turnos.cancelar(id),
    onSuccess: invalidarAgenda,
  });

  const turnosOrdenados = [...(turnos ?? [])].sort(
    (a, b) => new Date(a.fechaInicio).getTime() - new Date(b.fechaInicio).getTime()
  );

  return (
    <div>
      <h1>Agenda</h1>

      <div className="agenda__controles">
        <div className="segmentado">
          <button className={vista === 'dia' ? 'activo' : ''} onClick={() => setVista('dia')}>
            Día
          </button>
          <button className={vista === 'semana' ? 'activo' : ''} onClick={() => setVista('semana')}>
            Semana
          </button>
        </div>
        <input type="date" value={fecha} onChange={(e) => setFecha(e.target.value)} />
      </div>

      {isLoading && <p className="ayuda">Cargando…</p>}
      {!isLoading && turnosOrdenados.length === 0 && <p className="ayuda">No hay turnos en este rango.</p>}

      {turnosOrdenados.map((turno) => (
        <TurnoCard
          key={turno.id}
          turno={turno}
          mostrarCliente
          acciones={
            turno.estado === 'CONFIRMADO' && reprogramando !== turno.id ? (
              <>
                <button className="boton boton--pequeno" onClick={() => setReprogramando(turno.id)}>
                  Reprogramar
                </button>
                <button
                  className="boton boton--pequeno boton--peligro"
                  disabled={cancelar.isPending}
                  onClick={() => {
                    if (confirm(`¿Cancelar el turno de ${turno.cliente.nombre}?`)) cancelar.mutate(turno.id);
                  }}
                >
                  Cancelar
                </button>
              </>
            ) : undefined
          }
        >
          {reprogramando === turno.id && (
            <ReprogramarPanel
              turno={turno}
              onCancelar={() => setReprogramando(null)}
              onConfirmado={() => {
                setReprogramando(null);
                invalidarAgenda();
              }}
            />
          )}
        </TurnoCard>
      ))}
    </div>
  );
}
