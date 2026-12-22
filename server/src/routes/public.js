// The only routes that work without a login. A payment link shows one customer's
// own bill, and only to someone who has that link.
import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import { validate } from '../middleware/validate.js';
import { createClaim, getPayPage } from '../services/claims.js';
import { createPublicComplaint } from '../services/complaints.js';
import { claimBody, payParams, publicComplaintBody } from '../validators/schemas.js';

const router = Router();
const HOUR = 60 * 60 * 1000;
const limiter = (options) => rateLimit({ standardHeaders: true, legacyHeaders: false, ...options });

// Many homes can share one internet address, so this limit is generous.
const addressLimit = limiter({
  windowMs: HOUR,
  limit: 30,
  message: { error: 'Abhi bahut zyada requests aa rahi hain. Thodi der baad try karein.' },
});

// Counted for every number, registered or not, so it gives nothing away.
const phoneLimit = limiter({
  windowMs: 24 * HOUR,
  limit: 3,
  keyGenerator: (req) => req.valid.body.phone,
  message: { error: 'Is number se aaj kaafi complaints aa chuki hain. Kripya humein call karein.' },
});

router.post(
  '/complaints',
  addressLimit,
  validate({ body: publicComplaintBody }),
  phoneLimit,
  async (req, res) => {
    await createPublicComplaint(req.valid.body);
    // Same answer for unknown numbers, so nobody can test who is a customer.
    res.status(202).json({ ok: true });
  },
);

// Links are long random IDs; this limit also stops anyone from guessing them.
const payLimit = limiter({
  windowMs: HOUR,
  limit: 200,
  message: { error: 'Abhi bahut zyada requests aa rahi hain. Thodi der baad try karein.' },
});

const claimLimit = limiter({
  windowMs: 24 * HOUR,
  limit: 10,
  keyGenerator: (req) => req.valid.params.token,
  message: { error: 'Aaj kaafi baar try ho chuka hai. Kripya humein call karein.' },
});

router.get('/pay/:token', payLimit, validate({ params: payParams }), async (req, res) => {
  res.set('Cache-Control', 'no-store').json(await getPayPage(req.valid.params.token));
});

router.post(
  '/pay/:token/claims',
  payLimit,
  validate({ params: payParams, body: claimBody }),
  claimLimit,
  async (req, res) => {
    await createClaim(req.valid.params.token, req.valid.body);
    res.status(201).json({ ok: true });
  },
);

export default router;
