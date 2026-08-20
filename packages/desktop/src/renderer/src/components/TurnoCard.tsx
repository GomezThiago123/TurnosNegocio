import type { ReactNode } from 'react';
import type { TurnoConDetalle } from '@turnos/shared';
import { formatearFechaHora } from '../utils/turnos';

interface Props {
  turno: TurnoConDetalle;
  /** El dueño ve la agenda de todos los clientes; el cliente solo ve la suya. */
  mostrarCliente?: boolean;
  acciones?: ReactNode;
  /** Usado para "colgar" el panel de reprogramación debajo de la tarjeta. */
  children?: ReactNode;
}

const ETIQUETA_ESTADO: Record<TurnoConDetalle['estado'], string> = {
  CONFIRMADO: 'Confirmado',
  CANCELADO: 'Cancelado',
  COMPLETADO: 'Completado',
};

export function TurnoCard({ turno, mostrarCliente, acciones, children }: Props) {
  return (
    <div className={`turno-card turno-card--${turno.estado.toLowerCase()}`}>
      <div className="turno-card__encabezado">
        <strong>{turno.servicio.nombre}</strong>
        <span className={`badge badge--${turno.estado.toLowerCase()}`}>{ETIQUETA_ESTADO[turno.estado]}</span>
      </div>
      <p className="turno-card__fecha">{formatearFechaHora(turno.fechaInicio)}</p>
      {mostrarCliente && (
        <p className="turno-card__cliente">
          {turno.cliente.nombre} · {turno.cliente.email}
        </p>
      )}
      {turno.precioSnapshot != null && <p className="turno-card__precio">${turno.precioSnapshot}</p>}
      {acciones && <div className="turno-card__acciones">{acciones}</div>}
      {children}
    </div>
  );
}
