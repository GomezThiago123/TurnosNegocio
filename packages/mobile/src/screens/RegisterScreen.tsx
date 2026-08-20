import { useState } from 'react';
import { KeyboardAvoidingView, Platform, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { ApiError } from '@turnos/shared';
import { useAuth } from '../auth/AuthContext';
import { Boton } from '../components/Boton';
import { Campo } from '../components/Campo';
import { colores } from '../theme/colores';
import type { RootStackParamList } from '../navigation/types';

type Props = NativeStackScreenProps<RootStackParamList, 'Registro'>;

export function RegisterScreen({ navigation }: Props) {
  const { registrarse } = useAuth();
  const [nombre, setNombre] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  async function onSubmit() {
    setError(null);
    setEnviando(true);
    try {
      await registrarse(nombre, email, password);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'No se pudo crear la cuenta');
    } finally {
      setEnviando(false);
    }
  }

  return (
    <SafeAreaView style={estilos.contenedor}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={estilos.flex}>
        <View style={estilos.formulario}>
          <Text style={estilos.titulo}>Crear cuenta</Text>
          <Text style={estilos.ayuda}>El registro público siempre crea una cuenta de cliente.</Text>

          <Campo etiqueta="Nombre" value={nombre} onChangeText={setNombre} />
          <Campo etiqueta="Email" value={email} onChangeText={setEmail} keyboardType="email-address" />
          <Campo etiqueta="Contraseña" value={password} onChangeText={setPassword} secureTextEntry />

          {error && <Text style={estilos.error}>{error}</Text>}

          <Boton titulo="Registrarme" onPress={onSubmit} cargando={enviando} />

          <Text style={estilos.enlace} onPress={() => navigation.navigate('Login')}>
            ¿Ya tenés cuenta? <Text style={estilos.enlaceDestacado}>Iniciá sesión</Text>
          </Text>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const estilos = StyleSheet.create({
  contenedor: { flex: 1, backgroundColor: colores.fondo },
  flex: { flex: 1, justifyContent: 'center' },
  formulario: { padding: 24, gap: 14 },
  titulo: { fontSize: 22, fontWeight: '700', color: colores.texto, textAlign: 'center' },
  error: { color: colores.peligro },
  enlace: { textAlign: 'center', color: colores.textoSuave, marginTop: 6 },
  enlaceDestacado: { color: colores.primario, fontWeight: '600' },
  ayuda: { textAlign: 'center', color: colores.textoSuave, fontSize: 13 },
});
