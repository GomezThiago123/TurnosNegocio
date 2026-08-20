# TurnosNegocio

Sistema de gestión de turnos para una peluquería — trabajo práctico
universitario.

TurnosNegocio resuelve un problema cotidiano: la organización de turnos por
WhatsApp, llamadas o agendas físicas, que genera horarios superpuestos,
cancelaciones mal registradas y pérdida de tiempo administrativo.

> Este repo arrancó con una idea más amplia (SaaS multi-negocio, ver
> [Posible evolución futura](#posible-evolución-futura) al final). Lo que
> hay **implementado hoy** es un alcance acotado a propósito para este TP.

## Alcance de este TP

- **Solo turnos.** No hay stock, caja ni facturación (los servicios tienen
  un precio informativo, sin cobro real).
- **Una sola peluquería, un solo profesional atendiendo.** Sin múltiples
  empleados ni sucursales.
- **Dos roles**: cliente y dueño/a, con autenticación simple (email +
  contraseña).

## Roles

**Cliente** — ver servicios con su duración, ver horarios disponibles según
el servicio elegido, sacar un turno, cancelar/reprogramar sus propios
turnos, ver su próximo turno y su historial.

**Dueño/a** — configurar los servicios (nombre, duración, precio opcional),
definir días y horarios de atención, ver la agenda (día/semana) con todos
los turnos, cancelar/reprogramar el turno de cualquier cliente, bloquear
horarios (feriados, ausencias).

## Arquitectura

Monorepo (npm workspaces) con backend + dos frontends que comparten tipos,
validaciones y la lógica de disponibilidad a través de un paquete común, de
forma que sea imposible que las dos apps calculen la disponibilidad de
manera distinta.

```text
┌──────────────┐      ┌──────────────┐
│   Desktop     │      │    Mobile     │
│ Electron+Vite │      │ React Native  │
│    (React)    │      │    (Expo)     │
└───────┬──────┘      └──────┬───────┘
        │      HTTP/JSON      │
        └──────────┬──────────┘
                    ▼
           ┌─────────────────┐
           │   Backend API    │
           │ Node + Express   │
           │     Prisma       │
           └────────┬─────────┘
                    ▼
              ┌───────────┐
              │  SQLite    │
              └───────────┘

   packages/desktop y packages/mobile importan directamente
   packages/shared (tipos, validaciones zod, cálculo de
   disponibilidad, cliente HTTP tipado) — sin build de por medio.
```

Detalle completo de decisiones en [docs/ARQUITECTURA.md](docs/ARQUITECTURA.md)
y [docs/MODELO_DE_DATOS.md](docs/MODELO_DE_DATOS.md).

## Estructura del repo

```text
turnos-peluqueria/
├── docs/                    # Arquitectura, modelo de datos, guía de defensa
└── packages/
    ├── shared/              # Tipos, validaciones (zod), disponibilidad, cliente HTTP
    ├── backend/             # API REST — Express + Prisma + SQLite
    ├── desktop/             # Electron + Vite + React
    └── mobile/              # React Native + Expo
```

Cada paquete tiene su propio README con instrucciones de uso y las
decisiones específicas de esa capa:
[backend](packages/backend/README.md) ·
[desktop](packages/desktop/README.md) ·
[mobile](packages/mobile/README.md).

## Cómo correr el proyecto completo

```bash
npm install                              # instala los 4 workspaces

cd packages/backend
npm run prisma:migrate                   # crea la base y aplica el schema
npm run seed                             # usuarios/servicios/horarios de ejemplo
npm run dev                              # API en http://localhost:3001
```

En otras dos terminales, con el backend corriendo:

```bash
cd packages/desktop && npm run dev       # ventana de Electron
cd packages/mobile && npm run start      # QR para Expo Go (ver su README para la IP local)
```

Usuarios de prueba (contraseña `123456` para todos):
`duena@peluqueria.com` (dueña) · `juan@mail.com` / `lucia@mail.com` (clientes).

## Stack técnico

| Capa | Tecnología |
|---|---|
| Backend | Node.js + Express, autenticación JWT |
| Base de datos | SQLite + Prisma ORM |
| Desktop | Electron + Vite + React + React Router + TanStack Query |
| Mobile | React Native + Expo + React Navigation + TanStack Query |
| Compartido | TypeScript + Zod (`packages/shared`) |
| Tests | Vitest (lógica de disponibilidad) |

## Documentación

- [docs/ARQUITECTURA.md](docs/ARQUITECTURA.md) — estructura de carpetas y
  por qué de cada decisión de stack.
- [docs/MODELO_DE_DATOS.md](docs/MODELO_DE_DATOS.md) — entidades, relaciones
  y las decisiones más discutibles del modelo.
- [docs/DEFENSA.md](docs/DEFENSA.md) — guía de estudio: qué pregunta del
  tribunal responde cada decisión, y dónde está el código.

## Estado del proyecto

Los 4 paquetes están implementados y verificados (typecheck limpio, tests
de disponibilidad en verde, backend probado end-to-end, builds de
producción de ambos frontends exitosos). Ver
[docs/DEFENSA.md § 11](docs/DEFENSA.md#11-qué-se-probó-y-qué-no-ser-honesto-sobre-esto-suma-no-resta)
para el detalle de qué se verificó y qué queda pendiente de probar en un
dispositivo real.

## Posible evolución futura

Fuera del alcance de este TP, pero quedan anotadas como posibles próximos
pasos si el proyecto creciera más allá de la entrega académica:

- Múltiples empleados y múltiples sucursales (multi-recurso).
- Recordatorios automáticos (email/WhatsApp) y confirmación de turnos.
- Estadísticas para el dueño (turnos por período, cancelaciones, clientes
  frecuentes, horarios de mayor demanda).
- Pagos online y reserva desde un link público (sin cuenta).
- Modelo SaaS multi-negocio con planes de suscripción.

## Licencia

Trabajo práctico universitario.
