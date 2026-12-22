// Reads and checks environment variables once, at startup.
// A missing value stops the server with a clear message.
import 'dotenv/config';
import { z } from 'zod';

// An optional setting that is left empty counts as not set.
const optional = (rule) => z.preprocess((v) => v?.trim() || undefined, rule.optional());

const schema = z.object({
  PORT: z.coerce.number().int().positive().default(4000),
  SUPABASE_URL: z.url('must be your Supabase project URL'),
  SUPABASE_SERVICE_KEY: z
    .string({ error: 'is missing' })
    .min(20, 'is missing')
    .refine((key) => !isPublicKey(key), 'is the public key; use the secret / service_role key'),
  ADMIN_EMAIL: z.email('must be a valid email').transform((v) => v.toLowerCase()),
  ADMIN_PASSWORD_HASH: z
    .string({ error: 'is missing; run "npm run setup:secrets"' })
    .regex(/^\$2[aby]\$\d{2}\$.{53}$/, 'is not valid; run "npm run setup:secrets"'),
  JWT_SECRET: z.string({ error: 'is missing; run "npm run setup:secrets"' }).min(32, 'needs 32+ characters; run "npm run setup:secrets"'),
  JWT_EXPIRES_IN: z.string().regex(/^\d+[smhd]$/, 'must look like 7d or 12h').default('7d'),
  // UPI payment links. Without UPI_ID the feature stays off.
  UPI_ID: optional(z.string().regex(/^[\w.-]+@[A-Za-z][A-Za-z0-9]+$/, 'must look like name@bank')),
  UPI_NAME: optional(z.string().max(50, 'is too long')),
  // UPI apps block pay buttons for personal UPI IDs, so the button is only
  // for a merchant (business) UPI ID.
  UPI_MERCHANT: optional(z.enum(['yes', 'no'], 'must be yes or no')),
  OWNER_WHATSAPP: optional(
    z
      .string()
      .transform((v) => v.replace(/\D/g, '').replace(/^(?:0|91)(?=\d{10}$)/, ''))
      .refine((v) => /^[6-9]\d{9}$/.test(v), 'must be a 10-digit mobile number'),
  ),
  CLIENT_ORIGIN: z
    .string()
    .min(1)
    .default('http://localhost:5173')
    .transform((v) => v.split(',').map((o) => o.trim().replace(/\/+$/, '')).filter(Boolean)),
});

// The public key cannot read our tables, so catch that mix-up early.
function isPublicKey(key) {
  if (key.startsWith('sb_publishable_')) return true;
  try {
    return JSON.parse(Buffer.from(key.split('.')[1], 'base64url')).role === 'anon';
  } catch {
    return false; // Not a legacy JWT key.
  }
}

const result = schema.safeParse(process.env);

if (!result.success) {
  console.error('\nNetBill cannot start. Fix these values in server/.env:');
  for (const issue of result.error.issues) {
    console.error(`  - ${issue.path[0]}: ${issue.message}`);
  }
  console.error('');
  process.exit(1);
}

export const env = result.data;
