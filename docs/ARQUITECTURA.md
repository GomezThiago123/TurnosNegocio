# Arquitectura del proyecto

> Alcance de este documento: puntos 1 y 2 del trabajo práctico — estructura de carpetas y
> decisiones de arquitectura. El modelo de datos detallado está en
> [MODELO_DE_DATOS.md](./MODELO_DE_DATOS.md).

## Supuestos de alcance (para poder defenderlos)

- **Un solo negocio, un solo profesional atendiendo.** No hay múltiples empleados ni
  múltiples sucursales. Esto simplifica el cálculo de disponibilidad: un turno ocupado
  bloquea ese horario *para todos*, no hace falta modelar "recursos".
- **Solo turnos.** No hay stock, caja ni facturación (aunque el servicio puede tener un
  precio informativo).
- **Autenticación simple** con email + password y dos roles (`CLIENTE`, `DUENO`), sin
  recuperación de contraseña ni OAuth — no aporta valor a la defensa del TP y agrega
  complejidad evitable.

## Estructura de carpetas (monorepo)

```text
turnos-peluqueria/
├── package.json                 # raíz del monorepo (npm workspaces)
├── tsconfig.base.json           # configuración TS compartida por todos los packages
├── docs/
│   ├── ARQUITECTURA.md
│   └── MODELO_DE_DATOS.md
└── packages/
    ├── shared/                  # @turnos/shared — tipos y lógica compartida
    │   ├── src/
    │   │   ├── types/           # User, Service, Appointment, WorkingHours, BlockedSlot...
    │   │   ├── schemas/         # validaciones con zod (una sola definición de "qué es válido")
    │   │   ├── availability/    # cálculo de horarios disponibles + detección de solapamiento
    │   │   └── index.ts
    │   ├── package.json
    │   └── tsconfig.json
    │
    ├── backend/                 # API REST — Node + Express + Prisma + SQLite
    │   ├── prisma/
    │   │   ├── schema.prisma    # el modelo de datos, declarativo
    │   │   └── migrations/
    │   ├── src/
    │   │   ├── routes/
    │   │   ├── controllers/
    │   │   ├── middlewares/     # auth (JWT), manejo de errores
    │   │   ├── services/        # lógica de negocio (usa @turnos/shared)
    │   │   └── index.ts
    │   ├── package.json
    │   └── tsconfig.json
    │
    ├── desktop/                 # Electron + Vite + React
    │   ├── electron/            # proceso main de Electron (ventana nativa)
    │   ├── src/
    │   │   ├── pages/
    │   │   │   ├── cliente/
    │   │   │   └── dueno/
    │   │   ├── components/
    │   │   ├── api/             # cliente HTTP hacia el backend (usa @turnos/shared)
    │   │   └── main.tsx
    │   ├── package.json
    │   └── vite.config.ts
    │
    └── mobile/                  # React Native con Expo
        ├── src/
        │   ├── screens/
        │   │   ├── cliente/
        │   │   └── dueno/
        │   ├── components/
        │   └── api/
        ├── package.json
        └── app.json
```

## Decisiones y por qué

### 1. Monorepo con npm workspaces

Un solo repositorio con varios `package.json`, uno por paquete, enlazados entre sí por
`npm install` (crea symlinks en `node_modules`, no hace falta publicar nada a un
registry). Ventajas para este proyecto:

- `packages/shared` se edita una vez y el cambio está disponible al instante en
  `backend`, `desktop` y `mobile` sin publicar versiones ni copiar/pegar código.
- Un solo repo, un solo historial de git, más fácil de entregar y de mostrar en la
  defensa.
- Alternativa descartada: repos separados + paquete npm publicado. Es la práctica
  "real" en empresas grandes, pero agrega fricción (versionado, publicación) que no
  aporta nada a un TP.

### 2. `packages/shared`: por qué existe y qué NO debe tener

Es TypeScript puro, sin nada específico de Node (`fs`, `path`), del navegador (`window`,
`document`) ni de React Native. Esa restricción es intencional: así el mismo código
corre sin cambios en tres entornos de ejecución distintos (Node en el backend, Chromium
en Electron/navegador, Hermes en React Native).

