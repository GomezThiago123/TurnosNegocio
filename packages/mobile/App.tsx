import { useEffect } from 'react';
import { AppState, type AppStateStatus, Platform } from 'react-native';
import { focusManager, QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AuthProvider } from './src/auth/AuthContext';
import { RootNavigator } from './src/navigation/RootNavigator';

const queryClient = new QueryClient({
  defaultOptions: { queries: { retry: 1, staleTime: 10_000 } },
});

// TanStack Query, por defecto, refresca las queries "stale" cuando la
// VENTANA recupera el foco — un concepto propio del navegador (funciona
// solo con Vite/Electron en packages/desktop). React Native no tiene
// "ventanas": hay que conectar manualmente el estado de la app (activa/
// background) del sistema operativo a `focusManager` para tener el mismo
// comportamiento acá. Sin esto, volver a abrir la app después de sacar un
// turno desde otra plataforma no refresca la pantalla sola.
function onAppStateChange(status: AppStateStatus): void {
  if (Platform.OS !== 'web') {
    focusManager.setFocused(status === 'active');
  }
}

export default function App() {
  useEffect(() => {
    const suscripcion = AppState.addEventListener('change', onAppStateChange);
    return () => suscripcion.remove();
  }, []);

  return (
    <SafeAreaProvider>
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <RootNavigator />
        </AuthProvider>
      </QueryClientProvider>
    </SafeAreaProvider>
  );
}
