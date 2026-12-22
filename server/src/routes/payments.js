import { Router } from 'express';
import { validate } from '../middleware/validate.js';
import * as payments from '../services/payments.js';
import { idParams, paymentBody, paymentQuery } from '../validators/schemas.js';

const router = Router();

router.get('/', validate({ query: paymentQuery }), async (req, res) => {
  res.json(await payments.listPayments(req.valid.query));
});

router.post('/', validate({ body: paymentBody }), async (req, res) => {
  res.status(201).json(await payments.recordPayment(req.valid.body));
});

// Undo: removes the customer's latest payment and restores the due date.
router.delete('/:id', validate({ params: idParams }), async (req, res) => {
  await payments.undoPayment(req.valid.params.id);
  res.status(204).end();
});

export default router;
