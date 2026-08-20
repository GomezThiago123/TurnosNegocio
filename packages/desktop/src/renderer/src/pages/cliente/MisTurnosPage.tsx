import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '../../api/client';
import { ReprogramarPanel } from '../../components/ReprogramarPanel';
import { TurnoCard } from '../../components/TurnoCard';

export function MisTurnosPage() {
  const queryClient = useQueryClient();
  const [reprogramando, setReprogramando] = useState<number | null>(null);

  const { data: turnos, isLoading } = useQuery({
    queryKey: ['mis-turnos'],
    queryFn: () => apiClient.turnos.misTurnos(),
  });

  const cancelar = useMutation({
    mutationFn: (id: number) => apiClient.turnos.cancelar(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['mis-turnos'] }),
  });

  if (isLoading) return <p className="ayuda">Cargando…</p>;

  // El backend devuelve todos los turnos sin separar "próximo" de
  // "historial" (ver comentario en turnos.controller.ts): esa separación se
  // hace acá, con los datos ya en memoria.
  const ahora = new Date();
  const proximos = (turnos ?? [])
    .filter((t) => t.estado === 'CONFIRMADO' && new Date(t.fechaInicio) > ahora)
    .sort((a, b) => new Date(a.fechaInicio).getTime() - new Date(b.fechaInicio).getTime());
  const idsProximos = new Set(proximos.map((t) => t.id));
  const historial = (turnos ?? [])
    .filter((t) => !idsProximos.has(t.id))
    .sort((a, b) => new Date(b.fechaInicio).getTime() - new Date(a.fechaInicio).getTime());

  return (
    <div>
      <h1>Mis turnos</h1>

      <section>
        <h2>Próximos</h2>
        {proximos.length === 0 && <p className="ayuda">No tenés turnos próximos.</p>}
        {proximos.map((turno) => (
          <TurnoCard
            key={turno.id}
            turno={turno}
            acciones={
              reprogramando === turno.id ? undefined : (
                <>
                  <button className="boton boton--pequeno" onClick={() => setReprogramando(turno.id)}>
                    Reprogramar
                  </button>
                  <button
                    className="boton boton--pequeno boton--peligro"
                    disabled={cancelar.isPending}
                    onClick={() => {
                      if (confirm('¿Cancelar este turno?')) cancelar.mutate(turno.id);
                    }}
                  >
                    Cancelar
                  </button>
                </>
              )
            }
          >
            {reprogramando === turno.id && (
              <ReprogramarPanel
                turno={turno}
                onCancelar={() => setReprogramando(null)}
                onConfirmado={() => {
                  setReprogramando(null);
                  queryClient.invalidateQueries({ queryKey: ['mis-turnos'] });
                }}
              />
            )}
          </TurnoCard>
        ))}
      </section>

      <section>
        <h2>Historial</h2>
        {historial.length === 0 && <p className="ayuda">Todavía no tenés turnos anteriores.</p>}
        {historial.map((turno) => (
          <TurnoCard key={turno.id} turno={turno} />
        ))}
      </section>
    </div>
  );
}
