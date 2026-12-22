// Reads and checks environment variables once, at startup.
// A missing value stops the server with a clear message.
import 'dotenv/config';
import { z } from 'zod';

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
