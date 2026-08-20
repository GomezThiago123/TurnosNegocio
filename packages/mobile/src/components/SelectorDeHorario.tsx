import { useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import DateTimePicker, { type DateTimePickerEvent } from '@react-native-community/datetimepicker';
import { useQuery } from '@tanstack/react-query';
import { apiClient } from '../api/client';
import { colores } from '../theme/colores';
import { aFechaISO, formatearFecha, formatearHora } from '../utils/turnos';
import { Boton } from './Boton';

interface Props {
  servicioId: number;
  /**
   * Override de duración: lo usa la pantalla de "reprogramar" para
   * previsualizar con la duración YA CONGELADA del turno
   * (`duracionMinutosSnapshot`), no con la duración actual del servicio.
   */
  duracionMinutos?: number;
  seleccionado?: string | null;
  onSeleccionar: (inicioISO: string) => void;
}

/**
 * Elige un día (con el date picker nativo del sistema operativo) y muestra
 * los horarios disponibles ese día para el servicio indicado, consultando
 * GET /api/disponibilidad — el mismo endpoint que usa packages/desktop.
 */
export function SelectorDeHorario({ servicioId, duracionMinutos, seleccionado, onSeleccionar }: Props) {
  const [fecha, setFecha] = useState(new Date());
  const [mostrarPicker, setMostrarPicker] = useState(false);

  const fechaISO = aFechaISO(fecha);

  const {
    data: slots,
    isLoading,
    isError,
  } = useQuery({
    queryKey: ['disponibilidad', servicioId, fechaISO, duracionMinutos],
    queryFn: () => apiClient.disponibilidad.consultar(servicioId, fechaISO, duracionMinutos),
  });

  function onCambiarFecha(evento: DateTimePickerEvent, nuevaFecha?: Date) {
    // En Android el selector es un diálogo nativo con su propio botón de
    // confirmar: para cuando dispara "onChange" ya se puede cerrar. En iOS
    // (modo spinner) "onChange" se dispara en cada scroll del selector, así
    // que se deja abierto hasta que el usuario toca "Listo".
    if (Platform.OS === 'android') setMostrarPicker(false);
    if (evento.type === 'set' && nuevaFecha) setFecha(nuevaFecha);
  }

  return (
    <View>
      <Text style={estilos.etiqueta}>Elegí un día</Text>
      <Pressable style={estilos.selectorFecha} onPress={() => setMostrarPicker(true)}>
        <Text style={estilos.selectorFechaTexto}>{formatearFecha(fecha)}</Text>
      </Pressable>

      {mostrarPicker && (
        <View style={estilos.picker}>
          <DateTimePicker value={fecha} mode="date" minimumDate={new Date()} onChange={onCambiarFecha} />
          {Platform.OS === 'ios' && (
            <Boton titulo="Listo" pequeno variante="secundario" onPress={() => setMostrarPicker(false)} />
          )}
        </View>
      )}

      {isLoading && <Text style={estilos.ayuda}>Buscando horarios…</Text>}
      {isError && <Text style={estilos.error}>No se pudo cargar la disponibilidad.</Text>}
      {!isLoading && !isError && slots?.length === 0 && (
        <Text style={estilos.ayuda}>No hay horarios disponibles ese día.</Text>
      )}

      <View style={estilos.grilla}>
        {slots?.map((slot) => {
          const activo = seleccionado === slot.inicio;
          return (
            <Pressable
              key={slot.inicio}
              onPress={() => onSeleccionar(slot.inicio)}
              style={[estilos.horario, activo && estilos.horarioActivo]}
            >
              <Text style={[estilos.horarioTexto, activo && estilos.horarioTextoActivo]}>
                {formatearHora(slot.inicio)}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const estilos = StyleSheet.create({
  etiqueta: { fontSize: 13, color: colores.textoSuave, marginBottom: 6 },
  selectorFecha: {
    borderWidth: 1,
    borderColor: colores.borde,
    borderRadius: 8,
    paddingVertical: 10,
    paddingHorizontal: 12,
    backgroundColor: colores.superficie,
    alignSelf: 'flex-start',
    marginBottom: 12,
  },
  selectorFechaTexto: { fontSize: 15, color: colores.texto, textTransform: 'capitalize' },
  picker: { marginBottom: 12, gap: 8, alignItems: 'flex-start' },
  ayuda: { color: colores.textoSuave, fontSize: 13 },
  error: { color: colores.peligro, fontSize: 13 },
  grilla: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  horario: {
    borderWidth: 1,
    borderColor: colores.borde,
    borderRadius: 6,
    paddingVertical: 8,
    paddingHorizontal: 12,
    backgroundColor: colores.superficie,
  },
  horarioActivo: { backgroundColor: colores.primario, borderColor: colores.primario },
  horarioTexto: { color: colores.texto, fontSize: 14 },
  horarioTextoActivo: { color: colores.primarioTexto },
});
