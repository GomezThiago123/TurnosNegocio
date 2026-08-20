import { useState } from 'react';
import { Modal, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useMutation } from '@tanstack/react-query';
import { ApiError, type TurnoConDetalle } from '@turnos/shared';
import { apiClient } from '../api/client';
import { colores } from '../theme/colores';
import { Boton } from './Boton';
import { SelectorDeHorario } from './SelectorDeHorario';

interface Props {
  turno: TurnoConDetalle | null;
  onCerrar: () => void;
  onConfirmado: () => void;
}

/**
 * Modal de reprogramación reutilizado tanto en "Mis turnos" (cliente, sobre
 * su propio turno) como en la Agenda (dueño, sobre cualquier turno) — la
 * única diferencia entre ambos casos la resuelve el backend según el rol.
 */
export function ReprogramarModal({ turno, onCerrar, onConfirmado }: Props) {
  const [inicioElegido, setInicioElegido] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const reprogramar = useMutation({
    mutationFn: () => apiClient.turnos.reprogramar(turno!.id, { fechaInicio: inicioElegido! }),
    onSuccess: () => {
      setInicioElegido(null);
      onConfirmado();
    },
    onError: (err) => setError(err instanceof ApiError ? err.message : 'No se pudo reprogramar el turno'),
  });

  return (
    <Modal visible={turno != null} animationType="slide" onRequestClose={onCerrar}>
      <SafeAreaView style={estilos.contenedor} edges={['top', 'bottom']}>
        <Text style={estilos.titulo}>Reprogramar turno</Text>
        {turno && (
          <Text style={estilos.subtitulo}>
            {turno.servicio.nombre} · {turno.cliente.nombre}
          </Text>
        )}

        {turno && (
          <SelectorDeHorario
            servicioId={turno.servicioId}
            duracionMinutos={turno.duracionMinutosSnapshot}
            seleccionado={inicioElegido}
            onSeleccionar={(inicio) => {
              setInicioElegido(inicio);
              setError(null);
            }}
          />
        )}

        {error && <Text style={estilos.error}>{error}</Text>}

        <View style={estilos.acciones}>
          <Boton
            titulo={reprogramar.isPending ? 'Guardando…' : 'Confirmar nuevo horario'}
            onPress={() => reprogramar.mutate()}
            disabled={!inicioElegido}
            cargando={reprogramar.isPending}
            style={estilos.botonFlex}
          />
          <Boton titulo="Cancelar" variante="secundario" onPress={onCerrar} style={estilos.botonFlex} />
        </View>
      </SafeAreaView>
    </Modal>
  );
}

const estilos = StyleSheet.create({
  contenedor: { flex: 1, backgroundColor: colores.fondo, padding: 20 },
  titulo: { fontSize: 20, fontWeight: '700', color: colores.texto },
  subtitulo: { fontSize: 14, color: colores.textoSuave, marginTop: 4, marginBottom: 20 },
  error: { color: colores.peligro, marginTop: 8 },
  acciones: { flexDirection: 'row', gap: 10, marginTop: 20 },
  botonFlex: { flex: 1 },
});
