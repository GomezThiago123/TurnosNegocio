import { useState } from 'react';
import { ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ApiError } from '@turnos/shared';
import { apiClient } from '../../api/client';
import { Boton } from '../../components/Boton';
import { Campo } from '../../components/Campo';
import { Tarjeta } from '../../components/Tarjeta';
import { colores } from '../../theme/colores';

export function ServiciosScreen() {
  const queryClient = useQueryClient();
  const [verInactivos, setVerInactivos] = useState(false);
  const [nombre, setNombre] = useState('');
  const [duracionMinutos, setDuracionMinutos] = useState('30');
  const [precio, setPrecio] = useState('');
  const [error, setError] = useState<string | null>(null);

  const { data: servicios, isLoading } = useQuery({
    queryKey: ['servicios', { todos: verInactivos }],
    queryFn: () => apiClient.servicios.listar(verInactivos),
  });

  const invalidarServicios = () => queryClient.invalidateQueries({ queryKey: ['servicios'] });

  const crear = useMutation({
    mutationFn: () =>
      apiClient.servicios.crear({
        nombre,
        duracionMinutos: Number(duracionMinutos),
        precio: precio.trim() === '' ? null : Number(precio),
      }),
    onSuccess: () => {
      setNombre('');
      setDuracionMinutos('30');
      setPrecio('');
      invalidarServicios();
    },
    onError: (err) => setError(err instanceof ApiError ? err.message : 'No se pudo crear el servicio'),
  });

  const cambiarActivo = useMutation({
    mutationFn: ({ id, activo }: { id: number; activo: boolean }) =>
      activo ? apiClient.servicios.actualizar(id, { activo: true }) : apiClient.servicios.desactivar(id),
    onSuccess: invalidarServicios,
  });

  function onSubmit() {
    setError(null);
    crear.mutate();
  }

  return (
    <SafeAreaView style={estilos.contenedor} edges={['top']}>
      <ScrollView contentContainerStyle={estilos.scroll}>
        <Text style={estilos.titulo}>Servicios</Text>

        <Tarjeta>
          <Text style={estilos.subtitulo}>Nuevo servicio</Text>
          <View style={estilos.formulario}>
            <Campo etiqueta="Nombre" value={nombre} onChangeText={setNombre} placeholder="Corte" />
            <Campo
              etiqueta="Duración (min)"
              value={duracionMinutos}
              onChangeText={setDuracionMinutos}
              keyboardType="number-pad"
            />
            <Campo
              etiqueta="Precio (opcional)"
              value={precio}
              onChangeText={setPrecio}
              keyboardType="decimal-pad"
            />
            {error && <Text style={estilos.error}>{error}</Text>}
            <Boton titulo="Agregar" onPress={onSubmit} cargando={crear.isPending} />
          </View>
        </Tarjeta>

        <View style={estilos.encabezadoLista}>
          <Text style={estilos.subtitulo}>Servicios existentes</Text>
          <View style={estilos.switchFila}>
            <Text style={estilos.switchTexto}>Ver inactivos</Text>
            <Switch value={verInactivos} onValueChange={setVerInactivos} />
          </View>
        </View>

        {isLoading && <Text style={estilos.ayuda}>Cargando…</Text>}

        {servicios?.map((s) => (
          <Tarjeta key={s.id} style={estilos.filaServicio}>
            <View style={estilos.flex}>
              <Text style={estilos.servicioNombre}>{s.nombre}</Text>
              <Text style={estilos.ayuda}>
                {s.duracionMinutos} min {s.precio != null ? `· $${s.precio}` : ''} ·{' '}
                {s.activo ? 'Activo' : 'Inactivo'}
              </Text>
            </View>
            <Boton
              titulo={s.activo ? 'Desactivar' : 'Reactivar'}
              pequeno
              variante="secundario"
              onPress={() => cambiarActivo.mutate({ id: s.id, activo: !s.activo })}
            />
          </Tarjeta>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}

const estilos = StyleSheet.create({
  contenedor: { flex: 1, backgroundColor: colores.fondo },
  scroll: { padding: 20 },
  titulo: { fontSize: 20, fontWeight: '700', color: colores.texto, marginBottom: 16 },
  subtitulo: { fontSize: 15, fontWeight: '600', color: colores.texto, marginBottom: 10 },
  ayuda: { color: colores.textoSuave, fontSize: 13 },
  error: { color: colores.peligro },
  formulario: { gap: 12 },
  encabezadoLista: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 },
  switchFila: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  switchTexto: { color: colores.textoSuave, fontSize: 13 },
  filaServicio: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  servicioNombre: { fontWeight: '600', color: colores.texto },
  flex: { flex: 1 },
});
