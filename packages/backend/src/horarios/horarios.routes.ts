import { Router } from 'express';
import { requireAuth, requireRole } from '../middlewares/auth';
import { listarHorarios, reemplazarHorarios } from './horarios.controller';

export const horariosRouter = Router();

horariosRouter.use(requireAuth);

horariosRouter.get('/', listarHorarios);
horariosRouter.put('/', requireRole('DUENO'), reemplazarHorarios);
