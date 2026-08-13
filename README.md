# TurnosNegocio

Sistema de gestión de turnos para pequeños y medianos negocios.

TurnosNegocio busca solucionar un problema común en negocios que trabajan con citas: la organización de turnos mediante WhatsApp, llamadas o anotaciones manuales, que puede generar horarios superpuestos, cancelaciones olvidadas y pérdida de tiempo.

## Problema

Muchos negocios gestionan sus turnos de manera manual:

* Mensajes de WhatsApp.
* Llamadas telefónicas.
* Agendas físicas.
* Hojas de cálculo.
* Anotaciones dispersas.

Esto puede provocar:

* Turnos superpuestos.
* Clientes olvidados.
* Cancelaciones mal registradas.
* Dificultad para consultar el historial.
* Pérdida de tiempo administrativo.

## Solución

TurnosNegocio centraliza la gestión de turnos y clientes en una única plataforma.

El negocio puede administrar sus reservas desde un panel y mantener organizada toda la información de sus clientes.

## Funcionalidades

### Gestión de turnos

* Crear turnos.
* Modificar turnos.
* Cancelar turnos.
* Consultar turnos por día.
* Visualizar horarios disponibles.
* Evitar superposición de turnos.

### Gestión de clientes

* Registrar clientes.
* Consultar información de clientes.
* Ver historial de turnos.
* Mantener los datos centralizados.

### Recordatorios

El sistema puede enviar recordatorios automáticos para reducir la cantidad de clientes que olvidan sus turnos.

### Historial

Permite consultar:

* Turnos anteriores.
* Cancelaciones.
* Clientes frecuentes.
* Historial de atención.

### Panel de administración

El dueño del negocio puede visualizar:

* Turnos del día.
* Próximos turnos.
* Clientes.
* Cancelaciones.
* Horarios disponibles.
* Estadísticas.

### Estadísticas

El sistema puede mostrar información como:

* Cantidad de turnos.
* Turnos cancelados.
* Clientes nuevos.
* Clientes recurrentes.
* Horarios con mayor demanda.

## Público objetivo

TurnosNegocio está pensado principalmente para pequeños y medianos negocios que trabajan con reservas.

Algunos ejemplos:

* Peluquerías.
* Barberías.
* Tatuadores.
* Kinesiólogos.
* Consultorios.
* Centros de estética.
* Talleres.
* Estudios profesionales.
* Gimnasios.
* Otros negocios basados en turnos.

## Objetivo del proyecto

El objetivo de TurnosNegocio es ofrecer una alternativa simple y centralizada para administrar turnos, reduciendo el trabajo manual y los errores derivados de gestionar reservas mediante diferentes medios.

## Modelo de negocio

TurnosNegocio puede ofrecerse como un servicio SaaS.

El negocio podría pagar una suscripción mensual para utilizar la plataforma.

### Ejemplo

**Plan Básico**

* Gestión de turnos.
* Gestión de clientes.
* Calendario.
* Historial.

**Plan Profesional**

* Todo lo anterior.
* Recordatorios automáticos.
* Estadísticas.
* Mayor cantidad de usuarios.

**Plan Premium**

* Todas las funciones.
* Personalización.
* Soporte prioritario.
* Funciones avanzadas.

## Tecnologías

La tecnología utilizada puede adaptarse a las necesidades del proyecto.

Una posible arquitectura:

### Frontend

* React
* Vite

### Backend

* Node.js
* Express

### Base de datos

* MySQL

### Otros

* REST API
* JWT para autenticación
* Git
* GitHub

## Arquitectura

```text
                ┌─────────────────┐
                │    Cliente      │
                └────────┬────────┘
                         │
                         ▼
                ┌─────────────────┐
                │    Frontend     │
                │ React + Vite    │
                └────────┬────────┘
                         │
                         ▼
                ┌─────────────────┐
                │     Backend     │
                │ Node + Express  │
                └────────┬────────┘
                         │
                         ▼
                ┌─────────────────┐
                │    MySQL DB     │
                └─────────────────┘
```

## Ejemplo de funcionamiento

Un cliente quiere reservar un turno.

```text
Cliente
   ↓
Selecciona servicio
   ↓
Selecciona fecha
   ↓
Selecciona horario disponible
   ↓
Ingresa sus datos
   ↓
Confirma el turno
   ↓
TurnosNegocio registra la reserva
   ↓
El negocio recibe la información
```

## Futuras funcionalidades

Algunas funcionalidades que podrían agregarse:

* Integración con WhatsApp.
* Recordatorios por WhatsApp.
* Recordatorios por email.
* Pagos online.
* Reservas desde un link público.
* Código QR para reservar.
* Múltiples empleados.
* Múltiples sucursales.
* Diferentes servicios y precios.
* Sistema de calificaciones.
* Lista de espera.
* Aplicación móvil.
* Estadísticas avanzadas.

## Estado del proyecto

**En desarrollo.**

El proyecto comenzará con las funcionalidades principales de gestión de turnos y clientes, para posteriormente incorporar herramientas avanzadas.

## Licencia

Este proyecto es de carácter privado/comercial.

---

**TurnosNegocio — Organizá tus turnos. Simplificá tu negocio.**
