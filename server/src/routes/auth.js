import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { requireAdmin } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { AppError } from '../utils/errors.js';
import { loginBody } from '../validators/schemas.js';

const router = Router();

// Slows down password guessing: 10 failed tries per 15 minutes.
const loginLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  skipSuccessfulRequests: true,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many wrong attempts. Try again after 15 minutes.' },
});

router.post('/login', loginLimit, validate({ body: loginBody }), async (req, res) => {
  const { email, password } = req.valid.body;
  // Always check the password, so response time does not reveal a correct email.
  const passwordOk = await bcrypt.compare(password, env.ADMIN_PASSWORD_HASH);
  if (!passwordOk || email !== env.ADMIN_EMAIL) {
    throw new AppError(401, 'Email or password is wrong.');
  }

  const token = jwt.sign({}, env.JWT_SECRET, {
    subject: env.ADMIN_EMAIL,
    expiresIn: env.JWT_EXPIRES_IN,
  });
  res.json({ token, email: env.ADMIN_EMAIL });
});

// Lets the app check a saved login. Logout happens in the app: it deletes the token.
router.get('/me', requireAdmin, (req, res) => res.json(req.admin));

export default router;
