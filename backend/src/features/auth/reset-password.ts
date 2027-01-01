/**
 * The way back in for someone who lost their password and has no colleague to set a new one:
 *
 *   npm run reset-password -- admin@example.com
 *
 * Prints a new password and signs the account out of every device.
 */
import { eq } from 'drizzle-orm';
import { randomBytes } from 'node:crypto';
import { Pool } from 'pg';
import { env } from '../../config/env.js';
import { openDatabase } from '../../database/database.module.js';
import { sessions, users } from '../../database/schema/index.js';
import { hashPassword } from './passwords.js';

const email = process.argv[2]?.trim().toLowerCase() ?? '';
const password = randomBytes(9).toString('base64url');
const pool = new Pool({ connectionString: env.DATABASE_URL, max: 1 });

try {
  const db = openDatabase(pool);
  const [user] = await db.update(users).set({ passwordHash: await hashPassword(password) }).where(eq(users.email, email)).returning({ id: users.id });
  if (user) {
    await db.delete(sessions).where(eq(sessions.userId, user.id));
    console.log(`New password for ${email}: ${password}`);
  } else {
    console.error(email ? `No account uses ${email}` : 'Write the email of the account: npm run reset-password -- admin@example.com');
    process.exitCode = 1;
  }
} finally {
  await pool.end();
}
