// Misma paleta que packages/desktop/src/renderer/src/styles/global.css, para
// que se sienta la misma app en las dos plataformas. Acá no hay CSS: React
// Native estiliza con objetos JS vía `StyleSheet.create`, así que estos
// valores se importan donde haga falta en vez de vivir en variables CSS.
export const colores = {
  fondo: '#f4f5f7',
  superficie: '#ffffff',
  borde: '#dfe3e8',
  texto: '#1f2430',
  textoSuave: '#6b7280',
  primario: '#4f46e5',
  primarioTexto: '#ffffff',
  peligro: '#dc2626',
  peligroSuave: '#fee2e2',
  exito: '#16a34a',
  exitoSuave: '#dcfce7',
} as const;

export const radio = 10;
