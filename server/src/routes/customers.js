import { Router } from 'express';
import { validate } from '../middleware/validate.js';
import * as customers from '../services/customers.js';
import { customerBody, customerQuery, idParams } from '../validators/schemas.js';

const router = Router();

router.get('/', validate({ query: customerQuery }), async (req, res) => {
  res.json(await customers.listCustomers(req.valid.query));
});

router.get('/:id', validate({ params: idParams }), async (req, res) => {
  res.json(await customers.getCustomer(req.valid.params.id));
});

router.post('/', validate({ body: customerBody }), async (req, res) => {
  res.status(201).json(await customers.createCustomer(req.valid.body));
});

router.put('/:id', validate({ params: idParams, body: customerBody }), async (req, res) => {
  res.json(await customers.updateCustomer(req.valid.params.id, req.valid.body));
});

router.delete('/:id', validate({ params: idParams }), async (req, res) => {
  await customers.deleteCustomer(req.valid.params.id);
  res.status(204).end();
});

export default router;
