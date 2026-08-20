# @turnos/desktop

App de escritorio (Windows/macOS/Linux) con Electron + Vite + React. Mismo
backend que la app mobile — ver [../backend/README.md](../backend/README.md).

## Cómo correrla

```bash
# 1) Con el backend ya corriendo (ver packages/backend/README.md):
cd packages/backend && npm run dev

# 2) En otra terminal:
cd packages/desktop
npm run dev
```

`electron-vite dev` levanta el dev server de Vite para el renderer (con hot
reload) y abre la ventana de Electron apuntando a ese dev server.

## Estructura

Sigue el layout estándar de `electron-vite`: tres "targets" de build, cada
uno con su propio contexto de ejecución y su propio `tsconfig`.

```text
src/
├── main/         # Proceso principal (Node): crea la ventana. tsconfig.node.json
├── preload/      # Puente renderer↔main (vacío en este proyecto — ver el
│                 # comentario en preload/index.ts). tsconfig.node.json
└── renderer/     # La app React (Chromium). tsconfig.web.json
    └── src/
        ├── api/          # Instancia de @turnos/shared con localStorage
        ├── auth/         # Contexto de sesión (usuario logueado + token)
        ├── components/   # TurnoCard, SelectorDeHorario, ReprogramarPanel...
        ├── layout/        # Sidebar + navegación según rol
        ├── pages/
        │   ├── cliente/   # Inicio, sacar turno, mis turnos
        │   └── dueno/     # Agenda, servicios, horarios, bloqueos
        └── utils/
```

## Decisiones para la defensa

- **`HashRouter`, no `BrowserRouter`**: la app empaquetada se carga con
  `loadFile()` sobre `file://`. Sin un servidor que resuelva rutas, un
  `BrowserRouter` rompería al refrescar o al navegar directo a una URL con
  path. `HashRouter` mantiene toda la ruta en el fragmento (después del
  `#`), que nunca dispara una carga de archivo nueva.
- **El renderer habla HTTP directo con el backend**, igual que lo haría una
  pestaña de navegador — no hay IPC entre el proceso principal y el
  renderer para nada relacionado a turnos (por eso `preload/index.ts` está
  vacío). Electron acá es, literalmente, "una ventana nativa alrededor de
  la SPA de React".
- **`@tanstack/react-query`** maneja loading/error/cache de cada pantalla
  en vez de reimplementar esos tres estados a mano en cada `useEffect`.
  `invalidateQueries` después de cada mutación (crear/cancelar/reprogramar)
  es lo que mantiene la UI sincronizada con lo que hay en el backend.
- **Token en `localStorage`**: el renderer de Electron es, a todos los
  efectos de seguridad de este TP, un navegador (Chromium con
  `contextIsolation` y `nodeIntegration: false`). Guardar el JWT en
  `localStorage` es la misma decisión que tomaría cualquier SPA. Un CSP
  restrictivo en `index.html` acota qué puede cargar/pedir la página.
- **El `package.json` de este paquete NO tiene `"type": "module"`** (a
  diferencia de `shared` y `backend`), aunque el resto del proyecto es ESM.
  Es intencional: `electron-vite` compila el proceso principal y el preload
  como CommonJS por default, y con `"type": "module"` el Node embebido de
  Electron interpreta mal ese `.js` (lo trata como ESM aunque el contenido
  sea CJS) y el proceso principal ni siquiera arranca (`electron.app` queda
  `undefined`). El renderer no se ve afectado — Vite empaqueta esa parte
  igual, sin importar este campo.
- **Toda la lógica de llamadas HTTP vive en `@turnos/shared`**
  (`crearApiClient`) — este paquete solo la instancia con `localStorage`
  como estrategia de token. La app mobile va a instanciar la misma fábrica
  con `SecureStore` en su lugar, sin reescribir un solo endpoint.
