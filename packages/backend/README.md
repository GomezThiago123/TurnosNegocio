# @turnos/backend

API REST del sistema de turnos. Node + Express + Prisma + SQLite.

## Cómo correrlo

```bash
# Desde la raíz del monorepo (instala todos los workspaces):
npm install

cd packages/backend
npm run prisma:migrate   # crea prisma/dev.db y le aplica el schema
npm run seed              # carga usuarios/servicios/horarios de ejemplo
npm run dev                # arranca la API en http://localhost:3001
```

`npm run dev` usa `tsx watch`, que ejecuta TypeScript directamente (sin paso
de compilación) y reinicia solo ante cada cambio. `npm run start` corre lo
mismo sin el modo watch — no hay un `build` a JS plano porque, para el
alcance de este proyecto, no hace falta: no se despliega a un hosting real.

## Usuarios de prueba (después de `npm run seed`)

Todos con contraseña `123456`:

| Rol | Email |
|---|---|
| Dueña | duena@peluqueria.com |
| Cliente | juan@mail.com |
| Cliente | lucia@mail.com |

## Simplificaciones deliberadas (para la defensa)

- **Todo requiere estar logueado**, salvo `/api/auth/registro` y
  `/api/auth/login`. No existe un "catálogo público" sin cuenta.
- **Un solo dueño**: no hay endpoint público para crear un usuario `DUENO`;
  se crea por seed. El registro público (`POST /api/auth/registro`) siempre
  crea un `CLIENTE`.
- **El dueño no crea turnos a nombre de un cliente** en `POST /api/turnos`
  (ese endpoint es solo `CLIENTE`, para sacar un turno propio). El dueño sí
  puede cancelar/reprogramar cualquier turno ya existente.
- **Servicios y horarios de atención se borran con soft-delete /
  reemplazo completo**, no con un CRUD granular — ver comentarios en
  `servicios.controller.ts` y `horarios.controller.ts`.

## Endpoints

### Auth

| Método | Ruta | Rol | Descripción |
|---|---|---|---|
| POST | `/api/auth/registro` | público | Crea un usuario `CLIENTE` |
| POST | `/api/auth/login` | público | Devuelve `{ usuario, token }` |
| GET | `/api/auth/me` | autenticado | Perfil del usuario del token |

### Servicios

| Método | Ruta | Rol | Descripción |
|---|---|---|---|
| GET | `/api/servicios` | autenticado | Activos; `?todos=true` (DUENO) incluye inactivos |
| POST | `/api/servicios` | DUENO | Crea un servicio |
| PATCH | `/api/servicios/:id` | DUENO | Edita nombre/duración/precio/activo |
| DELETE | `/api/servicios/:id` | DUENO | Soft-delete (`activo = false`) |

### Horarios de atención

| Método | Ruta | Rol | Descripción |
|---|---|---|---|
| GET | `/api/horarios-atencion` | autenticado | Grilla semanal completa |
| PUT | `/api/horarios-atencion` | DUENO | Reemplaza la grilla semanal completa |

### Bloqueos (feriados, ausencias)

| Método | Ruta | Rol | Descripción |
|---|---|---|---|
| GET | `/api/bloqueos` | DUENO | Lista bloqueos |
| POST | `/api/bloqueos` | DUENO | Crea un bloqueo |
| DELETE | `/api/bloqueos/:id` | DUENO | Elimina un bloqueo |

### Disponibilidad

| Método | Ruta | Rol | Descripción |
|---|---|---|---|
| GET | `/api/disponibilidad?servicioId=&fecha=YYYY-MM-DD` | autenticado | Horarios de inicio disponibles ese día para ese servicio |

### Turnos

| Método | Ruta | Rol | Descripción |
|---|---|---|---|
| POST | `/api/turnos` | CLIENTE | Saca un turno propio — `{ servicioId, fechaInicio }` |
| GET | `/api/turnos/mis-turnos` | CLIENTE | Todos los turnos propios (histórico + futuro) |
| GET | `/api/turnos?desde=&hasta=` | DUENO | Agenda completa, opcionalmente acotada a un rango |
| PATCH | `/api/turnos/:id/reprogramar` | CLIENTE (el propio) o DUENO | `{ fechaInicio }` |
| PATCH | `/api/turnos/:id/cancelar` | CLIENTE (el propio) o DUENO | Sin body |

Todas las respuestas de error tienen la forma `{ error: string, motivo?: string }`
(o `{ error, detalles }` para errores 400 de validación). `motivo` es un
código estable (ej. `SUPERPUESTO_CON_OTRO_TURNO`) pensado para que el
frontend decida qué mensaje mostrar sin parsear texto libre.
