import { Router } from 'express';
import { validate } from '../middleware/validate.js';
import * as claims from '../services/claims.js';
import { idParams } from '../validators/schemas.js';

const router = Router();

router.post('/:id/confirm', validate({ params: idParams }), async (req, res) => {
  await claims.confirmClaim(req.valid.params.id);
  res.status(204).end();
});

router.post('/:id/reject', validate({ params: idParams }), async (req, res) => {
  await claims.rejectClaim(req.valid.params.id);
  res.status(204).end();
});

export default router;
