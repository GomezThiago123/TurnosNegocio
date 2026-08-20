import { Router } from 'express';
import { requireAuth } from '../middlewares/auth';
import { login, obtenerPerfil, registro } from './auth.controller';

export const authRouter = Router();

authRouter.post('/registro', registro);
authRouter.post('/login', login);
authRouter.get('/me', requireAuth, obtenerPerfil);
