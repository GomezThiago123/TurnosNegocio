import { join } from 'node:path';
import { app, BrowserWindow } from 'electron';

function crearVentanaPrincipal(): void {
  const ventana = new BrowserWindow({
    width: 1280,
    height: 800,
    show: false,
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
    },
  });

  ventana.once('ready-to-show', () => ventana.show());

  // `electron-vite dev` levanta un dev server de Vite (con hot-reload) y le
  // pasa su URL acá en ELECTRON_RENDERER_URL. En producción (app empaquetada)
  // esa variable no existe y se carga el HTML ya buildeado desde disco.
  const urlDelDevServer = process.env.ELECTRON_RENDERER_URL;
  if (!app.isPackaged && urlDelDevServer) {
    ventana.loadURL(urlDelDevServer);
    ventana.webContents.openDevTools();
  } else {
    ventana.loadFile(join(__dirname, '../renderer/index.html'));
  }
}

app.whenReady().then(() => {
  crearVentanaPrincipal();

  app.on('activate', () => {
    // macOS: click en el ícono del dock sin ninguna ventana abierta.
    if (BrowserWindow.getAllWindows().length === 0) crearVentanaPrincipal();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
