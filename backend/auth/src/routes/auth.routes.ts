import { Router } from 'express';
import { loginHandler, registerHandler, refreshHandler, logoutHandler, forgetPasswordHandler, resetPasswordHandler, googleAuthStartHandler, googleAuthCallbackHandler } from '../controllers/auth/auth.controller';
import requireAuth from '../middleware/requireAuth';

const router = Router();

router.post('/register', registerHandler);
router.post('/login', loginHandler);
router.get('/refresh', requireAuth, refreshHandler);
router.post('/logout', requireAuth, logoutHandler);
router.post('/forget-password', forgetPasswordHandler);
router.post('/reset-password', resetPasswordHandler);
router.post('/google', googleAuthStartHandler);
router.get('/google/callback', googleAuthCallbackHandler);

export default router;