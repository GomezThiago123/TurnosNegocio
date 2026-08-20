import { StyleSheet, Text, TextInput, View, type TextInputProps } from 'react-native';
import { colores } from '../theme/colores';

interface Props extends TextInputProps {
  etiqueta: string;
}

export function Campo({ etiqueta, style, ...resto }: Props) {
  return (
    <View style={estilos.contenedor}>
      <Text style={estilos.etiqueta}>{etiqueta}</Text>
      <TextInput
        style={[estilos.input, style]}
        placeholderTextColor={colores.textoSuave}
        autoCapitalize="none"
        {...resto}
      />
    </View>
  );
}

const estilos = StyleSheet.create({
  contenedor: { gap: 6 },
  etiqueta: { fontSize: 13, color: colores.textoSuave },
  input: {
    borderWidth: 1,
    borderColor: colores.borde,
    borderRadius: 8,
    paddingVertical: 10,
    paddingHorizontal: 12,
    fontSize: 15,
    color: colores.texto,
    backgroundColor: colores.superficie,
  },
});
