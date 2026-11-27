import { Router } from 'express';
import requireAuth from '../middleware/requireAuth';
import { getMeHandler } from '../controllers/user/getMe.controller';


const router = Router();

router.get('/me', requireAuth, getMeHandler);

export default router;