import { useState } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import DateTimePicker, { type DateTimePickerEvent } from '@react-native-community/datetimepicker';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ApiError } from '@turnos/shared';
import { apiClient } from '../../api/client';
import { Boton } from '../../components/Boton';
import { Campo } from '../../components/Campo';
import { Tarjeta } from '../../components/Tarjeta';
import { colores } from '../../theme/colores';

type CampoPicker = 'fecha' | 'horaInicio' | 'horaFin' | null;

function combinar(fecha: Date, hora: Date): Date {
  const resultado = new Date(fecha);
  resultado.setHours(hora.getHours(), hora.getMinutes(), 0, 0);
  return resultado;
}

export function BloqueosScreen() {
  const queryClient = useQueryClient();
  const [fecha, setFecha] = useState(new Date());
  const [horaInicio, setHoraInicio] = useState(() => {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    return d;
  });
  const [horaFin, setHoraFin] = useState(() => {
    const d = new Date();
    d.setHours(23, 59, 0, 0);
    return d;
  });
  const [motivo, setMotivo] = useState('');
  const [pickerActivo, setPickerActivo] = useState<CampoPicker>(null);
  const [error, setError] = useState<string | null>(null);

  const { data: bloqueos, isLoading } = useQuery({
    queryKey: ['bloqueos'],
    queryFn: () => apiClient.bloqueos.listar(),
  });

  const invalidarBloqueos = () => queryClient.invalidateQueries({ queryKey: ['bloqueos'] });

  const crear = useMutation({
    mutationFn: () =>
      apiClient.bloqueos.crear({
        fechaInicio: combinar(fecha, horaInicio).toISOString(),
        fechaFin: combinar(fecha, horaFin).toISOString(),
        motivo: motivo.trim() === '' ? null : motivo,
      }),
    onSuccess: () => {
      setMotivo('');
      invalidarBloqueos();
    },
    onError: (err) => setError(err instanceof ApiError ? err.message : 'No se pudo crear el bloqueo'),
  });

  const eliminar = useMutation({
    mutationFn: (id: number) => apiClient.bloqueos.eliminar(id),
    onSuccess: invalidarBloqueos,
  });

  function onCambiarPicker(evento: DateTimePickerEvent, valor?: Date) {
    if (Platform.OS === 'android') setPickerActivo(null);
    if (evento.type !== 'set' || !valor) return;
    if (pickerActivo === 'fecha') setFecha(valor);
    if (pickerActivo === 'horaInicio') setHoraInicio(valor);
    if (pickerActivo === 'horaFin') setHoraFin(valor);
  }

  return (
    <SafeAreaView style={estilos.contenedor} edges={['top']}>
      <ScrollView contentContainerStyle={estilos.scroll}>
        <Text style={estilos.titulo}>Bloqueos</Text>
        <Text style={estilos.ayuda}>Feriados, ausencias o cierres puntuales — no aparecen como horario disponible.</Text>

        <Tarjeta>
          <Text style={estilos.subtitulo}>Nuevo bloqueo</Text>

          <View style={estilos.filaSelectores}>
            <Pressable style={estilos.chip} onPress={() => setPickerActivo('fecha')}>
              <Text style={estilos.chipEtiqueta}>Fecha</Text>
              <Text style={estilos.chipValor}>{fecha.toLocaleDateString('es-AR')}</Text>
            </Pressable>
            <Pressable style={estilos.chip} onPress={() => setPickerActivo('horaInicio')}>
              <Text style={estilos.chipEtiqueta}>Desde</Text>
              <Text style={estilos.chipValor}>{horaInicio.toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit' })}</Text>
            </Pressable>
            <Pressable style={estilos.chip} onPress={() => setPickerActivo('horaFin')}>
              <Text style={estilos.chipEtiqueta}>Hasta</Text>
              <Text style={estilos.chipValor}>{horaFin.toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit' })}</Text>
            </Pressable>
          </View>

          {pickerActivo && (
            <View style={estilos.footerPicker}>
              <DateTimePicker
                value={pickerActivo === 'fecha' ? fecha : pickerActivo === 'horaInicio' ? horaInicio : horaFin}
                mode={pickerActivo === 'fecha' ? 'date' : 'time'}
                is24Hour
                onChange={onCambiarPicker}
              />
              {Platform.OS === 'ios' && (
                <Boton titulo="Listo" pequeno variante="secundario" onPress={() => setPickerActivo(null)} />
              )}
            </View>
          )}

          <View style={estilos.espacioArriba}>
            <Campo etiqueta="Motivo (opcional)" value={motivo} onChangeText={setMotivo} placeholder="Feriado, vacaciones…" />
          </View>

          {error && <Text style={estilos.error}>{error}</Text>}

          <Boton
            titulo="Bloquear"
            onPress={() => crear.mutate()}
            cargando={crear.isPending}
            style={estilos.espacioArriba}
          />
        </Tarjeta>

        <Text style={estilos.subtitulo}>Bloqueos vigentes</Text>
        {isLoading && <Text style={estilos.ayuda}>Cargando…</Text>}
        {!isLoading && bloqueos?.length === 0 && <Text style={estilos.ayuda}>No hay bloqueos cargados.</Text>}

        {bloqueos?.map((b) => (
          <Tarjeta key={b.id} style={estilos.filaBloqueo}>
            <View style={estilos.flex}>
              <Text style={estilos.bloqueoTexto}>
                {new Date(b.fechaInicio).toLocaleString('es-AR')} → {new Date(b.fechaFin).toLocaleString('es-AR')}
              </Text>
              {b.motivo && <Text style={estilos.ayuda}>{b.motivo}</Text>}
            </View>
            <Boton titulo="Eliminar" pequeno variante="peligro" onPress={() => eliminar.mutate(b.id)} />
          </Tarjeta>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}

const estilos = StyleSheet.create({
  contenedor: { flex: 1, backgroundColor: colores.fondo },
  scroll: { padding: 20 },
  titulo: { fontSize: 20, fontWeight: '700', color: colores.texto, marginBottom: 6 },
  subtitulo: { fontSize: 15, fontWeight: '600', color: colores.texto, marginBottom: 10 },
  ayuda: { color: colores.textoSuave, fontSize: 13 },
  error: { color: colores.peligro, marginTop: 8 },
  espacioArriba: { marginTop: 12 },
  flex: { flex: 1 },
  filaSelectores: { flexDirection: 'row', gap: 8 },
  chip: {
    flex: 1,
    borderWidth: 1,
    borderColor: colores.borde,
    borderRadius: 8,
    padding: 10,
    backgroundColor: colores.fondo,
  },
  chipEtiqueta: { fontSize: 11, color: colores.textoSuave },
  chipValor: { fontSize: 14, color: colores.texto, marginTop: 2 },
  footerPicker: { alignItems: 'center', gap: 8, marginTop: 8 },
  filaBloqueo: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  bloqueoTexto: { color: colores.texto, fontSize: 13 },
});
