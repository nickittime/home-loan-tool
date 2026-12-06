import { execSync } from 'node:child_process';
import { copyFile, access } from 'node:fs/promises';
import { join } from 'node:path';
import { root, startLocalMongo } from './mongo.mjs';

const env = join(root, '.env');
await access(env).catch(async () => {
  await copyFile(join(root, '.env.example'), env);
  console.log('Created .env from .env.example');
});
execSync('npm run build -w @hl/engine', { cwd: root, stdio: 'inherit' });
console.log('Preparing local MongoDB (the first run downloads it once; later runs work offline)...');
const mongo = await startLocalMongo();
await mongo.stop();
console.log('Setup complete. Start the app with: npm run dev');
