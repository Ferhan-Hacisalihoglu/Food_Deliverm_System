import { Router } from 'express';
import { addRoleHandler, removeRoleHandler, selectRoleHandler, updateRoleHandler } from '../controllers/role/role.controller';
import requireAuth from '../middleware/requireAuth';
import requireRole from '../middleware/requireRole';

const router = Router();

router.post('/add', requireAuth, requireRole('role'), addRoleHandler);
router.post('/select', requireAuth, selectRoleHandler);
router.put('/update', requireAuth, requireRole('role'), updateRoleHandler);
router.delete('/remove', requireAuth, requireRole('role'), removeRoleHandler);

export default router;
