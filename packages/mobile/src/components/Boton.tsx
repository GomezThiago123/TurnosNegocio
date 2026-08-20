import { ActivityIndicator, Pressable, StyleSheet, Text, type StyleProp, type ViewStyle } from 'react-native';
import { colores } from '../theme/colores';

type Variante = 'primario' | 'secundario' | 'peligro';

interface Props {
  titulo: string;
  onPress: () => void;
  variante?: Variante;
  pequeno?: boolean;
  disabled?: boolean;
  cargando?: boolean;
  style?: StyleProp<ViewStyle>;
}

export function Boton({ titulo, onPress, variante = 'primario', pequeno, disabled, cargando, style }: Props) {
  const deshabilitado = disabled || cargando;

  return (
    <Pressable
      onPress={onPress}
      disabled={deshabilitado}
      style={({ pressed }) => [
        estilos.base,
        estilos[variante],
        pequeno && estilos.pequeno,
        deshabilitado && estilos.deshabilitado,
        pressed && !deshabilitado && estilos.presionado,
        style,
      ]}
    >
      {cargando ? (
        <ActivityIndicator color={variante === 'primario' ? colores.primarioTexto : colores.texto} size="small" />
      ) : (
        <Text style={[estilos.texto, estilos[`texto_${variante}`], pequeno && estilos.textoPequeno]}>{titulo}</Text>
      )}
    </Pressable>
  );
}

const estilos = StyleSheet.create({
  base: {
    paddingVertical: 12,
    paddingHorizontal: 18,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
  },
  primario: { backgroundColor: colores.primario },
  secundario: { backgroundColor: colores.fondo, borderWidth: 1, borderColor: colores.borde },
  peligro: { backgroundColor: colores.peligroSuave },
  pequeno: { paddingVertical: 7, paddingHorizontal: 12 },
  deshabilitado: { opacity: 0.5 },
  presionado: { opacity: 0.85 },
  texto: { fontWeight: '600', fontSize: 15 },
  texto_primario: { color: colores.primarioTexto },
  texto_secundario: { color: colores.texto },
  texto_peligro: { color: colores.peligro },
  textoPequeno: { fontSize: 13 },
});
