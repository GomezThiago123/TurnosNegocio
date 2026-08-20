import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';

/**
 * Envoltorio de rutas que exige sesión iniciada. `cargando` cubre la
 * ventana de tiempo en la que se está validando un token guardado de una
 * sesión anterior — sin ese chequeo, se vería un flash hacia /login antes
 * de confirmar que el token seguía siendo válido.
 */
export function ProtectedRoute() {
  const { usuario, cargando } = useAuth();

  if (cargando) return <div className="pantalla-centrada">Cargando…</div>;
  if (!usuario) return <Navigate to="/login" replace />;

  return <Outlet />;
}
