import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { apiClient } from '../../api/client';
import { useAuth } from '../../auth/AuthContext';
import { TurnoCard } from '../../components/TurnoCard';
import { obtenerProximoTurno } from '../../utils/turnos';

export function ClienteHomePage() {
  const { usuario } = useAuth();
  const { data: turnos, isLoading } = useQuery({
    queryKey: ['mis-turnos'],
    queryFn: () => apiClient.turnos.misTurnos(),
  });

  const proximo = turnos ? obtenerProximoTurno(turnos) : undefined;

  return (
    <div>
      <h1>Hola, {usuario?.nombre.split(' ')[0]} 👋</h1>

      <section className="tarjeta">
        <h2>Tu próximo turno</h2>
        {isLoading && <p className="ayuda">Cargando…</p>}
        {!isLoading && !proximo && <p className="ayuda">No tenés turnos próximos.</p>}
        {proximo && <TurnoCard turno={proximo} />}
      </section>

      <div className="acciones-rapidas">
        <Link to="/turnos/nuevo" className="boton">
          Sacar un turno
        </Link>
        <Link to="/turnos/mios" className="boton boton--secundario">
          Ver mis turnos
        </Link>
      </div>
    </div>
  );
}
