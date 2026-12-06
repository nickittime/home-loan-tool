import { spawn, spawnSync } from 'node:child_process';
import { join } from 'node:path';
import { loadEnvFile } from 'node:process';
import { root, startLocalMongo } from './mongo.mjs';

try { loadEnvFile(join(root, '.env')); } catch { /* no .env yet: defaults apply */ }

let mongo = null;
if (!process.env.MONGODB_URI) {
  delete process.env.MONGODB_URI;
  mongo = await startLocalMongo();
  process.env.MONGODB_URI = mongo.uri;
  console.log(`Local MongoDB: ${mongo.uri}`);
}
const env = { ...process.env, NODE_ENV: process.env.NODE_ENV || 'development', NEXT_TELEMETRY_DISABLED: '1', OUTBOX_FILE: 'data/outbox.log' };
const children = ['@hl/api', '@hl/web'].map((name) =>
  spawn(`npm run dev -w ${name}`, { cwd: root, env, stdio: 'inherit', shell: true }));

let closing = false;
async function shutdown(code = 0) {
  if (closing) return;
  closing = true;
  // On Windows, killing the shell leaves its child processes holding the ports.
  children.forEach((c) => (process.platform === 'win32'
    ? spawnSync('taskkill', ['/pid', String(c.pid), '/T', '/F'])
    : c.kill('SIGTERM')));
  await mongo?.stop();
  process.exit(code);
}
process.on('SIGINT', () => shutdown(0));
process.on('SIGTERM', () => shutdown(0));
children.forEach((c) => c.on('exit', (code) => shutdown(code ?? 0)));
