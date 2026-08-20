import type { Usuario as UsuarioDb } from '@prisma/client';
import type { Usuario } from '@turnos/shared';

/**
 * Convierte la fila cruda de la base al DTO que viaja por la API. A
 * propósito NO incluye `passwordHash` — nunca debe salir del backend.
 */
export function aUsuarioDTO(usuario: UsuarioDb): Usuario {
  return {
    id: usuario.id,
    nombre: usuario.nombre,
    email: usuario.email,
    rol: usuario.rol as Usuario['rol'],
    createdAt: usuario.createdAt.toISOString(),
  };
}
