import { mkdir } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { MongoMemoryServer } from 'mongodb-memory-server';

export const root = join(dirname(fileURLToPath(import.meta.url)), '..');

/** A real mongod on this machine, with data kept in .data/db between runs. */
export async function startLocalMongo() {
  const dbPath = join(root, '.data', 'db');
  await mkdir(dbPath, { recursive: true });
  const server = await MongoMemoryServer.create({ instance: { dbPath, storageEngine: 'wiredTiger', port: 27027 } });
  return { uri: server.getUri('homeloan'), stop: () => server.stop({ doCleanup: false }) };
}
