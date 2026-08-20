# Modelo de datos

> Supuesto de alcance (ver [ARQUITECTURA.md](./ARQUITECTURA.md)): un solo negocio, un
> solo profesional atendiendo. No existe una entidad "Negocio" ni "Empleado": el dueño
> es simplemente un `Usuario` con `rol = DUENO`, y se asume que solo hay uno.

## Diagrama entidad-relación

```mermaid
erDiagram
    Usuario ||--o{ Turno : "reserva (cliente)"
    Usuario ||--o{ Turno : "cancela (opcional)"
    Servicio ||--o{ Turno : "es reservado en"

    Usuario {
        int id PK
        string nombre
        string email UK
        string passwordHash
        string rol "CLIENTE | DUENO"
        datetime createdAt
    }

    Servicio {
        int id PK
        string nombre
        int duracionMinutos
        float precio "opcional"
        bool activo
        datetime createdAt
    }

    HorarioAtencion {
        int id PK
        int diaSemana "0-6"
        string horaInicio "HH:mm"
        string horaFin "HH:mm"
    }

    Bloqueo {
        int id PK
        datetime fechaInicio
        datetime fechaFin
        string motivo "opcional"
    }

    Turno {
        int id PK
        int clienteId FK
        int servicioId FK
        datetime fechaInicio
        datetime fechaFin
        int duracionMinutosSnapshot
        float precioSnapshot "opcional"
        string estado "CONFIRMADO | CANCELADO | COMPLETADO"
        int canceladoPorId FK "opcional"
        datetime createdAt
        datetime updatedAt
    }
```

`HorarioAtencion` y `Bloqueo` no tienen relación (FK) con el resto: son reglas globales
del negocio, no dependen de un servicio ni de un cliente en particular.

## Entidades

### Usuario

| Campo | Tipo | Notas |
|---|---|---|
| id | int (PK) | |
| nombre | string | |
| email | string | único, es el identificador de login |
| passwordHash | string | nunca se guarda la contraseña en texto plano (hash con bcrypt) |
| rol | enum `CLIENTE` \| `DUENO` | |
| createdAt | datetime | |

**Decisión — un solo modelo `Usuario` con `rol`, en vez de tablas `Cliente` y `Dueno`
separadas:** simplifica muchísimo el login (una sola tabla contra la que autenticar) y
el middleware de autorización (`if (user.rol === 'DUENO')`). El costo es que la tabla
`Usuario` tiene campos que técnicamente no todos los roles usan, pero acá el modelo es
tan chico que no se justifica la separación.

### Servicio

| Campo | Tipo | Notas |
|---|---|---|
| id | int (PK) | |
| nombre | string | ej. "Corte", "Color", "Barba" |
| duracionMinutos | int | usado para calcular el fin del turno y las franjas disponibles |
| precio | float, opcional | informativo; no hay facturación en el alcance del TP |
| activo | bool, default true | ver decisión abajo |
| createdAt | datetime | |

**Decisión — `activo` en vez de borrar el servicio:** si el dueño deja de ofrecer un
servicio pero ya existen turnos (pasados o futuros) que lo referencian, borrarlo
rompería esa referencia o el historial. En cambio, "desactivarlo" lo saca de la lista de
opciones para sacar un turno *nuevo*, pero conserva la fila para que los turnos
históricos sigan siendo consultables.

### HorarioAtencion (plantilla semanal recurrente)

| Campo | Tipo | Notas |
|---|---|---|
| id | int (PK) | |
| diaSemana | int (0=domingo … 6=sábado) | |
| horaInicio | string `HH:mm` | |
| horaFin | string `HH:mm` | |

