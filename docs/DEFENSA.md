# Guía para la defensa

Chuleta de estudio: por qué se tomó cada decisión importante, a qué pregunta
del tribunal responde, y dónde está el código que la implementa. No
reemplaza a [ARQUITECTURA.md](./ARQUITECTURA.md) ni a
[MODELO_DE_DATOS.md](./MODELO_DE_DATOS.md) — los resume y les agrega el
ángulo de "cómo lo explico si me preguntan".

## 1. El pitch de 30 segundos

Sistema de turnos para una peluquería con un solo profesional. Dos roles
(cliente/dueño) sobre el mismo backend (Node + Express + Prisma + SQLite),
consumido por dos frontends — Electron/Vite para escritorio y React
Native/Expo para celular — que comparten entre sí tipos, validaciones y la
lógica de cálculo de disponibilidad a través de un paquete común
(`@turnos/shared`), para que sea imposible que las dos apps calculen "qué
horarios están libres" de manera distinta.

## 2. Por qué el alcance es tan acotado (y por qué eso es una decisión, no una limitación)

- **Un solo profesional, sin multi-empleado ni multi-sucursal.** Simplifica
  el modelo de datos y el cálculo de disponibilidad: un turno ocupado
  bloquea ese horario para todos, no hace falta modelar "recursos". Si
  preguntan "¿y si hubiera varios peluqueros?": se agregaría una entidad
  `Empleado`, el `Turno` pasaría a tener `empleadoId`, y `validarDisponibilidad`
  filtraría turnos ocupados *por empleado* en vez de globalmente — el resto
  del diseño no cambiaría demasiado.
- **Solo turnos**: sin stock, caja ni facturación, aunque el servicio tiene
  un precio informativo. Está en el enunciado del TP, pero también es una
  decisión de "hacer una cosa bien" en vez de abarcar de más.
- **Autenticación simple**, sin recuperación de contraseña ni OAuth: no
  aporta a defender el problema de negocio (turnos), agrega superficie.

## 3. Arquitectura: por qué monorepo con 4 paquetes

Ver [ARQUITECTURA.md](./ARQUITECTURA.md) para el detalle completo. La idea
central que hay que poder decir con confianza:

> "`@turnos/shared` es TypeScript puro sin nada específico de Node, browser
> ni React Native. Ahí vive todo lo que **no debería duplicarse**: los
> tipos que viajan por la API, las validaciones (zod) y el cálculo de
> disponibilidad. Backend, desktop y mobile lo importan directamente como
> paquete del workspace — no hay build/publish de por medio."

Si preguntan "¿por qué no un backend BFF por plataforma" o "¿por qué no
GraphQL": la superficie de la API es chica (7 recursos), REST + un cliente
tipado a mano ya da type-safety de punta a punta sin la complejidad
adicional de generar un schema.

## 4. El modelo de datos: las decisiones más discutibles

Cinco entidades (`Usuario`, `Servicio`, `HorarioAtencion`, `Bloqueo`,
`Turno`) — detalle completo en [MODELO_DE_DATOS.md](./MODELO_DE_DATOS.md).
Las tres que más se van a cuestionar:

1. **`Turno.fechaFin` se guarda, no se calcula al vuelo.** Permite
   chequear superposición con un solo `WHERE fechaInicio < :fin AND
   fechaFin > :inicio` en SQL. El trade-off (un campo "derivado"
   persistido) se cubre recalculándolo siempre en el backend, nunca
   confiando en lo que mande el cliente.
2. **Snapshots de duración/precio en el turno**
   (`duracionMinutosSnapshot`, `precioSnapshot`). Si el dueño edita el
   servicio después, los turnos ya reservados no cambian retroactivamente.
   Reprogramar usa el snapshot, no la duración actual del servicio — y
   esto se propaga hasta el frontend: `GET /api/disponibilidad` acepta un
   `duracionMinutos` opcional para que la pantalla de reprogramar
   previsualice con la duración correcta.
3. **`activo` en Servicio / `estado` en Turno, en vez de `DELETE`.**
   Soft-delete para no romper el historial. Un turno `CANCELADO` libera el
   horario pero se conserva como registro (para "ver historial" y para que
   el dueño vea cancelaciones).

## 5. La disponibilidad: el corazón del sistema (probablemente el foco de más preguntas)

Vive en `packages/shared/src/availability/`, dos funciones:

- **`validarDisponibilidad`**: la función AUTORITATIVA. Recibe un rango
  `[inicio, fin)` y decide si es válido chequeando, en orden: (a) que caiga
  DENTRO COMPLETO de una franja de `HorarioAtencion` de ese día de la
  semana — no alcanza con que el inicio esté en horario, si el servicio
  dura más que lo que queda de franja se rechaza; (b) que no choque con un
  `Bloqueo`; (c) que no choque con otro turno `CONFIRMADO`.
