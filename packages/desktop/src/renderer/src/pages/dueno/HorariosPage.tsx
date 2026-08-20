import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ApiError, type DiaSemana, type HorarioAtencionInput } from '@turnos/shared';
import { apiClient } from '../../api/client';

const NOMBRES_DIA = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];

// Cada franja necesita una key estable para React mientras se edita en el
// cliente — no existe todavía en la base (se manda el array completo recién
// al guardar), así que no hay un id de servidor que usar.
interface FranjaEditable extends HorarioAtencionInput {
  clave: string;
}

export function HorariosPage() {
  const queryClient = useQueryClient();
  const [franjas, setFranjas] = useState<FranjaEditable[]>([]);
  const [mensaje, setMensaje] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const { data: horarios, isLoading } = useQuery({
    queryKey: ['horarios-atencion'],
    queryFn: () => apiClient.horarios.listar(),
  });

  useEffect(() => {
    if (horarios) {
      setFranjas(horarios.map((h) => ({ ...h, clave: crypto.randomUUID() })));
    }
  }, [horarios]);

  const guardar = useMutation({
    mutationFn: () =>
      apiClient.horarios.reemplazar(
        franjas.map(({ diaSemana, horaInicio, horaFin }) => ({ diaSemana, horaInicio, horaFin }))
      ),
    onSuccess: () => {
      setMensaje('Horarios guardados.');
      setError(null);
      queryClient.invalidateQueries({ queryKey: ['horarios-atencion'] });
    },
    onError: (err) => {
      setError(err instanceof ApiError ? err.message : 'No se pudieron guardar los horarios');
      setMensaje(null);
    },
  });

  function agregarFranja(diaSemana: DiaSemana) {
    setFranjas((prev) => [...prev, { clave: crypto.randomUUID(), diaSemana, horaInicio: '09:00', horaFin: '13:00' }]);
    setMensaje(null);
  }

  function actualizarFranja(clave: string, cambios: Partial<HorarioAtencionInput>) {
    setFranjas((prev) => prev.map((f) => (f.clave === clave ? { ...f, ...cambios } : f)));
    setMensaje(null);
  }

  function eliminarFranja(clave: string) {
    setFranjas((prev) => prev.filter((f) => f.clave !== clave));
    setMensaje(null);
  }

  if (isLoading) return <p className="ayuda">Cargando…</p>;

  return (
    <div>
      <h1>Horarios de atención</h1>
      <p className="ayuda">
        Definí las franjas horarias en las que se atiende cada día. Se puede agregar más de una franja por
        día (por ejemplo, mañana y tarde con un corte al mediodía).
      </p>

      {NOMBRES_DIA.map((nombre, diaSemana) => (
        <section key={diaSemana} className="tarjeta">
          <div className="seccion__encabezado">
            <h2>{nombre}</h2>
            <button className="boton boton--pequeno" onClick={() => agregarFranja(diaSemana as DiaSemana)}>
              + Franja
            </button>
          </div>

          {franjas.filter((f) => f.diaSemana === diaSemana).length === 0 && <p className="ayuda">Cerrado.</p>}

          {franjas
            .filter((f) => f.diaSemana === diaSemana)
            .map((f) => (
              <div key={f.clave} className="franja-horario">
                <input
                  type="time"
                  value={f.horaInicio}
                  onChange={(e) => actualizarFranja(f.clave, { horaInicio: e.target.value })}
                />
                <span>a</span>
                <input
                  type="time"
                  value={f.horaFin}
                  onChange={(e) => actualizarFranja(f.clave, { horaFin: e.target.value })}
                />
                <button className="boton boton--pequeno boton--peligro" onClick={() => eliminarFranja(f.clave)}>
                  Quitar
                </button>
              </div>
            ))}
        </section>
      ))}

      {error && <p className="mensaje-error">{error}</p>}
      {mensaje && <p className="mensaje-ok">{mensaje}</p>}

      <button className="boton" disabled={guardar.isPending} onClick={() => guardar.mutate()}>
        {guardar.isPending ? 'Guardando…' : 'Guardar horarios'}
      </button>
    </div>
  );
}
