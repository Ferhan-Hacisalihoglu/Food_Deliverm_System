import { Router } from 'express';
import { loginHandler } from '../controllers/auth/login.controller';
import { registerHandler } from '../controllers/auth/register.controller';
import { refreshHandler } from '../controllers/auth/refresh.controller';
import { logoutHandler } from '../controllers/auth/logout.controller';
import { forgotPasswordHandler } from '../controllers/auth/forgotPassword.controller';
import { resetPasswordHandler } from '../controllers/auth/resetPassword.controller';
import { googleAuthStartHandler } from '../controllers/auth/googleAuthStart.controller';
import { googleAuthCallbackHandler } from '../controllers/auth/googleAuthCallback.controller';
const router = Router();

router.post('/register', registerHandler);
router.post('/login', loginHandler);
router.get('/refresh', refreshHandler);
router.post('/logout', logoutHandler);
router.post('/forget-password', forgotPasswordHandler);
router.post('/reset-password', resetPasswordHandler);
router.get('/google', googleAuthStartHandler);
router.post('/google', googleAuthStartHandler);
router.get('/google/callback', googleAuthCallbackHandler);

export default router;