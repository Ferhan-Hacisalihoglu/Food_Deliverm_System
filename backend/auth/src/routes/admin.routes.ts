import { Router } from 'express';
import { banUserHandler } from '../controllers/admin/banUser.controller';
import { getUsersHandler } from '../controllers/admin/getUsers.controller';
import requireAuth from '../middleware/requireAuth';
import requireRole from '../middleware/requireRole';

const router = Router();

router.get('/users', requireAuth, requireRole('admin'), getUsersHandler);
router.patch('/users/:email/ban/:isBanned', requireAuth, requireRole('admin'), banUserHandler);

export default router;
