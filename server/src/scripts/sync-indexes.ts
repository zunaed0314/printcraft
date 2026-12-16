/** Creates/updates every MongoDB index declared in the models. Usage: npm run db:indexes */
import mongoose from 'mongoose';
import { connectDB, disconnectDB } from '../db/connection.js';
import '../models';

async function run() {
  await connectDB();
  for (const name of mongoose.modelNames()) {
    await mongoose.model(name).syncIndexes();
    console.log(`indexes synced: ${name}`);
  }
}

run()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(() => disconnectDB());
