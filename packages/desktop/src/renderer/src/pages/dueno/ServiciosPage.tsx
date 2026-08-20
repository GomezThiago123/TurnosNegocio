import { useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ApiError } from '@turnos/shared';
import { apiClient } from '../../api/client';

export function ServiciosPage() {
  const queryClient = useQueryClient();
  const [verInactivos, setVerInactivos] = useState(false);
  const [nombre, setNombre] = useState('');
  const [duracionMinutos, setDuracionMinutos] = useState(30);
  const [precio, setPrecio] = useState('');
  const [error, setError] = useState<string | null>(null);

  const { data: servicios, isLoading } = useQuery({
    queryKey: ['servicios', { todos: verInactivos }],
    queryFn: () => apiClient.servicios.listar(verInactivos),
  });

  const invalidarServicios = () => queryClient.invalidateQueries({ queryKey: ['servicios'] });

  const crear = useMutation({
    mutationFn: () =>
      apiClient.servicios.crear({
        nombre,
        duracionMinutos,
        precio: precio.trim() === '' ? null : Number(precio),
      }),
    onSuccess: () => {
      setNombre('');
      setDuracionMinutos(30);
      setPrecio('');
      invalidarServicios();
    },
    onError: (err) => setError(err instanceof ApiError ? err.message : 'No se pudo crear el servicio'),
  });

  const cambiarActivo = useMutation({
    mutationFn: ({ id, activo }: { id: number; activo: boolean }) =>
      activo ? apiClient.servicios.actualizar(id, { activo: true }) : apiClient.servicios.desactivar(id),
    onSuccess: invalidarServicios,
  });

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    crear.mutate();
  }

  return (
    <div>
      <h1>Servicios</h1>

      <section className="tarjeta">
        <h2>Nuevo servicio</h2>
        <form className="formulario formulario--horizontal" onSubmit={onSubmit}>
          <label>
            Nombre
            <input value={nombre} onChange={(e) => setNombre(e.target.value)} placeholder="Corte" required />
          </label>
          <label>
            Duración (min)
            <input
              type="number"
              min={5}
              step={5}
              value={duracionMinutos}
              onChange={(e) => setDuracionMinutos(Number(e.target.value))}
              required
            />
          </label>
          <label>
            Precio (opcional)
            <input type="number" min={0} value={precio} onChange={(e) => setPrecio(e.target.value)} />
          </label>
          <button className="boton" disabled={crear.isPending}>
            {crear.isPending ? 'Creando…' : 'Agregar'}
          </button>
        </form>
        {error && <p className="mensaje-error">{error}</p>}
      </section>

      <section>
        <div className="seccion__encabezado">
          <h2>Servicios existentes</h2>
          <label className="checkbox">
            <input type="checkbox" checked={verInactivos} onChange={(e) => setVerInactivos(e.target.checked)} />
            Ver inactivos
          </label>
        </div>

        {isLoading && <p className="ayuda">Cargando…</p>}

        <table className="tabla">
          <thead>
            <tr>
              <th>Nombre</th>
              <th>Duración</th>
              <th>Precio</th>
              <th>Estado</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {servicios?.map((s) => (
              <tr key={s.id}>
                <td>{s.nombre}</td>
                <td>{s.duracionMinutos} min</td>
                <td>{s.precio != null ? `$${s.precio}` : '—'}</td>
                <td>{s.activo ? 'Activo' : 'Inactivo'}</td>
                <td>
                  <button
                    className="boton boton--pequeno boton--secundario"
                    disabled={cambiarActivo.isPending}
                    onClick={() => cambiarActivo.mutate({ id: s.id, activo: !s.activo })}
                  >
                    {s.activo ? 'Desactivar' : 'Reactivar'}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </div>
  );
}
