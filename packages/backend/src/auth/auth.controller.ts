import type { Request, Response } from 'express';
import { loginSchema, registroSchema } from '@turnos/shared';
import { prisma } from '../db/prisma';
import { asyncHandler } from '../utils/async-handler';
import { HttpError } from '../utils/http-error';
import { aUsuarioDTO } from './auth.mapper';
import { firmarToken, hashPassword, verificarPassword } from './auth.service';

export const registro = asyncHandler(async (req: Request, res: Response) => {
  const datos = registroSchema.parse(req.body);

  const existente = await prisma.usuario.findUnique({ where: { email: datos.email } });
  if (existente) {
    throw new HttpError(409, 'Ya existe una cuenta con ese email');
  }

  const usuario = await prisma.usuario.create({
    data: {
      nombre: datos.nombre,
      email: datos.email,
      passwordHash: await hashPassword(datos.password),
      // El registro público SIEMPRE crea un CLIENTE. No hay endpoint público
      // para crear un usuario DUENO (se asume un solo dueño, creado por el
      // seed) — ver docs/ARQUITECTURA.md.
      rol: 'CLIENTE',
    },
  });

  const token = firmarToken({ id: usuario.id, rol: usuario.rol });
  res.status(201).json({ usuario: aUsuarioDTO(usuario), token });
});

export const login = asyncHandler(async (req: Request, res: Response) => {
  const datos = loginSchema.parse(req.body);

  const usuario = await prisma.usuario.findUnique({ where: { email: datos.email } });
  const passwordValida = usuario ? await verificarPassword(datos.password, usuario.passwordHash) : false;

  if (!usuario || !passwordValida) {
    // Mensaje idéntico en ambos casos (no existe / password incorrecta) para
    // no revelar si un email está registrado o no.
    throw new HttpError(401, 'Email o contraseña incorrectos');
  }

  const token = firmarToken({ id: usuario.id, rol: usuario.rol });
  res.json({ usuario: aUsuarioDTO(usuario), token });
});

/** Usado por los frontends al arrancar, para validar un token ya guardado. */
export const obtenerPerfil = asyncHandler(async (req: Request, res: Response) => {
  const usuario = await prisma.usuario.findUnique({ where: { id: req.usuario!.id } });
  if (!usuario) throw new HttpError(401, 'No autenticado');
  res.json({ usuario: aUsuarioDTO(usuario) });
});
