import { Router } from 'express';
import { search } from '../controllers/placeController.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

router.get('/search', requireAuth, search);

export default router;
