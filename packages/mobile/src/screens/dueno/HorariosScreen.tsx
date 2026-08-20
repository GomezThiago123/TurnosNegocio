import { useEffect, useState } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import DateTimePicker, { type DateTimePickerEvent } from '@react-native-community/datetimepicker';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ApiError, type DiaSemana, type HorarioAtencionInput } from '@turnos/shared';
import { apiClient } from '../../api/client';
import { Boton } from '../../components/Boton';
import { Tarjeta } from '../../components/Tarjeta';
import { colores } from '../../theme/colores';

const NOMBRES_DIA = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];

// Cada franja necesita una key estable para React mientras se edita en el
// cliente — no existe todavía en la base (se manda el array completo recién
// al guardar), así que no hay un id de servidor que usar.
interface FranjaEditable extends HorarioAtencionInput {
  clave: string;
}

let contador = 0;
function nuevaClave(): string {
  contador += 1;
  return `franja-${contador}`;
}

function horaAFecha(hora: string): Date {
  const [horas, minutos] = hora.split(':').map(Number);
  const fecha = new Date();
  fecha.setHours(horas, minutos, 0, 0);
  return fecha;
}

function fechaAHora(fecha: Date): string {
  const horas = String(fecha.getHours()).padStart(2, '0');
  const minutos = String(fecha.getMinutes()).padStart(2, '0');
  return `${horas}:${minutos}`;
}

interface EdicionActiva {
  clave: string;
  campo: 'horaInicio' | 'horaFin';
}

export function HorariosScreen() {
  const queryClient = useQueryClient();
  const [franjas, setFranjas] = useState<FranjaEditable[]>([]);
  const [edicionActiva, setEdicionActiva] = useState<EdicionActiva | null>(null);
  const [mensaje, setMensaje] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const { data: horarios, isLoading } = useQuery({
    queryKey: ['horarios-atencion'],
    queryFn: () => apiClient.horarios.listar(),
  });

  useEffect(() => {
    if (horarios) setFranjas(horarios.map((h) => ({ ...h, clave: nuevaClave() })));
  }, [horarios]);

  const guardar = useMutation({
    mutationFn: () =>
      apiClient.horarios.reemplazar(
        franjas.map(({ diaSemana, horaInicio, horaFin }) => ({ diaSemana, horaInicio, horaFin }))
      ),
    onSuccess: () => {
      setMensaje('Horarios guardados.');
      setError(null);
      queryClient.invalidateQueries({ queryKey: ['horarios-atencion'] });
    },
    onError: (err) => {
      setError(err instanceof ApiError ? err.message : 'No se pudieron guardar los horarios');
      setMensaje(null);
    },
  });

  function agregarFranja(diaSemana: DiaSemana) {
    setFranjas((prev) => [...prev, { clave: nuevaClave(), diaSemana, horaInicio: '09:00', horaFin: '13:00' }]);
    setMensaje(null);
  }

  function actualizarFranja(clave: string, cambios: Partial<HorarioAtencionInput>) {
    setFranjas((prev) => prev.map((f) => (f.clave === clave ? { ...f, ...cambios } : f)));
    setMensaje(null);
  }

  function eliminarFranja(clave: string) {
    setFranjas((prev) => prev.filter((f) => f.clave !== clave));
    setMensaje(null);
  }

  function onCambiarHora(evento: DateTimePickerEvent, nuevaFecha?: Date) {
    if (Platform.OS === 'android') setEdicionActiva(null);
    if (evento.type === 'set' && nuevaFecha && edicionActiva) {
      actualizarFranja(edicionActiva.clave, { [edicionActiva.campo]: fechaAHora(nuevaFecha) });
    }
  }

  const franjaEnEdicion = franjas.find((f) => f.clave === edicionActiva?.clave);

  if (isLoading) {
    return (
      <SafeAreaView style={estilos.contenedor} edges={['top']}>
        <Text style={estilos.ayuda}>Cargando…</Text>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={estilos.contenedor} edges={['top']}>
      <ScrollView contentContainerStyle={estilos.scroll}>
        <Text style={estilos.titulo}>Horarios de atención</Text>
        <Text style={estilos.ayuda}>
          Definí las franjas horarias en las que se atiende cada día. Se puede agregar más de una franja
          por día (mañana y tarde, por ejemplo).
        </Text>

        {NOMBRES_DIA.map((nombre, diaSemana) => (
          <Tarjeta key={diaSemana}>
            <View style={estilos.encabezadoDia}>
              <Text style={estilos.nombreDia}>{nombre}</Text>
              <Boton titulo="+ Franja" pequeno onPress={() => agregarFranja(diaSemana as DiaSemana)} />
            </View>

            {franjas.filter((f) => f.diaSemana === diaSemana).length === 0 && (
              <Text style={estilos.ayuda}>Cerrado.</Text>
            )}

            {franjas
              .filter((f) => f.diaSemana === diaSemana)
              .map((f) => (
                <View key={f.clave} style={estilos.filaFranja}>
                  <Pressable
                    style={estilos.chipHora}
                    onPress={() => setEdicionActiva({ clave: f.clave, campo: 'horaInicio' })}
                  >
                    <Text style={estilos.chipHoraTexto}>{f.horaInicio}</Text>
                  </Pressable>
                  <Text style={estilos.ayuda}>a</Text>
                  <Pressable
                    style={estilos.chipHora}
                    onPress={() => setEdicionActiva({ clave: f.clave, campo: 'horaFin' })}
                  >
                    <Text style={estilos.chipHoraTexto}>{f.horaFin}</Text>
                  </Pressable>
                  <Boton titulo="Quitar" pequeno variante="peligro" onPress={() => eliminarFranja(f.clave)} />
                </View>
              ))}
          </Tarjeta>
        ))}

        {error && <Text style={estilos.error}>{error}</Text>}
        {mensaje && <Text style={estilos.ok}>{mensaje}</Text>}

        <Boton
          titulo="Guardar horarios"
          onPress={() => guardar.mutate()}
          cargando={guardar.isPending}
          style={estilos.espacioArriba}
        />
      </ScrollView>

      {edicionActiva && franjaEnEdicion && (
        <View style={estilos.footerPicker}>
          <DateTimePicker value={horaAFecha(franjaEnEdicion[edicionActiva.campo])} mode="time" is24Hour onChange={onCambiarHora} />
          {Platform.OS === 'ios' && (
            <Boton titulo="Listo" variante="secundario" onPress={() => setEdicionActiva(null)} />
          )}
        </View>
      )}
    </SafeAreaView>
  );
}

const estilos = StyleSheet.create({
  contenedor: { flex: 1, backgroundColor: colores.fondo },
  scroll: { padding: 20 },
  titulo: { fontSize: 20, fontWeight: '700', color: colores.texto, marginBottom: 6 },
  ayuda: { color: colores.textoSuave, fontSize: 13, marginBottom: 12 },
  error: { color: colores.peligro },
  ok: { color: colores.exito },
  espacioArriba: { marginTop: 8 },
  encabezadoDia: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  nombreDia: { fontWeight: '700', color: colores.texto },
  filaFranja: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 8 },
  chipHora: {
    borderWidth: 1,
    borderColor: colores.borde,
    borderRadius: 6,
    paddingVertical: 6,
    paddingHorizontal: 10,
    backgroundColor: colores.fondo,
  },
  chipHoraTexto: { color: colores.texto },
  footerPicker: {
    borderTopWidth: 1,
    borderTopColor: colores.borde,
    backgroundColor: colores.superficie,
    padding: 10,
    alignItems: 'center',
    gap: 8,
  },
});
