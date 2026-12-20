import { Router } from 'express';
import * as trails from '../controllers/trailController.js';
import { requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { trailSchema, trailUpdateSchema, stopSchema, stopUpdateSchema } from '../validators/trailSchemas.js';

const router = Router();

router.use(requireAuth); // every trail route needs a logged-in user

router.get('/', trails.listTrails);
router.post('/', validate(trailSchema), trails.createTrail);
router.get('/:id', trails.getTrail);
router.patch('/:id', validate(trailUpdateSchema), trails.updateTrail);
router.delete('/:id', trails.deleteTrail);

router.post('/:id/stops', validate(stopSchema), trails.addStop);
router.patch('/:id/stops/:stopId', validate(stopUpdateSchema), trails.updateStop);
router.delete('/:id/stops/:stopId', trails.deleteStop);

router.post('/:id/plan', trails.planRoute);
router.post('/:id/duplicate', trails.duplicateTrail);

export default router;
