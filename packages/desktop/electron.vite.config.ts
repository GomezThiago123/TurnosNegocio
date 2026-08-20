import { resolve } from 'node:path';
import react from '@vitejs/plugin-react';
import { defineConfig, externalizeDepsPlugin } from 'electron-vite';

export default defineConfig({
  // Proceso principal: corre en Node, así que las dependencias de
  // node_modules se dejan "externas" (require normal) en vez de
  // empaquetarlas — no tiene sentido bundlear Electron mismo.
  main: {
    plugins: [externalizeDepsPlugin()],
  },
  preload: {
    plugins: [externalizeDepsPlugin()],
  },
  // Renderer: una app React normal. `@turnos/shared` se resuelve como
  // paquete del workspace (symlink en node_modules) — Vite lo detecta y lo
  // trata como código fuente propio (lo transforma con esbuild), no como
  // una dependencia externa ya compilada.
  renderer: {
    root: 'src/renderer',
    resolve: {
      alias: {
        '@': resolve('src/renderer/src'),
      },
    },
    plugins: [react()],
  },
});
