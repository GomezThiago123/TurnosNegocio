import { crearApiClient } from '@turnos/shared';

export const TOKEN_STORAGE_KEY = 'turnos_token';

const baseUrl = import.meta.env.VITE_API_URL ?? 'http://localhost:3001';

/**
 * Instancia concreta del cliente compartido, con la estrategia de storage
 * de token que le corresponde a esta plataforma (localStorage, porque acá
 * el renderer de Electron es, ni más ni menos, un navegador). La app de
 * mobile instancia el mismo `crearApiClient` con SecureStore en su lugar.
 */
export const apiClient = crearApiClient({
  baseUrl,
  obtenerToken: () => localStorage.getItem(TOKEN_STORAGE_KEY),
});
