# @turnos/mobile

App para celular (iOS/Android) con React Native + Expo. Mismo backend y
mismas funcionalidades que `@turnos/desktop` — ver
[../backend/README.md](../backend/README.md).

## Cómo correrla

```bash
# 1) Con el backend ya corriendo:
cd packages/backend && npm run dev

# 2) Configurar la URL del backend (ver sección siguiente)
cp packages/mobile/.env.example packages/mobile/.env
# completar EXPO_PUBLIC_API_URL con la IP de tu compu en la red

# 3) En otra terminal:
cd packages/mobile
npm run start
```

Se abre Expo Dev Tools en la terminal con un código QR. Con la app **Expo
Go** instalada en el celular (Android: Play Store: "Expo Go"; iOS: App
Store: "Expo Go") y el celular en la **misma red WiFi** que la compu, se
escanea el QR y la app se instala/corre al toque, sin compilar nada nativo.

## "localhost" no sirve desde el celular

Un celular físico no es la misma máquina que corre el backend: `localhost`
en el celular es el celular. Hay que poner la IP de la compu en la red WiFi:

```bash
# Linux
hostname -I
# macOS
ipconfig getifaddr en0
# Windows (buscar "Dirección IPv4")
ipconfig
```

y completar `EXPO_PUBLIC_API_URL=http://<esa-ip>:3001` en
`packages/mobile/.env` (no en `.env.example`, que es solo la plantilla).

## Estructura

```text
src/
├── api/          # Instancia de @turnos/shared con expo-secure-store
├── auth/         # Contexto de sesión (usuario logueado + token)
├── components/   # Boton, Campo, Tarjeta, TurnoCard, SelectorDeHorario...
├── navigation/    # Stack (login/registro) + Tabs por rol (React Navigation)
├── screens/
│   ├── cliente/   # Inicio, sacar turno, mis turnos
│   └── dueno/     # Agenda, servicios, horarios, bloqueos
├── theme/         # Paleta de colores (equivalente a las CSS variables de desktop)
└── utils/
```

## Decisiones para la defensa

- **Metro (el bundler de RN) necesita configuración extra para monorepos**
  que Vite no necesita: `metro.config.js` agrega la raíz del workspace a
  `watchFolders` (para que Fast Refresh reaccione a cambios en
  `packages/shared`) y ambos `node_modules` (el de este paquete y el de la
  raíz) a `resolver.nodeModulesPaths` (porque npm workspaces hoistea la
  mayoría de las dependencias a la raíz). Es la receta que documenta el
  propio Expo para monorepos.
- **`expo-secure-store` en vez de `AsyncStorage`** para el token: guarda el
  valor cifrado en el Keychain (iOS) / Keystore (Android) del dispositivo,
  en vez de en un archivo plano. Es asíncrono (a diferencia de
  `localStorage` en desktop) — por eso `crearApiClient` de `@turnos/shared`
  acepta `obtenerToken` como una función que puede devolver una `Promise`.
- **React Navigation con Stack + Tabs**, no Expo Router (file-based
  routing). Con rutas definidas explícitamente en código (como en
  `react-router-dom` en desktop) en vez de infligas por la estructura de
  carpetas — mismo modelo mental en las dos plataformas, más fácil de
  explicar en la defensa como "acá está el árbol de rutas completo".
- **Selectores de fecha/hora nativos** (`@react-native-community/datetimepicker`):
  no existe un `<input type="date">` en RN. En Android es un diálogo modal
  con su propio botón de confirmar; en iOS es un selector tipo rueda que
  queda visible hasta tocar "Listo" — por eso el manejo de "cuándo cerrar
  el picker" varía por plataforma en el código (`Platform.OS === 'ios'`).
- **Mismo `crearApiClient`, mismos componentes reutilizados entre roles**
  (`SelectorDeHorario`, `ReprogramarModal`) que en desktop — la duplicación
  real entre plataformas es solo la capa visual (JSX + `StyleSheet` en vez
  de HTML + CSS), no la lógica de negocio ni las llamadas a la API.

## Limitación conocida

No se pudo levantar un emulador/dispositivo real desde el entorno donde se
generó este código (sin GPU/pantalla). Se verificó con `npx expo export`
(bundling completo, sin conectar ningún dispositivo) y con `tsc --noEmit`;
probarla en un celular real o emulador queda pendiente de tu lado.
