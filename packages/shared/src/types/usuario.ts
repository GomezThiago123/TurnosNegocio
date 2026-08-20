/**
 * Los dos roles del sistema. Un solo modelo de Usuario con `rol` en vez de
 * tablas separadas Cliente/Dueño (ver docs/MODELO_DE_DATOS.md).
 */
export type Rol = 'CLIENTE' | 'DUENO';

/**
 * Forma en la que viaja un usuario por la API. A propósito NO incluye
 * `passwordHash`: este tipo es el DTO que ven los frontends, no la fila cruda
 * de la base de datos. El backend nunca debe serializar el hash hacia afuera.
 */
export interface Usuario {
  id: number;
  nombre: string;
  email: string;
  rol: Rol;
  createdAt: string; // ISO datetime
}
