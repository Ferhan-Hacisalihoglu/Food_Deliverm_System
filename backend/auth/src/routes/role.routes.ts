import { Router } from 'express';
import { addRoleHandler } from '../controllers/role/addRole.controller';
import { getRolesHandler } from '../controllers/role/getRoles.controller';
import { removeRoleHandler } from '../controllers/role/removeRole.controller';
import { selectRoleHandler } from '../controllers/role/selectRole.controller';
import { updateRoleHandler } from '../controllers/role/updateRole.controller';
import requireAuth from '../middleware/requireAuth';
import requireRole from '../middleware/requireRole';

const router = Router();

router.post('/add', requireAuth, requireRole('role'), addRoleHandler);
router.post('/select', requireAuth, selectRoleHandler);
router.put('/update', requireAuth, requireRole('role'), updateRoleHandler);
router.delete('/remove', requireAuth, requireRole('role'), removeRoleHandler);
router.get('/selectable', requireAuth, getRolesHandler);
router.get('/roles', requireAuth, requireRole('role'), getRolesHandler);

export default router;
