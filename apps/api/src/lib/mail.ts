import { appendFile, mkdir } from 'node:fs/promises';
import { dirname } from 'node:path';
import { config } from '../config.js';
import { HttpError } from './errors.js';

/** Offline "email": printed and appended to a local file. Replace with a mail provider before hosting. */
export async function sendCode(email: string, code: string): Promise<void> {
  if (config.production) {
    // Never write codes to logs on a hosted server.
    throw new HttpError(503, 'signup_closed', 'New sign-ups are not open yet. Please use a demo account.');
  }
  const line = `${new Date().toISOString()} verification code for ${email}: ${code}\n`;
  console.log(`[outbox] ${line.trim()}`);
  await mkdir(dirname(config.outboxFile), { recursive: true });
  await appendFile(config.outboxFile, line);
}
