import { Router } from 'express';
import { requireAuth, requireRole } from '../middlewares/auth';
import {
  cancelarTurno,
  crearTurno,
  listarAgenda,
  listarMisTurnos,
  reprogramarTurno,
} from './turnos.controller';

export const turnosRouter = Router();

turnosRouter.use(requireAuth);

// Rutas fijas ANTES de "/:id/..." para que "mis-turnos" no se intente
// interpretar como un id.
turnosRouter.get('/mis-turnos', requireRole('CLIENTE'), listarMisTurnos);
turnosRouter.get('/', requireRole('DUENO'), listarAgenda);
turnosRouter.post('/', requireRole('CLIENTE'), crearTurno);

// La autorización fina (dueño de cualquiera / cliente solo el propio) se
// resuelve adentro del controller, porque necesita comparar contra el
// clienteId del turno ya cargado de la base.
turnosRouter.patch('/:id/reprogramar', reprogramarTurno);
turnosRouter.patch('/:id/cancelar', cancelarTurno);
