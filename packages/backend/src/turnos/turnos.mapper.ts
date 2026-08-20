import type { Servicio as ServicioDb, Turno as TurnoDb, Usuario as UsuarioDb } from '@prisma/client';
import type { Turno, TurnoConDetalle } from '@turnos/shared';

export function aTurnoDTO(turno: TurnoDb): Turno {
  return {
    id: turno.id,
    clienteId: turno.clienteId,
    servicioId: turno.servicioId,
    fechaInicio: turno.fechaInicio.toISOString(),
    fechaFin: turno.fechaFin.toISOString(),
    duracionMinutosSnapshot: turno.duracionMinutosSnapshot,
    precioSnapshot: turno.precioSnapshot,
    estado: turno.estado as Turno['estado'],
    canceladoPorId: turno.canceladoPorId,
    createdAt: turno.createdAt.toISOString(),
    updatedAt: turno.updatedAt.toISOString(),
  };
}

type TurnoDbConDetalle = TurnoDb & { cliente: UsuarioDb; servicio: ServicioDb };

export function aTurnoConDetalleDTO(turno: TurnoDbConDetalle): TurnoConDetalle {
  return {
    ...aTurnoDTO(turno),
    cliente: { id: turno.cliente.id, nombre: turno.cliente.nombre, email: turno.cliente.email },
    servicio: {
      id: turno.servicio.id,
      nombre: turno.servicio.nombre,
      duracionMinutos: turno.servicio.duracionMinutos,
      precio: turno.servicio.precio,
    },
  };
}
