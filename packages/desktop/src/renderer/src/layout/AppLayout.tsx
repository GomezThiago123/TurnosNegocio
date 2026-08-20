import { NavLink, Outlet } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';

/**
 * Navegación distinta según el rol: es la MISMA app (mismo bundle, mismo
 * login), pero cada rol ve solo las secciones que le corresponden. La
 * autorización real ya la hace el backend en cada endpoint — esto es
 * únicamente para no mostrar accesos a pantallas que igual rechazaría la
 * API.
 */
export function AppLayout() {
  const { usuario, logout } = useAuth();
  const esDueno = usuario?.rol === 'DUENO';

  return (
    <div className="layout">
      <aside className="layout__sidebar">
        <h1 className="layout__marca">💈 Turnos</h1>

        <nav className="layout__nav">
          {esDueno ? (
            <>
              <NavLink to="/agenda">Agenda</NavLink>
              <NavLink to="/servicios">Servicios</NavLink>
              <NavLink to="/horarios">Horarios de atención</NavLink>
              <NavLink to="/bloqueos">Bloqueos</NavLink>
            </>
          ) : (
            <>
              <NavLink to="/" end>
                Inicio
              </NavLink>
              <NavLink to="/turnos/nuevo">Sacar turno</NavLink>
              <NavLink to="/turnos/mios">Mis turnos</NavLink>
            </>
          )}
        </nav>

        <div className="layout__usuario">
          <div>
            <strong>{usuario?.nombre}</strong>
            <div className="layout__rol">{esDueno ? 'Dueña/o' : 'Cliente'}</div>
          </div>
          <button onClick={logout} className="boton boton--secundario boton--pequeno">
            Salir
          </button>
        </div>
      </aside>

      <main className="layout__contenido">
        <Outlet />
      </main>
    </div>
  );
}
