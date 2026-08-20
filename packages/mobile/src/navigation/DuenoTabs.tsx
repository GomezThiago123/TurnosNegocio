import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Text } from 'react-native';
import { AgendaScreen } from '../screens/dueno/AgendaScreen';
import { BloqueosScreen } from '../screens/dueno/BloqueosScreen';
import { HorariosScreen } from '../screens/dueno/HorariosScreen';
import { ServiciosScreen } from '../screens/dueno/ServiciosScreen';
import { colores } from '../theme/colores';
import type { DuenoTabParamList } from './types';

const Tab = createBottomTabNavigator<DuenoTabParamList>();

function icono(emoji: string) {
  return () => <Text style={{ fontSize: 20 }}>{emoji}</Text>;
}

export function DuenoTabs() {
  return (
    <Tab.Navigator screenOptions={{ headerTintColor: colores.texto, tabBarActiveTintColor: colores.primario }}>
      <Tab.Screen name="Agenda" component={AgendaScreen} options={{ tabBarIcon: icono('📅') }} />
      <Tab.Screen name="Servicios" component={ServiciosScreen} options={{ tabBarIcon: icono('✂️') }} />
      <Tab.Screen
        name="Horarios"
        component={HorariosScreen}
        options={{ title: 'Horarios', tabBarIcon: icono('🕐') }}
      />
      <Tab.Screen name="Bloqueos" component={BloqueosScreen} options={{ tabBarIcon: icono('🚫') }} />
    </Tab.Navigator>
  );
}
