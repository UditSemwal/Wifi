import { Router } from 'express';
import { validate } from '../middleware/validate.js';
import * as complaints from '../services/complaints.js';
import { complaintBody, complaintQuery, complaintUpdate, idParams } from '../validators/schemas.js';

const router = Router();

router.get('/', validate({ query: complaintQuery }), async (req, res) => {
  res.json(await complaints.listComplaints(req.valid.query));
});

router.post('/', validate({ body: complaintBody }), async (req, res) => {
  res.status(201).json(await complaints.createComplaint(req.valid.body));
});

router.put('/:id', validate({ params: idParams, body: complaintUpdate }), async (req, res) => {
  res.json(await complaints.updateComplaint(req.valid.params.id, req.valid.body));
});

export default router;
