import type {
  ActualizarServicioInput,
  BloqueoInput,
  CrearServicioInput,
  CrearTurnoInput,
  HorarioAtencionInput,
  LoginInput,
  RegistroInput,
  ReprogramarTurnoInput,
} from '../schemas';
import type { Bloqueo, HorarioAtencion, Servicio, TurnoConDetalle, Usuario } from '../types';

/**
 * Error tirado por el cliente HTTP ante cualquier respuesta no-2xx. Trae
 * `motivo` (código estable, ej. "SUPERPUESTO_CON_OTRO_TURNO") y `detalles`
 * (errores de validación campo por campo) para que la UI pueda reaccionar
 * sin tener que parsear texto libre.
 */
export class ApiError extends Error {
  status: number;
  motivo?: string;
  detalles?: { campo: string; mensaje: string }[];

  constructor(status: number, message: string, motivo?: string, detalles?: { campo: string; mensaje: string }[]) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.motivo = motivo;
    this.detalles = detalles;
  }
}

export interface SlotDisponibleDTO {
  inicio: string; // ISO datetime
  fin: string; // ISO datetime
}

export interface ApiClientConfig {
  /** Ej: "http://localhost:3001". Sin barra final. */
  baseUrl: string;
  /**
   * Cada plataforma guarda el token donde le resulte natural (localStorage
   * en desktop/navegador, SecureStore en mobile) — el cliente no lo asume,
   * solo pide que le digan cómo leerlo.
   */
  obtenerToken: () => string | null | Promise<string | null>;
}

interface RequestOptions {
  method?: 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE';
  body?: unknown;
  query?: Record<string, string | number | boolean | undefined>;
  /** false para /auth/login y /auth/registro, que no llevan token todavía. */
  autenticado?: boolean;
}

/**
 * Fábrica de cliente HTTP: se le inyecta la URL base y cómo leer el token,
 * y devuelve un objeto con un método por endpoint, todos tipados con los
 * mismos tipos/esquemas que usa el backend. Es DELIBERADAMENTE una función
 * (no una instancia global) para que cada app la instancie con su propia
 * estrategia de almacenamiento de token — ver `crearApiClient` en
 * packages/desktop y packages/mobile.
 *
 * Usa `fetch` sin ninguna librería HTTP externa: está disponible tal cual en
 * Electron/navegador, en Node 18+ y en React Native, así que no hace falta
 * elegir una implementación distinta por plataforma.
 */
export function crearApiClient(config: ApiClientConfig) {
  async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
    const { method = 'GET', body, query, autenticado = true } = options;

    const headers: Record<string, string> = {};
    if (body !== undefined) headers['Content-Type'] = 'application/json';

    if (autenticado) {
      const token = await config.obtenerToken();
      if (token) headers.Authorization = `Bearer ${token}`;
    }

    const response = await fetch(construirUrl(config.baseUrl, path, query), {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });

    // Tipado explícito a propósito: la forma real depende de cada endpoint
    // (por eso la función es genérica en T), y dejar que TypeScript infiera
    // el tipo de `Response#json()` acá varía según el `lib` del proyecto
    // CONSUMIDOR (desktop/mobile tienen DOM; el backend, que también
    // typechequea este archivo al resolver `@turnos/shared`, no) — anotarlo
    // explícito evita que ese detalle de otro proyecto rompa la compilación.
    const esJson = response.headers.get('content-type')?.includes('application/json') ?? false;
    const data: any = esJson ? await response.json().catch(() => null) : null;

    if (!response.ok) {
      throw new ApiError(response.status, data?.error ?? 'Error inesperado', data?.motivo, data?.detalles);
    }

    return data as T;
  }

  return {
    auth: {
      login: (datos: LoginInput) =>
        request<{ usuario: Usuario; token: string }>('/api/auth/login', {
          method: 'POST',
          body: datos,
          autenticado: false,
        }),
      registro: (datos: RegistroInput) =>
        request<{ usuario: Usuario; token: string }>('/api/auth/registro', {
          method: 'POST',
          body: datos,
          autenticado: false,
        }),
      me: () => request<{ usuario: Usuario }>('/api/auth/me'),
    },

    servicios: {
      listar: (todos?: boolean) => request<Servicio[]>('/api/servicios', { query: { todos } }),
      crear: (datos: CrearServicioInput) => request<Servicio>('/api/servicios', { method: 'POST', body: datos }),
      actualizar: (id: number, datos: ActualizarServicioInput) =>
        request<Servicio>(`/api/servicios/${id}`, { method: 'PATCH', body: datos }),
      desactivar: (id: number) => request<Servicio>(`/api/servicios/${id}`, { method: 'DELETE' }),
    },

    horarios: {
      listar: () => request<HorarioAtencion[]>('/api/horarios-atencion'),
      reemplazar: (datos: HorarioAtencionInput[]) =>
        request<HorarioAtencion[]>('/api/horarios-atencion', { method: 'PUT', body: datos }),
    },

    bloqueos: {
      listar: () => request<Bloqueo[]>('/api/bloqueos'),
      crear: (datos: BloqueoInput) => request<Bloqueo>('/api/bloqueos', { method: 'POST', body: datos }),
      eliminar: (id: number) => request<void>(`/api/bloqueos/${id}`, { method: 'DELETE' }),
    },

    disponibilidad: {
      consultar: (servicioId: number, fecha: string, duracionMinutos?: number) =>
        request<SlotDisponibleDTO[]>('/api/disponibilidad', { query: { servicioId, fecha, duracionMinutos } }),
    },

    turnos: {
      crear: (datos: CrearTurnoInput) => request<TurnoConDetalle>('/api/turnos', { method: 'POST', body: datos }),
      misTurnos: () => request<TurnoConDetalle[]>('/api/turnos/mis-turnos'),
      agenda: (desde?: string, hasta?: string) =>
        request<TurnoConDetalle[]>('/api/turnos', { query: { desde, hasta } }),
      reprogramar: (id: number, datos: ReprogramarTurnoInput) =>
        request<TurnoConDetalle>(`/api/turnos/${id}/reprogramar`, { method: 'PATCH', body: datos }),
      cancelar: (id: number) => request<TurnoConDetalle>(`/api/turnos/${id}/cancelar`, { method: 'PATCH' }),
    },
  };
}

export type ApiClient = ReturnType<typeof crearApiClient>;

/**
 * Arma la URL a mano (sin `URL`/`URLSearchParams`) para no depender de que
 * el motor de turno lo tenga disponible como global — evita cualquier duda
 * sobre soporte en algún entorno de React Native.
 */
function construirUrl(
  baseUrl: string,
  path: string,
  query?: Record<string, string | number | boolean | undefined>
): string {
  const base = baseUrl.replace(/\/+$/, '');
  const ruta = path.startsWith('/') ? path : `/${path}`;
  let url = `${base}${ruta}`;

  if (query) {
    const params = Object.entries(query)
      .filter((entrada): entrada is [string, string | number | boolean] => entrada[1] !== undefined)
      .map(([clave, valor]) => `${encodeURIComponent(clave)}=${encodeURIComponent(String(valor))}`);
    if (params.length > 0) {
      url += `?${params.join('&')}`;
    }
  }

  return url;
}
