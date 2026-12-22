import { Router } from 'express';
import { validate } from '../middleware/validate.js';
import * as plans from '../services/plans.js';
import { idParams, planBody } from '../validators/schemas.js';

const router = Router();

router.get('/', async (_req, res) => {
  res.json(await plans.listPlans());
});

router.post('/', validate({ body: planBody }), async (req, res) => {
  res.status(201).json(await plans.createPlan(req.valid.body));
});

router.put('/:id', validate({ params: idParams, body: planBody }), async (req, res) => {
  res.json(await plans.updatePlan(req.valid.params.id, req.valid.body));
});

router.delete('/:id', validate({ params: idParams }), async (req, res) => {
  await plans.deletePlan(req.valid.params.id);
  res.status(204).end();
});

export default router;
