import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

const PASSWORD_DEMO = '123456';

async function main() {
  console.log('Sembrando datos de ejemplo...');

  // Orden de borrado respetando las foreign keys (Turno depende de Usuario y
  // Servicio; los demás son independientes entre sí).
  await prisma.turno.deleteMany();
  await prisma.bloqueo.deleteMany();
  await prisma.horarioAtencion.deleteMany();
  await prisma.servicio.deleteMany();
  await prisma.usuario.deleteMany();

  const passwordHash = await bcrypt.hash(PASSWORD_DEMO, 10);

  const duena = await prisma.usuario.create({
    data: { nombre: 'Marina (dueña)', email: 'duena@peluqueria.com', passwordHash, rol: 'DUENO' },
  });

  const clienteUno = await prisma.usuario.create({
    data: { nombre: 'Juan Pérez', email: 'juan@mail.com', passwordHash, rol: 'CLIENTE' },
  });

  const clienteDos = await prisma.usuario.create({
    data: { nombre: 'Lucía Gómez', email: 'lucia@mail.com', passwordHash, rol: 'CLIENTE' },
  });

  const [corte, color, barba] = await Promise.all([
    prisma.servicio.create({ data: { nombre: 'Corte', duracionMinutos: 30, precio: 3000 } }),
    prisma.servicio.create({ data: { nombre: 'Color', duracionMinutos: 90, precio: 8000 } }),
    prisma.servicio.create({ data: { nombre: 'Barba', duracionMinutos: 20, precio: 1500 } }),
  ]);

  // Lunes(1) a viernes(5): 09-13 y 16-20. Sábado(6): 09-13. Domingo cerrado.
  const franjasSemana = [1, 2, 3, 4, 5].flatMap((dia) => [
    { diaSemana: dia, horaInicio: '09:00', horaFin: '13:00' },
    { diaSemana: dia, horaInicio: '16:00', horaFin: '20:00' },
  ]);
  await prisma.horarioAtencion.createMany({
    data: [...franjasSemana, { diaSemana: 6, horaInicio: '09:00', horaFin: '13:00' }],
  });

  // Un turno de ejemplo ya reservado, para que la agenda del dueño y el
  // historial del cliente no arranquen vacíos.
  const proximoLunesA10 = obtenerProximoLunesA(10);
  await prisma.turno.create({
    data: {
      clienteId: clienteUno.id,
      servicioId: corte.id,
      fechaInicio: proximoLunesA10,
      fechaFin: new Date(proximoLunesA10.getTime() + corte.duracionMinutos * 60_000),
      duracionMinutosSnapshot: corte.duracionMinutos,
      precioSnapshot: corte.precio,
      estado: 'CONFIRMADO',
    },
  });

  console.log('Listo. Servicios:', [corte.nombre, color.nombre, barba.nombre].join(', '));
  console.log(`Usuarios de prueba (todos con contraseña "${PASSWORD_DEMO}"):`);
  console.log(`  Dueña:   ${duena.email}`);
  console.log(`  Cliente: ${clienteUno.email}`);
  console.log(`  Cliente: ${clienteDos.email}`);
}

/** Próximo lunes (nunca "hoy", aunque hoy sea lunes) a la hora indicada. */
function obtenerProximoLunesA(hora: number): Date {
  const fecha = new Date();
  const diasHastaLunes = (8 - fecha.getDay()) % 7 || 7;
  fecha.setDate(fecha.getDate() + diasHastaLunes);
  fecha.setHours(hora, 0, 0, 0);
  return fecha;
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
