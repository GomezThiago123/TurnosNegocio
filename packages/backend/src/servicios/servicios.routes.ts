import { Router } from 'express';
import { requireAuth, requireRole } from '../middlewares/auth';
import {
  actualizarServicio,
  crearServicio,
  desactivarServicio,
  listarServicios,
} from './servicios.controller';

export const serviciosRouter = Router();

serviciosRouter.use(requireAuth);

serviciosRouter.get('/', listarServicios);
serviciosRouter.post('/', requireRole('DUENO'), crearServicio);
serviciosRouter.patch('/:id', requireRole('DUENO'), actualizarServicio);
serviciosRouter.delete('/:id', requireRole('DUENO'), desactivarServicio);
