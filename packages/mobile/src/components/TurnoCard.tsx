import type { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import type { TurnoConDetalle } from '@turnos/shared';
import { colores, radio } from '../theme/colores';
import { formatearFechaHora } from '../utils/turnos';

interface Props {
  turno: TurnoConDetalle;
  /** El dueño ve la agenda de todos los clientes; el cliente solo ve la suya. */
  mostrarCliente?: boolean;
  acciones?: ReactNode;
  children?: ReactNode;
}

const ETIQUETA_ESTADO: Record<TurnoConDetalle['estado'], string> = {
  CONFIRMADO: 'Confirmado',
  CANCELADO: 'Cancelado',
  COMPLETADO: 'Completado',
};

const COLOR_BORDE_ESTADO: Record<TurnoConDetalle['estado'], string> = {
  CONFIRMADO: colores.primario,
  CANCELADO: colores.textoSuave,
  COMPLETADO: colores.exito,
};

export function TurnoCard({ turno, mostrarCliente, acciones, children }: Props) {
  return (
    <View
      style={[
        estilos.tarjeta,
        { borderLeftColor: COLOR_BORDE_ESTADO[turno.estado] },
        turno.estado === 'CANCELADO' && estilos.atenuado,
      ]}
    >
      <View style={estilos.encabezado}>
        <Text style={estilos.servicio}>{turno.servicio.nombre}</Text>
        <View style={[estilos.badge, { backgroundColor: colorFondoBadge(turno.estado) }]}>
          <Text style={[estilos.badgeTexto, { color: COLOR_BORDE_ESTADO[turno.estado] }]}>
            {ETIQUETA_ESTADO[turno.estado]}
          </Text>
        </View>
      </View>

      <Text style={estilos.fecha}>{formatearFechaHora(turno.fechaInicio)}</Text>

      {mostrarCliente && (
        <Text style={estilos.detalle}>
          {turno.cliente.nombre} · {turno.cliente.email}
        </Text>
      )}
      {turno.precioSnapshot != null && <Text style={estilos.detalle}>${turno.precioSnapshot}</Text>}

      {acciones && <View style={estilos.acciones}>{acciones}</View>}
      {children}
    </View>
  );
}

function colorFondoBadge(estado: TurnoConDetalle['estado']): string {
  if (estado === 'CONFIRMADO') return '#e0e7ff';
  if (estado === 'COMPLETADO') return colores.exitoSuave;
  return '#e5e7eb';
}

const estilos = StyleSheet.create({
  tarjeta: {
    backgroundColor: colores.superficie,
    borderWidth: 1,
    borderColor: colores.borde,
    borderLeftWidth: 4,
    borderRadius: radio,
    padding: 14,
    marginBottom: 10,
  },
  atenuado: { opacity: 0.7 },
  encabezado: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  servicio: { fontWeight: '700', fontSize: 15, color: colores.texto },
  fecha: { marginTop: 4, color: colores.texto, textTransform: 'capitalize' },
  detalle: { marginTop: 2, fontSize: 13, color: colores.textoSuave },
  badge: { paddingVertical: 2, paddingHorizontal: 8, borderRadius: 999 },
  badgeTexto: { fontSize: 11, fontWeight: '700', textTransform: 'uppercase' },
  acciones: { flexDirection: 'row', gap: 8, marginTop: 10 },
});
