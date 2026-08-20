// Metro (el bundler de React Native) no tiene, por defecto, el mismo
// comportamiento "monorepo-aware" que Vite: hay que decirle explícitamente
// que preste atención a archivos fuera de esta carpeta (para que
// @turnos/shared con hot-reload funcione) y dónde buscar node_modules,
// porque npm workspaces hoistea la mayoría de las dependencias a la raíz
// del monorepo, no a packages/mobile/node_modules.
//
// Esta es la receta estándar que documenta el propio Expo para monorepos:
// https://docs.expo.dev/guides/monorepos/
const { getDefaultConfig } = require('expo/metro-config');
const path = require('node:path');

const projectRoot = __dirname;
const workspaceRoot = path.resolve(projectRoot, '../..');

const config = getDefaultConfig(projectRoot);

// 1) Observar todo el monorepo, no solo packages/mobile, para que Metro
//    reaccione a cambios en packages/shared/src (Fast Refresh incluido).
config.watchFolders = [workspaceRoot];

// 2) Buscar node_modules tanto acá como en la raíz del workspace (donde
//    npm hoistea la mayoría de las dependencias compartidas).
config.resolver.nodeModulesPaths = [
  path.resolve(projectRoot, 'node_modules'),
  path.resolve(workspaceRoot, 'node_modules'),
];

module.exports = config;
