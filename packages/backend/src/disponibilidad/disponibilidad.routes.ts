import { Router } from 'express';
import { requireAuth } from '../middlewares/auth';
import { consultarDisponibilidad } from './disponibilidad.controller';

export const disponibilidadRouter = Router();

disponibilidadRouter.get('/', requireAuth, consultarDisponibilidad);
