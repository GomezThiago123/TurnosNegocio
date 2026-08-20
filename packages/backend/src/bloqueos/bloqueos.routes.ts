import { Router } from 'express';
import { requireAuth, requireRole } from '../middlewares/auth';
import { crearBloqueo, eliminarBloqueo, listarBloqueos } from './bloqueos.controller';

export const bloqueosRouter = Router();

// Los bloqueos son un detalle de gestión interna del dueño: el cliente no
// necesita verlos, solo necesita que ya estén reflejados en /api/disponibilidad.
bloqueosRouter.use(requireAuth, requireRole('DUENO'));

bloqueosRouter.get('/', listarBloqueos);
bloqueosRouter.post('/', crearBloqueo);
bloqueosRouter.delete('/:id', eliminarBloqueo);
