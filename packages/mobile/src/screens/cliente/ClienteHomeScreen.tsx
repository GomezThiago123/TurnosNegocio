import { ScrollView, StyleSheet, Text } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useQuery } from '@tanstack/react-query';
import type { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import { apiClient } from '../../api/client';
import { useAuth } from '../../auth/AuthContext';
import { Boton } from '../../components/Boton';
import { Tarjeta } from '../../components/Tarjeta';
import { TurnoCard } from '../../components/TurnoCard';
import { colores } from '../../theme/colores';
import { obtenerProximoTurno } from '../../utils/turnos';
import type { ClienteTabParamList } from '../../navigation/types';

type Props = BottomTabScreenProps<ClienteTabParamList, 'Inicio'>;

export function ClienteHomeScreen({ navigation }: Props) {
  const { usuario } = useAuth();
  const { data: turnos, isLoading } = useQuery({
    queryKey: ['mis-turnos'],
    queryFn: () => apiClient.turnos.misTurnos(),
  });

  const proximo = turnos ? obtenerProximoTurno(turnos) : undefined;

  return (
    <SafeAreaView style={estilos.contenedor} edges={['top']}>
      <ScrollView contentContainerStyle={estilos.scroll}>
        <Text style={estilos.saludo}>Hola, {usuario?.nombre.split(' ')[0]} 👋</Text>

        <Tarjeta>
          <Text style={estilos.subtitulo}>Tu próximo turno</Text>
          {isLoading && <Text style={estilos.ayuda}>Cargando…</Text>}
          {!isLoading && !proximo && <Text style={estilos.ayuda}>No tenés turnos próximos.</Text>}
          {proximo && <TurnoCard turno={proximo} />}
        </Tarjeta>

        <Boton titulo="Sacar un turno" onPress={() => navigation.navigate('NuevoTurno')} />
        <Boton
          titulo="Ver mis turnos"
          variante="secundario"
          onPress={() => navigation.navigate('MisTurnos')}
          style={estilos.espacioArriba}
        />
      </ScrollView>
    </SafeAreaView>
  );
}

const estilos = StyleSheet.create({
  contenedor: { flex: 1, backgroundColor: colores.fondo },
  scroll: { padding: 20 },
  saludo: { fontSize: 22, fontWeight: '700', color: colores.texto, marginBottom: 16 },
  subtitulo: { fontSize: 15, fontWeight: '600', color: colores.texto, marginBottom: 10 },
  ayuda: { color: colores.textoSuave },
  espacioArriba: { marginTop: 10 },
});
