import { useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { TurnoConDetalle } from '@turnos/shared';
import { apiClient } from '../../api/client';
import { Boton } from '../../components/Boton';
import { ReprogramarModal } from '../../components/ReprogramarModal';
import { TurnoCard } from '../../components/TurnoCard';
import { colores } from '../../theme/colores';

export function MisTurnosScreen() {
  const queryClient = useQueryClient();
  const [reprogramando, setReprogramando] = useState<TurnoConDetalle | null>(null);

  const { data: turnos, isLoading } = useQuery({
    queryKey: ['mis-turnos'],
    queryFn: () => apiClient.turnos.misTurnos(),
  });

  const invalidarMisTurnos = () => queryClient.invalidateQueries({ queryKey: ['mis-turnos'] });

  const cancelar = useMutation({
    mutationFn: (id: number) => apiClient.turnos.cancelar(id),
    onSuccess: invalidarMisTurnos,
  });

  function confirmarCancelacion(turno: TurnoConDetalle) {
    Alert.alert('Cancelar turno', `¿Cancelar tu turno de ${turno.servicio.nombre}?`, [
      { text: 'No', style: 'cancel' },
      { text: 'Sí, cancelar', style: 'destructive', onPress: () => cancelar.mutate(turno.id) },
    ]);
  }

  if (isLoading) {
    return (
      <SafeAreaView style={estilos.contenedor} edges={['top']}>
        <Text style={estilos.ayuda}>Cargando…</Text>
      </SafeAreaView>
    );
  }

  // El backend devuelve todos los turnos sin separar "próximo" de
  // "historial" (ver comentario en turnos.controller.ts): esa separación se
  // hace acá, con los datos ya en memoria — igual que en packages/desktop.
  const ahora = new Date();
  const proximos = (turnos ?? [])
    .filter((t) => t.estado === 'CONFIRMADO' && new Date(t.fechaInicio) > ahora)
    .sort((a, b) => new Date(a.fechaInicio).getTime() - new Date(b.fechaInicio).getTime());
  const idsProximos = new Set(proximos.map((t) => t.id));
  const historial = (turnos ?? [])
    .filter((t) => !idsProximos.has(t.id))
    .sort((a, b) => new Date(b.fechaInicio).getTime() - new Date(a.fechaInicio).getTime());

  return (
    <SafeAreaView style={estilos.contenedor} edges={['top']}>
      <ScrollView contentContainerStyle={estilos.scroll}>
        <Text style={estilos.titulo}>Mis turnos</Text>

        <Text style={estilos.subtitulo}>Próximos</Text>
        {proximos.length === 0 && <Text style={estilos.ayuda}>No tenés turnos próximos.</Text>}
        {proximos.map((turno) => (
          <TurnoCard
            key={turno.id}
            turno={turno}
            acciones={
              <>
                <Boton titulo="Reprogramar" pequeno onPress={() => setReprogramando(turno)} style={estilos.flex} />
                <Boton
                  titulo="Cancelar"
                  pequeno
                  variante="peligro"
                  onPress={() => confirmarCancelacion(turno)}
                  style={estilos.flex}
                />
              </>
            }
          />
        ))}

        <Text style={[estilos.subtitulo, estilos.espacioArriba]}>Historial</Text>
        {historial.length === 0 && <Text style={estilos.ayuda}>Todavía no tenés turnos anteriores.</Text>}
        {historial.map((turno) => (
          <TurnoCard key={turno.id} turno={turno} />
        ))}
      </ScrollView>

      <ReprogramarModal
        turno={reprogramando}
        onCerrar={() => setReprogramando(null)}
        onConfirmado={() => {
          setReprogramando(null);
          invalidarMisTurnos();
        }}
      />
    </SafeAreaView>
  );
}

const estilos = StyleSheet.create({
  contenedor: { flex: 1, backgroundColor: colores.fondo },
  scroll: { padding: 20 },
  titulo: { fontSize: 20, fontWeight: '700', color: colores.texto, marginBottom: 16 },
  subtitulo: { fontSize: 15, fontWeight: '600', color: colores.texto, marginBottom: 10 },
  ayuda: { color: colores.textoSuave },
  espacioArriba: { marginTop: 16 },
  flex: { flex: 1 },
});
