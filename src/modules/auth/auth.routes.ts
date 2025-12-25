import { Router } from 'express';
import { register, login, refresh, logout, getProfile } from './auth.controller';
import { validate } from '../../middleware/validate.middleware';
import { authenticate } from '../../middleware/auth.middleware';
import { registerSchema } from '../../core/dtos/auth/register.dto';
import { loginSchema } from '../../core/dtos/auth/login.dto';
import { refreshTokenSchema } from '../../core/dtos/auth/refresh-token.dto';

const router = Router();

router.post('/register', validate(registerSchema), register);
router.post('/login', validate(loginSchema), login);
router.post('/refresh', validate(refreshTokenSchema), refresh);
router.post('/logout', validate(refreshTokenSchema), logout);
router.get('/me', authenticate, getProfile);

export default router;