Contiene tres cosas:

- **Tipos/interfaces**: el "contrato" de los datos que viajan por la API (`Service`,
  `Appointment`, etc.). Si el backend cambia un campo, TypeScript avisa con error de
  compilación en los frontends que ya no coinciden con el contrato.
- **Esquemas de validación (zod)**: las mismas reglas ("la duración debe ser positiva",
  "el email debe tener formato válido") se evalúan en el backend (ahí es donde
  *realmente* se hacen cumplir) y en los frontends (para dar feedback instantáneo antes
  de golpear la red). Una sola definición evita que backend y frontend "diverjan" en
  qué consideran válido.
- **Cálculo de disponibilidad y detección de solapamiento**: funciones puras (reciben
  datos, devuelven datos, sin acceso a base de datos ni red). El backend las usa para
  decidir si puede guardar un turno; los frontends las pueden usar para pintar en
  pantalla qué horarios mostrar como disponibles *antes* de confirmar. Es la pieza más
  importante para defender en la facultad: "la disponibilidad se calcula en un solo
  lugar del código, no hay dos implementaciones que puedan quedar desincronizadas".

### 3. Backend: Express + Prisma + SQLite

- **Express**: mínimo, explícito, fácil de explicar ruta por ruta sin "magia" — bueno
  para una defensa oral.
- **Prisma** como ORM: el archivo `schema.prisma` es a la vez la definición del modelo
  de datos *y* la documentación de ese modelo (se puede mostrar tal cual en la
  defensa). Prisma genera las migraciones SQL y los tipos TypeScript del modelo
  automáticamente a partir de ese schema, evitando mantener eso a mano.
- **SQLite**: la base de datos es un único archivo (`dev.db`), no requiere instalar ni
  levantar un servidor de base de datos aparte. Ideal para desarrollo y para que
  cualquiera pueda clonar el repo y correrlo sin infraestructura extra.

### 4. Desktop: Electron + Vite + React

La app de escritorio es, en el fondo, la misma aplicación React que correría en un
navegador (durante el desarrollo se puede abrir directamente en Chrome apuntando al
servidor de Vite). Electron agrega una ventana nativa y permite empaquetarla como
ejecutable, pero no cambia la lógica de la app: sigue hablando con el backend por HTTP,
igual que lo haría una pestaña de navegador.

### 5. Mobile: React Native con Expo

Expo permite levantar la app en un celular real escaneando un QR, sin instalar Android
Studio ni Xcode — reduce muchísimo la fricción para desarrollar y para que el docente
pueda probarla. Sigue siendo React Native "normal" (no es un framework distinto); para
el alcance de este proyecto no se necesita ningún módulo nativo custom que Expo no
soporte.

La UI de mobile es un código aparte de `desktop` (React Native no usa el DOM, los
componentes visuales son distintos: `View`/`Text` en vez de `div`/`span`), pero
**reutiliza `@turnos/shared`** para tipos, validaciones y cálculo de disponibilidad, y
consume la misma API REST que el resto.

### 6. Autenticación

JWT emitido por el backend al hacer login (`email` + `password`). El token se guarda:

- En `desktop`: en el proceso de renderer (más adelante se evalúa `localStorage` vs.
  almacenamiento más seguro provisto por Electron).
- En `mobile`: en `SecureStore` de Expo (almacenamiento cifrado del dispositivo).

El middleware de auth en el backend decodifica el token y expone `req.user` con
`id` y `rol`, usado por cada endpoint para decidir qué puede hacer cada rol (por
ejemplo, un `CLIENTE` solo puede cancelar/reprogramar *sus propios* turnos; un `DUENO`
puede operar sobre cualquiera).

## Próximos pasos

1. ~~Estructura de carpetas~~ ✅
2. ~~Modelo de datos~~ ✅ (ver [MODELO_DE_DATOS.md](./MODELO_DE_DATOS.md))
3. Scaffolding del monorepo (`package.json` raíz, workspaces, `packages/shared`)
4. Backend: Prisma schema + migraciones + endpoints
5. Lógica de disponibilidad
6. App Electron+Vite
7. App React Native
