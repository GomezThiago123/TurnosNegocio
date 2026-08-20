import * as SecureStore from 'expo-secure-store';
import { crearApiClient } from '@turnos/shared';

const TOKEN_KEY = 'turnos_token';

// En un celular real, "localhost" es el propio celular, no la compu donde
// corre el backend — hay que apuntar a la IP de la compu en la red local
// (ej. "http://192.168.0.10:3001"). Se resuelve con una variable de entorno
// de Expo (EXPO_PUBLIC_API_URL) para no tener que tocar código en cada
// prueba; ver README de este paquete para cómo obtener esa IP.
const baseUrl = process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:3001';

export async function guardarToken(token: string): Promise<void> {
  await SecureStore.setItemAsync(TOKEN_KEY, token);
}

export async function borrarToken(): Promise<void> {
  await SecureStore.deleteItemAsync(TOKEN_KEY);
}

export async function leerToken(): Promise<string | null> {
  return SecureStore.getItemAsync(TOKEN_KEY);
}

/**
 * Misma fábrica `crearApiClient` de @turnos/shared que instancia
 * packages/desktop, acá con SecureStore (Keychain/Keystore cifrado del
 * dispositivo) en vez de localStorage. `obtenerToken` acepta una función
 * async precisamente para poder enchufar esto sin cambiar el cliente
 * compartido — SecureStore, a diferencia de localStorage, es asíncrono.
 */
export const apiClient = crearApiClient({
  baseUrl,
  obtenerToken: leerToken,
});
