import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Text } from 'react-native';
import { ClienteHomeScreen } from '../screens/cliente/ClienteHomeScreen';
import { MisTurnosScreen } from '../screens/cliente/MisTurnosScreen';
import { NuevoTurnoScreen } from '../screens/cliente/NuevoTurnoScreen';
import { colores } from '../theme/colores';
import type { ClienteTabParamList } from './types';

const Tab = createBottomTabNavigator<ClienteTabParamList>();

function icono(emoji: string) {
  return () => <Text style={{ fontSize: 20 }}>{emoji}</Text>;
}

export function ClienteTabs() {
  return (
    <Tab.Navigator screenOptions={{ headerTintColor: colores.texto, tabBarActiveTintColor: colores.primario }}>
      <Tab.Screen name="Inicio" component={ClienteHomeScreen} options={{ tabBarIcon: icono('🏠') }} />
      <Tab.Screen
        name="NuevoTurno"
        component={NuevoTurnoScreen}
        options={{ title: 'Sacar turno', tabBarIcon: icono('➕') }}
      />
      <Tab.Screen
        name="MisTurnos"
        component={MisTurnosScreen}
        options={{ title: 'Mis turnos', tabBarIcon: icono('📋') }}
      />
    </Tab.Navigator>
  );
}
