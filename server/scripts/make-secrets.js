// Asks for the admin password and prints the two secret lines for .env.
// The password itself is never saved anywhere.
import { randomBytes } from 'node:crypto';
import { createInterface } from 'node:readline/promises';
import bcrypt from 'bcryptjs';

const rl = createInterface({ input: process.stdin, output: process.stdout });
const password = await rl.question('Choose an admin password (at least 8 characters): ');
rl.close();

// bcrypt only reads the first 72 bytes, so a longer password would be cut silently.
if (password.length < 8 || Buffer.byteLength(password) > 72) {
  console.error('The password must be 8 to 72 characters. Run the command again.');
  process.exit(1);
}

console.log('\nCopy these two lines into server/.env:\n');
console.log(`ADMIN_PASSWORD_HASH=${await bcrypt.hash(password, 12)}`);
console.log(`JWT_SECRET=${randomBytes(48).toString('hex')}\n`);
