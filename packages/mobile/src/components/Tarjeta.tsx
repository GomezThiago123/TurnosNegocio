import type { ReactNode } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { colores, radio } from '../theme/colores';

interface Props {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
}

export function Tarjeta({ children, style }: Props) {
  return <View style={[estilos.tarjeta, style]}>{children}</View>;
}

const estilos = StyleSheet.create({
  tarjeta: {
    backgroundColor: colores.superficie,
    borderWidth: 1,
    borderColor: colores.borde,
    borderRadius: radio,
    padding: 16,
    marginBottom: 16,
  },
});
