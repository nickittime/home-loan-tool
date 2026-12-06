import type { IncomingMessage, ServerResponse } from 'node:http';
import mongoose from 'mongoose';
import { createApp } from './app.js';
import { config } from './config.js';

/** Entry point for serverless hosting (Vercel). Local runs use server.ts. */
const app = createApp();
let connecting: Promise<unknown> | undefined;

function connect(): Promise<unknown> {
  // One connection per warm instance, shared by every request it serves.
  connecting ??= mongoose
    .connect(config.mongoUri, { serverSelectionTimeoutMS: 8_000, maxPoolSize: 5 })
    .catch((err) => {
      connecting = undefined;
      throw err;
    });
  return connecting;
}

export default async function handler(req: IncomingMessage, res: ServerResponse): Promise<void> {
  try {
    await connect();
  } catch (err) {
    console.error('Database connection failed', err instanceof Error ? err.message : err);
    res.statusCode = 503;
    res.setHeader('content-type', 'application/json');
    res.end(JSON.stringify({ error: { code: 'database_unavailable', message: 'The service is not available right now' } }));
    return;
  }
  app(req, res);
}