Representa el horario general de atención, repetido cada semana (ej: "lunes a viernes
de 9 a 13 y de 16 a 20"). Es una plantilla, no hace referencia a una fecha de calendario
concreta.

**Decisión — filas independientes por franja en vez de un campo único
"horaInicio/horaFin" por día:** permite que un mismo día tenga más de una franja (ej.
mañana y tarde con un corte al mediodía), y las consultas para calcular disponibilidad
son un simple `WHERE diaSemana = ?` en SQL en vez de tener que parsear un JSON.

### Bloqueo (excepciones puntuales)

| Campo | Tipo | Notas |
|---|---|---|
| id | int (PK) | |
| fechaInicio | datetime | |
| fechaFin | datetime | |
| motivo | string, opcional | ej. "Feriado", "Vacaciones" |

**Decisión — entidad separada de `HorarioAtencion`:** `HorarioAtencion` son reglas
*recurrentes* ("todos los lunes"), `Bloqueo` son excepciones *puntuales* a esa regla
("este lunes 25/12 no"). Guardar un rango `datetime` completo (no solo una fecha)
permite bloquear tanto un día entero (feriado) como una franja específica dentro de un
día (ej. "el miércoles cierro de 15 a 18 por un trámite").

### Turno

| Campo | Tipo | Notas |
|---|---|---|
| id | int (PK) | |
| clienteId | FK → Usuario | debe tener `rol = CLIENTE` |
| servicioId | FK → Servicio | |
| fechaInicio | datetime | |
| fechaFin | datetime | ver decisión (a) |
| duracionMinutosSnapshot | int | ver decisión (b) |
| precioSnapshot | float, opcional | ver decisión (b) |
| estado | enum `CONFIRMADO` \| `CANCELADO` \| `COMPLETADO` | ver decisión (c) |
| canceladoPorId | FK → Usuario, opcional | quién canceló (el propio cliente o el dueño) |
| createdAt / updatedAt | datetime | |

Tres decisiones para poder defender en la mesa:

**(a) Por qué persistir `fechaFin` en vez de calcularla siempre a partir de
`servicio.duracionMinutos`:** permite chequear superposición de turnos con una sola
consulta SQL directa —

```sql
SELECT * FROM Turno
WHERE estado = 'CONFIRMADO'
  AND fechaInicio < :nuevoFin
  AND fechaFin > :nuevoInicio;
```

— sin tener que hacer `JOIN` con `Servicio` ni recalcular nada en cada validación. Es
más simple y más eficiente. El costo (tener un campo "derivado" guardado) se cubre
recalculándolo siempre en el backend al crear/reprogramar, nunca lo manda el cliente.

**(b) Por qué guardar una "foto" (`snapshot`) de la duración y el precio del servicio en
el momento de sacar el turno:** si más adelante el dueño edita el servicio "Corte" y le
cambia la duración de 30 a 45 minutos, los turnos que ya se sacaron con la duración
vieja no deben cambiar retroactivamente — el cliente coordinó 30 minutos. El snapshot
preserva la integridad del historial aunque el servicio cambie después. La fila
`servicioId` se mantiene igual para poder filtrar "todos los turnos de Corte", pero los
valores "vigentes al momento de reservar" quedan congelados en el turno.

**(c) Por qué `estado` en vez de borrar el turno al cancelarlo:** uno de los
requisitos es "ver su historial de turnos", y el dueño necesita ver cancelaciones, no
solo turnos activos. Un turno en estado `CANCELADO` libera ese horario (no se tiene en
cuenta en el chequeo de superposición ni se muestra en la agenda como ocupado) pero la
fila se conserva. `COMPLETADO` es opcional: puede marcarse automáticamente una vez que
`fechaFin` ya pasó, útil para separar "próximo turno" de "historial" sin tener que
comparar fechas en cada pantalla.

**Reprogramar un turno** no crea una fila nueva: se actualiza `fechaInicio`/`fechaFin`
del mismo turno (recalculando el snapshot solo si también cambia el servicio) y se
vuelve a correr la validación de disponibilidad/superposición. Se descartó llevar una
tabla de historial de cambios (ej. "el turno se movió de tal hora a tal hora") por no
aportar valor al alcance del TP; si se pidiera auditoría completa, sería la próxima
extensión natural.

## Disponibilidad de horarios (resumen; detalle en el punto 4)

Un horario se considera disponible para sacar un turno de un servicio con duración `D`
si, dentro de una franja de `HorarioAtencion` para ese día de la semana:

1. No cae dentro de ningún `Bloqueo` vigente.
2. El rango `[inicio, inicio + D)` no se superpone con ningún `Turno` en estado
   `CONFIRMADO`.

Esta lógica vive como función pura en `packages/shared/src/availability`, para que el
backend la use como validación autoritativa al confirmar un turno, y los frontends la
usen para pintar en pantalla la grilla de horarios disponibles.
