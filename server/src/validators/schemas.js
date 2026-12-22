// Input rules for every endpoint. Messages are shown directly in the app.
import { z } from 'zod';
import { todayInIndia } from '../utils/dates.js';

const text = (label, max) =>
  z
    .string({ error: `${label} is required.` })
    .trim()
    .min(1, `${label} is required.`)
    .max(max, `${label} can have at most ${max} characters.`);

const money = (label) =>
  z.coerce
    .number({ error: `${label} must be a number.` })
    .positive(`${label} must be more than 0.`)
    .max(1_000_000, `${label} is too large.`)
    .transform((n) => Math.round(n * 100) / 100)
    .refine((n) => n > 0, `${label} must be more than 0.`);

const date = (label) => z.iso.date({ error: `${label} must be a valid date.` });
const id = (label) => z.uuid({ error: `${label} is not valid.` });
const page = z.coerce.number().int().min(1).max(10_000).default(1);

// Accepts "98765 43210", "+91 98765-43210" or "09876543210"; stores 10 digits.
const phone = z
  .string({ error: 'Phone is required.' })
  .transform((v) => v.replace(/\D/g, '').replace(/^(?:0|91)(?=\d{10}$)/, ''))
  .refine((v) => /^[6-9]\d{9}$/.test(v), 'Enter a 10-digit Indian mobile number.');

export const idParams = z.object({ id: id('Record') });

export const loginBody = z.object({
  email: z.string({ error: 'Email is required.' }).trim().toLowerCase().min(1, 'Email is required.').max(200),
  password: z.string({ error: 'Password is required.' }).min(1, 'Password is required.').max(200),
});

export const planBody = z.object({
  name: text('Plan name', 80),
  speed_mbps: z.coerce
    .number({ error: 'Speed must be a number.' })
    .int('Speed must be a whole number.')
    .positive('Speed must be more than 0.')
    .max(100_000, 'Speed is too large.'),
  monthly_price: money('Monthly price'),
});

export const customerBody = z
  .object({
    name: text('Name', 120),
    phone,
    address: z.string().trim().max(500, 'Address can have at most 500 characters.').default(''),
    plan_id: id('Plan'),
    monthly_price: money('Monthly price'),
    start_date: date('Start date'),
    next_due_date: date('Next due date'),
    status: z.enum(['active', 'inactive'], { error: 'Choose active or inactive.' }).default('active'),
  })
  .refine((c) => c.next_due_date >= c.start_date, {
    path: ['next_due_date'],
    message: 'Next due date cannot be before the start date.',
  });

export const customerQuery = z.object({
  search: z.string().trim().max(100).default(''),
  status: z.enum(['active', 'inactive']).optional(),
  page,
});

export const paymentBody = z.object({
  request_id: id('Request'),
  customer_id: id('Customer'),
  amount: money('Amount'),
  months: z.coerce.number().int().min(1, 'Choose at least 1 month.').max(12, 'Choose up to 12 months.').default(1),
  paid_on: date('Payment date').refine((d) => d <= todayInIndia(), 'Payment date cannot be in the future.'),
  mode: z.enum(['cash', 'upi'], { error: 'Choose cash or UPI.' }),
});

export const paymentQuery = z.object({
  customer_id: id('Customer').optional(),
  from: date('From date').optional(),
  to: date('To date').optional(),
  page,
});

const complaintStatus = z.enum(['open', 'in_progress', 'resolved'], { error: 'Choose a status.' });
const notes = z.string().trim().max(2000, 'Notes can have at most 2000 characters.');

export const complaintBody = z.object({
  customer_id: id('Customer'),
  description: text('Complaint', 1000),
  notes: notes.default(''),
});

// Sent by a customer from the public page.
export const publicComplaintBody = z.object({
  phone,
  description: z
    .string({ error: 'Describe the problem.' })
    .trim()
    .min(5, 'Describe the problem in a little more detail.')
    .max(500, 'Use at most 500 characters.'),
});

// Used by the customer's payment link.
export const payParams = z.object({ token: z.uuid({ error: 'This payment link is not valid.' }) });

export const claimBody = z.object({
  months: z.coerce.number().int().min(1).max(12),
  utr: z
    .string({ error: 'Enter the UTR number.' })
    .transform((v) => v.replace(/\s/g, ''))
    .refine((v) => /^\d{12}$/.test(v), 'A UTR number has 12 digits. Check your payment receipt.'),
});

export const complaintUpdate = z.object({
  description: text('Complaint', 1000),
  status: complaintStatus,
  notes,
});

export const complaintQuery = z.object({
  status: complaintStatus.optional(),
  customer_id: id('Customer').optional(),
  page,
});
