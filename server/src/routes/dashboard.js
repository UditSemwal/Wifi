import { Router } from 'express';
import { getDashboard } from '../services/dashboard.js';

const router = Router();

router.get('/', async (_req, res) => {
  res.json(await getDashboard());
});

export default router;
