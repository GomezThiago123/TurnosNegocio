// Este proyecto no necesita comunicación IPC entre el proceso principal y el
// renderer: el renderer habla directo con el backend por HTTP (fetch), igual
// que lo haría una pestaña de navegador — ver docs/ARQUITECTURA.md. Se deja
// este preload mínimo (en vez de sacarlo directamente) para tener el lugar
// ya preparado si en el futuro hiciera falta exponer algo del proceso
// principal de forma segura vía `contextBridge` (notificaciones nativas,
// diálogos de archivos, etc.).
export {};
