import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { useAuth } from '../auth/AuthContext';
import { LoginScreen } from '../screens/LoginScreen';
import { RegisterScreen } from '../screens/RegisterScreen';
import { colores } from '../theme/colores';
import { ClienteTabs } from './ClienteTabs';
import { DuenoTabs } from './DuenoTabs';
import type { RootStackParamList } from './types';

const Stack = createNativeStackNavigator<RootStackParamList>();

/**
 * Mismo patrón que `ProtectedRoute` + navegación por rol en desktop, pero
 * con el idioma propio de React Navigation: en vez de "proteger" rutas
 * individuales, se cambia el árbol de navegación ENTERO según haya o no
 * sesión — es el patrón estándar de "auth flow" documentado por la propia
 * librería.
 */
export function RootNavigator() {
  const { usuario, cargando } = useAuth();

  if (cargando) {
    return (
      <View style={estilos.cargando}>
        <ActivityIndicator size="large" color={colores.primario} />
      </View>
    );
  }

  return (
    <NavigationContainer>
      <Stack.Navigator screenOptions={{ headerShown: false }}>
        {!usuario ? (
          <>
            <Stack.Screen name="Login" component={LoginScreen} />
            <Stack.Screen name="Registro" component={RegisterScreen} />
          </>
        ) : usuario.rol === 'DUENO' ? (
          <Stack.Screen name="Dueno" component={DuenoTabs} />
        ) : (
          <Stack.Screen name="Cliente" component={ClienteTabs} />
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
}

const estilos = StyleSheet.create({
  cargando: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colores.fondo },
});
