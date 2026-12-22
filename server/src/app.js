import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { env } from './config/env.js';
import { requireAdmin } from './middleware/auth.js';
import { errorHandler, notFound } from './middleware/errorHandler.js';
import authRoutes from './routes/auth.js';
import claimRoutes from './routes/claims.js';
import complaintRoutes from './routes/complaints.js';
import customerRoutes from './routes/customers.js';
import dashboardRoutes from './routes/dashboard.js';
import exportRoutes from './routes/exports.js';
import paymentRoutes from './routes/payments.js';
import planRoutes from './routes/plans.js';
import publicRoutes from './routes/public.js';

export const app = express();

app.set('trust proxy', 1); // Render puts one proxy in front; needed for the login limit.
app.use(helmet());
app.use(cors({ origin: env.CLIENT_ORIGIN }));
app.use(express.json({ limit: '50kb' }));

app.get('/api/health', (_req, res) => res.json({ ok: true }));
app.use('/api/auth', authRoutes);
app.use('/api/public', publicRoutes);

// Everything below needs a login. Business data must not be cached.
app.use('/api', requireAdmin, (_req, res, next) => {
  res.set('Cache-Control', 'no-store');
  next();
});
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/customers', customerRoutes);
app.use('/api/plans', planRoutes);
app.use('/api/payments', paymentRoutes);
app.use('/api/complaints', complaintRoutes);
app.use('/api/claims', claimRoutes);
app.use('/api/export', exportRoutes);

app.use(notFound);
app.use(errorHandler);
