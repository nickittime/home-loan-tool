import mongoose from 'mongoose';
import { config } from './config.js';
import { seed } from './seed.js';

await mongoose.connect(config.mongoUri);
await seed();
await mongoose.disconnect();
console.log('Seed complete.');
