import { Router } from 'express';
import { loginHandler } from '../controllers/auth/login.controller';
import { registerHandler } from '../controllers/auth/register.controller';
import { refreshHandler } from '../controllers/auth/refresh.controller';
import { logoutHandler } from '../controllers/auth/logout.controller';
import { forgetPasswordHandler } from '../controllers/auth/forgetPassword.controller';
import { resetPasswordHandler } from '../controllers/auth/resetPassword.controller';
import { googleAuthStartHandler } from '../controllers/auth/googleAuthStart.controller';
import { googleAuthCallbackHandler } from '../controllers/auth/googleAuthCallback.controller';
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