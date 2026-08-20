import { useState } from 'react';
import { Alert, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import DateTimePicker, { type DateTimePickerEvent } from '@react-native-community/datetimepicker';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { TurnoConDetalle } from '@turnos/shared';
import { apiClient } from '../../api/client';
import { Boton } from '../../components/Boton';
import { ReprogramarModal } from '../../components/ReprogramarModal';
import { TurnoCard } from '../../components/TurnoCard';
import { colores } from '../../theme/colores';
import { finDeSemana, finDelDia, inicioDeSemana, inicioDelDia } from '../../utils/fechas';
import { formatearFecha } from '../../utils/turnos';

type Vista = 'dia' | 'semana';

export function AgendaScreen() {
  const queryClient = useQueryClient();
  const [vista, setVista] = useState<Vista>('dia');
  const [fecha, setFecha] = useState(new Date());
  const [mostrarPicker, setMostrarPicker] = useState(false);
  const [reprogramando, setReprogramando] = useState<TurnoConDetalle | null>(null);

  const desde = vista === 'dia' ? inicioDelDia(fecha) : inicioDeSemana(fecha);
  const hasta = vista === 'dia' ? finDelDia(fecha) : finDeSemana(fecha);

  const { data: turnos, isLoading } = useQuery({
    queryKey: ['agenda', desde.toISOString(), hasta.toISOString()],
    queryFn: () => apiClient.turnos.agenda(desde.toISOString(), hasta.toISOString()),
  });

  const invalidarAgenda = () => queryClient.invalidateQueries({ queryKey: ['agenda'] });

  const cancelar = useMutation({
    mutationFn: (id: number) => apiClient.turnos.cancelar(id),
    onSuccess: invalidarAgenda,
  });

  function confirmarCancelacion(turno: TurnoConDetalle) {
    Alert.alert('Cancelar turno', `¿Cancelar el turno de ${turno.cliente.nombre}?`, [
      { text: 'No', style: 'cancel' },
      { text: 'Sí, cancelar', style: 'destructive', onPress: () => cancelar.mutate(turno.id) },
    ]);
  }

  function onCambiarFecha(evento: DateTimePickerEvent, nuevaFecha?: Date) {
    if (Platform.OS === 'android') setMostrarPicker(false);
    if (evento.type === 'set' && nuevaFecha) setFecha(nuevaFecha);
  }

  const turnosOrdenados = [...(turnos ?? [])].sort(
    (a, b) => new Date(a.fechaInicio).getTime() - new Date(b.fechaInicio).getTime()
  );

  return (
    <SafeAreaView style={estilos.contenedor} edges={['top']}>
      <ScrollView contentContainerStyle={estilos.scroll}>
        <Text style={estilos.titulo}>Agenda</Text>

        <View style={estilos.controles}>
          <View style={estilos.segmentado}>
            <Pressable
              onPress={() => setVista('dia')}
              style={[estilos.segmentoBtn, vista === 'dia' && estilos.segmentoBtnActivo]}
            >
              <Text style={[estilos.segmentoTexto, vista === 'dia' && estilos.segmentoTextoActivo]}>Día</Text>
            </Pressable>
            <Pressable
              onPress={() => setVista('semana')}
              style={[estilos.segmentoBtn, vista === 'semana' && estilos.segmentoBtnActivo]}
            >
              <Text style={[estilos.segmentoTexto, vista === 'semana' && estilos.segmentoTextoActivo]}>Semana</Text>
            </Pressable>
          </View>

          <Pressable style={estilos.selectorFecha} onPress={() => setMostrarPicker(true)}>
            <Text style={estilos.selectorFechaTexto}>{formatearFecha(fecha)}</Text>
          </Pressable>
        </View>

        {mostrarPicker && (
          <View style={estilos.picker}>
            <DateTimePicker value={fecha} mode="date" onChange={onCambiarFecha} />
            {Platform.OS === 'ios' && (
              <Boton titulo="Listo" pequeno variante="secundario" onPress={() => setMostrarPicker(false)} />
            )}
          </View>
        )}

        {isLoading && <Text style={estilos.ayuda}>Cargando…</Text>}
        {!isLoading && turnosOrdenados.length === 0 && <Text style={estilos.ayuda}>No hay turnos en este rango.</Text>}

        {turnosOrdenados.map((turno) => (
          <TurnoCard
            key={turno.id}
            turno={turno}
            mostrarCliente
            acciones={
              turno.estado === 'CONFIRMADO' ? (
                <>
                  <Boton
                    titulo="Reprogramar"
                    pequeno
                    onPress={() => setReprogramando(turno)}
                    style={estilos.flex}
                  />
                  <Boton
                    titulo="Cancelar"
                    pequeno
                    variante="peligro"
                    onPress={() => confirmarCancelacion(turno)}
                    style={estilos.flex}
                  />
                </>
              ) : undefined
            }
          />
        ))}
      </ScrollView>

      <ReprogramarModal
        turno={reprogramando}
        onCerrar={() => setReprogramando(null)}
        onConfirmado={() => {
          setReprogramando(null);
          invalidarAgenda();
        }}
      />
    </SafeAreaView>
  );
}

const estilos = StyleSheet.create({
  contenedor: { flex: 1, backgroundColor: colores.fondo },
  scroll: { padding: 20 },
  titulo: { fontSize: 20, fontWeight: '700', color: colores.texto, marginBottom: 16 },
  ayuda: { color: colores.textoSuave },
  flex: { flex: 1 },
  controles: { flexDirection: 'row', gap: 10, marginBottom: 12, alignItems: 'center' },
  segmentado: { flexDirection: 'row', borderWidth: 1, borderColor: colores.borde, borderRadius: 8, overflow: 'hidden' },
  segmentoBtn: { paddingVertical: 8, paddingHorizontal: 14, backgroundColor: colores.superficie },
  segmentoBtnActivo: { backgroundColor: colores.primario },
  segmentoTexto: { color: colores.texto, fontSize: 13 },
  segmentoTextoActivo: { color: colores.primarioTexto },
  selectorFecha: {
    borderWidth: 1,
    borderColor: colores.borde,
    borderRadius: 8,
    paddingVertical: 8,
    paddingHorizontal: 12,
    backgroundColor: colores.superficie,
  },
  selectorFechaTexto: { color: colores.texto, textTransform: 'capitalize', fontSize: 13 },
  picker: { marginBottom: 12, gap: 8, alignItems: 'flex-start' },
});
