import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import type { Rol } from '@turnos/shared';
import { env } from '../env';

const SALT_ROUNDS = 10;

export function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, SALT_ROUNDS);
}

export function verificarPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

/** Lo que va firmado dentro del JWT: lo mínimo para autenticar y autorizar. */
export interface JwtPayload {
  id: number;
  rol: Rol;
}

export function firmarToken(payload: JwtPayload): string {
  return jwt.sign(payload, env.JWT_SECRET, { expiresIn: '7d' });
}

export function verificarToken(token: string): JwtPayload {
  return jwt.verify(token, env.JWT_SECRET) as JwtPayload;
}
