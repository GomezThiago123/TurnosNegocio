import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { HashRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from './auth/AuthContext';
import { ProtectedRoute } from './components/ProtectedRoute';
import { AppLayout } from './layout/AppLayout';
import { ClienteHomePage } from './pages/cliente/ClienteHomePage';
import { MisTurnosPage } from './pages/cliente/MisTurnosPage';
import { NuevoTurnoPage } from './pages/cliente/NuevoTurnoPage';
import { AgendaPage } from './pages/dueno/AgendaPage';
import { BloqueosPage } from './pages/dueno/BloqueosPage';
import { HorariosPage } from './pages/dueno/HorariosPage';
import { ServiciosPage } from './pages/dueno/ServiciosPage';
import { LoginPage } from './pages/LoginPage';
import { RegisterPage } from './pages/RegisterPage';

const queryClient = new QueryClient({
  defaultOptions: { queries: { retry: 1, staleTime: 10_000 } },
});

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        {/* HashRouter (no BrowserRouter): la app empaquetada se carga con
            `loadFile` sobre el protocolo file://, donde no hay un servidor
            que resuelva rutas "reales" al navegar o refrescar. HashRouter
            mantiene toda la ruta en el fragmento (después del #), que nunca
            dispara una nueva carga de archivo. */}
        <HashRouter>
          <Routes>
            <Route path="/login" element={<LoginPage />} />
            <Route path="/registro" element={<RegisterPage />} />

            <Route element={<ProtectedRoute />}>
              <Route element={<AppLayout />}>
                <Route index element={<Inicio />} />
                <Route path="turnos/nuevo" element={<NuevoTurnoPage />} />
                <Route path="turnos/mios" element={<MisTurnosPage />} />
                <Route path="agenda" element={<AgendaPage />} />
                <Route path="servicios" element={<ServiciosPage />} />
                <Route path="horarios" element={<HorariosPage />} />
                <Route path="bloqueos" element={<BloqueosPage />} />
              </Route>
            </Route>

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </HashRouter>
      </AuthProvider>
    </QueryClientProvider>
  );
}

/** La ruta "/" difiere según el rol: el dueño arranca en la agenda, el cliente en su resumen. */
function Inicio() {
  const { usuario } = useAuth();
  return usuario?.rol === 'DUENO' ? <Navigate to="/agenda" replace /> : <ClienteHomePage />;
}
