import mongoose from 'mongoose';
import { createApp } from './app.js';
import { config } from './config.js';
import { seed } from './seed.js';

await mongoose.connect(config.mongoUri);
await mongoose.syncIndexes();
if (!config.production && process.env.SEED_ON_START !== 'false') await seed();

createApp().listen(config.port, config.host, () => console.log(`API listening on http://${config.host}:${config.port}`));
