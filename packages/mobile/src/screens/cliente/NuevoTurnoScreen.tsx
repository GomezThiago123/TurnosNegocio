import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import { ApiError, type Servicio } from '@turnos/shared';
import { apiClient } from '../../api/client';
import { Boton } from '../../components/Boton';
import { SelectorDeHorario } from '../../components/SelectorDeHorario';
import { Tarjeta } from '../../components/Tarjeta';
import { colores } from '../../theme/colores';
import { formatearFechaHora } from '../../utils/turnos';
import type { ClienteTabParamList } from '../../navigation/types';

type Props = BottomTabScreenProps<ClienteTabParamList, 'NuevoTurno'>;

/**
 * El flujo de "sacar turno" cubre, en un solo lugar, tres requisitos del
 * enunciado: ver servicios disponibles con su duración (paso 1), ver
 * horarios disponibles según el servicio elegido (paso 2) y sacar el turno
 * (paso 3). Mismo flujo que packages/desktop, adaptado a pantalla táctil.
 */
export function NuevoTurnoScreen({ navigation }: Props) {
  const queryClient = useQueryClient();
  const [servicio, setServicio] = useState<Servicio | null>(null);
  const [inicioElegido, setInicioElegido] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const { data: servicios, isLoading } = useQuery({
    queryKey: ['servicios'],
    queryFn: () => apiClient.servicios.listar(),
  });

  const crearTurno = useMutation({
    mutationFn: () => apiClient.turnos.crear({ servicioId: servicio!.id, fechaInicio: inicioElegido! }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['mis-turnos'] });
      setServicio(null);
      setInicioElegido(null);
      navigation.navigate('MisTurnos');
    },
    onError: (err) => setError(err instanceof ApiError ? err.message : 'No se pudo sacar el turno'),
  });

  return (
    <SafeAreaView style={estilos.contenedor} edges={['top']}>
      <ScrollView contentContainerStyle={estilos.scroll}>
        <Text style={estilos.titulo}>Sacar un turno</Text>

        <Tarjeta>
          <Text style={estilos.subtitulo}>1. Elegí un servicio</Text>
          {isLoading && <Text style={estilos.ayuda}>Cargando servicios…</Text>}
          <View style={estilos.grillaServicios}>
            {servicios?.map((s) => {
              const activo = servicio?.id === s.id;
              return (
                <Pressable
                  key={s.id}
                  onPress={() => {
                    setServicio(s);
                    setInicioElegido(null);
                    setError(null);
                  }}
                  style={[estilos.servicioCard, activo && estilos.servicioCardActivo]}
                >
                  <Text style={estilos.servicioNombre}>{s.nombre}</Text>
                  <Text style={estilos.servicioDetalle}>{s.duracionMinutos} min</Text>
                  {s.precio != null && <Text style={estilos.servicioDetalle}>${s.precio}</Text>}
                </Pressable>
              );
            })}
          </View>
        </Tarjeta>

        {servicio && (
          <Tarjeta>
            <Text style={estilos.subtitulo}>2. Elegí día y horario</Text>
            <SelectorDeHorario
              servicioId={servicio.id}
              seleccionado={inicioElegido}
              onSeleccionar={(inicio) => {
                setInicioElegido(inicio);
                setError(null);
              }}
            />
          </Tarjeta>
        )}

        {servicio && inicioElegido && (
          <Tarjeta>
            <Text style={estilos.subtitulo}>3. Confirmar</Text>
            <Text style={estilos.resumen}>
              {servicio.nombre} — {formatearFechaHora(inicioElegido)}
            </Text>
            {error && <Text style={estilos.error}>{error}</Text>}
            <Boton
              titulo="Confirmar turno"
              onPress={() => crearTurno.mutate()}
              cargando={crearTurno.isPending}
              style={estilos.espacioArriba}
            />
          </Tarjeta>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const estilos = StyleSheet.create({
  contenedor: { flex: 1, backgroundColor: colores.fondo },
  scroll: { padding: 20 },
  titulo: { fontSize: 20, fontWeight: '700', color: colores.texto, marginBottom: 16 },
  subtitulo: { fontSize: 15, fontWeight: '600', color: colores.texto, marginBottom: 10 },
  ayuda: { color: colores.textoSuave },
  error: { color: colores.peligro, marginTop: 8 },
  resumen: { color: colores.texto, textTransform: 'capitalize' },
  espacioArriba: { marginTop: 12 },
  grillaServicios: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  servicioCard: {
    borderWidth: 1,
    borderColor: colores.borde,
    borderRadius: 10,
    padding: 12,
    minWidth: 110,
    backgroundColor: colores.superficie,
  },
  servicioCardActivo: { borderColor: colores.primario, borderWidth: 2 },
  servicioNombre: { fontWeight: '700', color: colores.texto },
  servicioDetalle: { color: colores.textoSuave, fontSize: 13, marginTop: 2 },
});