- **`calcularHorariosDisponibles`**: arma la grilla que ve el usuario
  probando candidatos cada `pasoMinutos`, pero **reutiliza
  `validarDisponibilidad` para cada candidato** en vez de tener su propia
  lógica de superposición. Esto es lo más importante para defender: *no
  hay dos implementaciones de "qué es válido" que puedan desincronizarse*.

Preguntas típicas:
- **"¿Por qué intervalos semiabiertos `[inicio, fin)`?"** Para que un turno
  que termina a las 10:00 no choque con uno que arranca a las 10:00 — es el
  comportamiento esperado de una agenda.
- **"¿Cómo evitan que dos clientes reserven el mismo horario al mismo
  tiempo?"** `crearTurno`/`reprogramarTurno` en el backend corren la
  lectura de disponibilidad y la escritura del turno dentro de un mismo
  `prisma.$transaction` (`packages/backend/src/turnos/turnos.controller.ts`).
  Esto no lo hace matemáticamente imposible en cualquier motor de base de
  datos, pero con SQLite (que serializa escrituras a nivel de archivo)
  reduce la ventana de carrera a un caso de laboratorio — es una limitación
  conocida y documentada, no algo que se pasó por alto.
- **"¿Está probado?"** Sí — 13 tests unitarios en
  `packages/shared/src/availability/*.test.ts` cubren superposición,
  turnos consecutivos que NO deben chocar, el caso límite de un servicio
  que "cruza" el hueco entre dos franjas, bloqueos, y filtrado de horarios
  ya pasados. Además se verificó en vivo contra el backend real: crear un
  turno, intentar duplicarlo y recibir 409 `SUPERPUESTO_CON_OTRO_TURNO`.

## 6. Backend: por qué Express + Prisma + SQLite

- **Express**: sin "magia", cada ruta se puede leer y explicar línea por
  línea — bueno para una defensa oral.
- **Prisma**: `prisma/schema.prisma` es a la vez el modelo de datos y su
  documentación; genera migraciones y tipos TS automáticamente.
- **SQLite**: un archivo, cero infraestructura para levantar el proyecto.
- **Autenticación**: JWT firmado al hacer login, verificado en
  `middlewares/auth.ts`. `requireRole('DUENO')` en las rutas que lo
  necesitan. Autorización más fina (un cliente solo puede tocar sus propios
  turnos) se resuelve DENTRO del controller, comparando `turno.clienteId`
  contra `req.usuario.id` — no se puede resolver solo con middleware porque
  depende de un dato que recién se conoce al leer el turno de la base.
- **Simplificación deliberada**: todo requiere estar logueado salvo
  `/auth/login` y `/auth/registro`. No hay "catálogo público" sin cuenta.

## 7. Por qué "compartir código" no quedó en un enunciado vacío

Tres cosas *concretas* viven en `@turnos/shared` y se usan igual en las 3
apps (backend, desktop, mobile):

1. **Tipos** (`Usuario`, `Servicio`, `Turno`, etc.) — si el backend cambia
   un campo, los frontends rompen en tiempo de compilación, no en runtime.
