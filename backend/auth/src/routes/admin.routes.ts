import { Router } from 'express';
import requireAuth from '../middleware/requireAuth';
import requireRole from '../middleware/requireRole';
import { getUsersHandler } from '../controllers/admin/getUsers.controller';


const router = Router();

router.get('/users', requireAuth, requireRole('admin'), getUsersHandler);

export default router;