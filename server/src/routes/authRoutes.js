import { Router } from 'express';
import { register, login, googleLogin, getMe } from '../controllers/authController.js';
import { requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { registerSchema, loginSchema, googleSchema } from '../validators/authSchemas.js';

const router = Router();

router.post('/register', validate(registerSchema), register);
router.post('/login', validate(loginSchema), login);
router.post('/google', validate(googleSchema), googleLogin);
router.get('/me', requireAuth, getMe);

export default router;