2. **Validaciones (zod)** — la MISMA regla ("la duración debe ser
   positiva") se evalúa en el backend (donde de verdad se hace cumplir) y
   en los formularios de los frontends (feedback antes de golpear la red).
3. **`crearApiClient`** — una fábrica que devuelve un método por endpoint,
   tipado. Cada plataforma la instancia con su propia estrategia de token:
   `localStorage` en desktop, `expo-secure-store` en mobile. Por eso
   `obtenerToken` en el cliente compartido puede devolver una `Promise`
   (SecureStore es asíncrono, `localStorage` no) — la abstracción se pensó
   para el caso más restrictivo desde el principio.

La disponibilidad (punto 5) es la cuarta cosa compartida, y la más
importante conceptualmente.

## 8. Desktop (Electron + Vite): decisiones puntuales

- **`HashRouter`, no `BrowserRouter`**: la app empaquetada carga vía
  `file://` sin servidor que resuelva rutas — `HashRouter` nunca dispara
  una carga de archivo nueva al navegar.
- **Sin IPC**: el renderer habla HTTP directo con el backend, como
  cualquier pestaña de navegador. `preload/index.ts` está vacío a
  propósito (documentado el porqué ahí mismo).
- **`@tanstack/react-query`**: loading/error/cache de cada pantalla sin
  reimplementarlo a mano; `invalidateQueries` después de cada mutación
  mantiene todo sincronizado.

## 9. Mobile (React Native + Expo): decisiones puntuales

- **Metro necesita configuración manual para monorepos** que Vite no
  necesita (`metro.config.js`: `watchFolders` + `resolver.nodeModulesPaths`
  apuntando también a la raíz del workspace). Es la diferencia más técnica
  entre las dos apps y vale la pena poder explicarla: Vite detecta
  automáticamente que un paquete symlinkeado de un workspace es "código
  fuente propio"; Metro no, hay que decírselo.
- **React Navigation (Stack + Tabs) en vez de Expo Router**: rutas
  explícitas en código, mismo modelo mental que `react-router-dom` en
  desktop, más fácil de explicar sin tener que meter la convención extra de
  "la estructura de carpetas define las rutas".
- **`expo-secure-store`** en vez de `AsyncStorage`: cifrado (Keychain/
  Keystore del SO), apropiado para guardar un JWT.
- **Selectores de fecha/hora nativos** porque no existe `<input type=date>`
  en RN; el comportamiento de cuándo cerrarlos difiere por plataforma
  (Android tiene su propio botón de confirmar en el diálogo nativo; iOS
  queda abierto hasta tocar "Listo").

## 10. Bugs reales encontrados en el camino (buena respuesta a "¿cómo depurás algo que no viste nunca?")

- **Electron no arrancaba** (`electron.app` era `undefined`): el
  `package.json` de desktop tenía `"type": "module"`, pero `electron-vite`
  compila el proceso principal como CommonJS por default. El Node embebido
  de Electron interpretaba mal el `.js` resultante. Se sacó ese campo en
  ese paquete puntual — documentado en `packages/desktop/README.md`.
- **Versiones de dependencias**: en vez de escribir versiones "de memoria"
  en los `package.json`, se resolvieron con las herramientas oficiales
  (`npx expo install` para mobile) o se verificaron contra el registry de
  npm antes de fijarlas (`electron-vite` necesitaba v5, no v2, para
  soportar Vite 6). Buena práctica a mencionar: no confiar en versiones de
  memoria, verificarlas.

## 11. Qué se probó, y qué NO (ser honesto sobre esto suma, no resta)

| Capa | Cómo se verificó |
|---|---|
| Lógica de disponibilidad | 13 tests unitarios (vitest) |
| Backend | Levantado real + probado con curl: login, CRUD, crear turno, **rechazo de superposición (409)**, reprogramar, cancelar, autorización por rol (403) |
| Desktop | `tsc --noEmit` limpio + `electron-vite build` real (123 módulos, incluye `@turnos/shared`) |
| Mobile | `tsc --noEmit` limpio + `npx expo export` real para Android (953 módulos) y web (617 módulos) |
| Desktop/mobile en un dispositivo/ventana real | **No verificado** — el entorno de desarrollo no tiene GPU/pantalla. Corrido y confirmado por el alumno antes de la defensa. |

## 12. Preguntas trampa y respuestas cortas

- **"¿Por qué no Redux/Zustand?"** El estado que importa es del servidor
  (turnos, servicios), y eso lo maneja react-query. El estado de UI local
  es chico y vive bien en `useState`/Context (auth). Agregar una librería
  de estado global no resolvería un problema que no existe acá.
- **"¿Por qué SQLite y no Postgres/MySQL?"** Cero infraestructura para
  correr el TP; para producción real con más de un escritor concurrente
  sería la primera pieza a migrar (Prisma hace ese cambio de motor
  relativamente mecánico, es casi solo cambiar el `provider` del datasource).
- **"¿Qué pasa si el dueño quiere dos peluqueros?"** Ver punto 2 — se
  agrega `Empleado`, `Turno.empleadoId`, y el filtro de "turnos ocupados"
  pasa a ser por empleado.
- **"¿Por qué el registro público no puede crear un DUEÑO?"** Se asume un
  solo negocio con un solo dueño, creado una vez por seed/script. Permitir
  que cualquiera se registre como dueño no tiene sentido de negocio acá.
- **"¿Cómo se prueba que las dos apps ven lo mismo?"** Las dos hablan con
  la misma instancia de backend por HTTP — no hay estado local que se
  pueda desincronizar. Sacar un turno desde mobile y verlo aparecer en la
  agenda de desktop (con "Actualizar"/re-fetch) es la demo más directa.

## 13. Limitaciones conocidas (mencionarlas de entrada quita que las encuentren ellos)

- No hay soporte multi-timezone: se asume que backend y clientes corren en
  la misma zona horaria (documentado en `disponibilidad.ts`).
- La condición de carrera en alta concurrencia no está 100% cerrada (ver
  punto 5) — mitigada, no eliminada matemáticamente.
- Sin tests de integración HTTP automatizados en el backend (la cobertura
  fuerte está en la lógica pura de `shared`; el backend se verificó
  manualmente end-to-end). Se podría agregar con `supertest` + una base de
  datos de test como siguiente paso.
- `COMPLETADO` existe como estado posible de `Turno` pero no se asigna
  automáticamente en ningún lado — el "historial" se arma comparando
  fechas contra el momento actual, no por estado.
