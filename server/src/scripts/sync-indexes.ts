
import { connectDB, disconnectDB } from '../db/connection.js';
import { ensureIndexes } from '../db/indexes.js';

async function run() {
  const db = await connectDB();
  await ensureIndexes(db, { strict: true });
  console.log(`All PrintCraft MongoDB indexes ensured on "${db.databaseName}".`);
}

run()
  .catch((err) => {
    console.error('Failed to sync indexes:', err instanceof Error ? err.message : err);
    process.exitCode = 1;
  })
  .finally(() => disconnectDB());
