/**
 * Development helper: boots an in-memory MongoDB that stays alive as long as
 * this process runs, so you can run the full stack without installing MongoDB.
 * Usage: node scripts/mongo-dev.js   (prints MONGO_URI=... on stdout)
 */
const { MongoMemoryServer } = require('mongodb-memory-server');

(async () => {
  const mongod = await MongoMemoryServer.create();
  console.log('MONGO_URI=' + mongod.getUri('expense_tracker'));
  setInterval(() => {}, 1 << 30); // keep the process (and mongod) alive
})().catch((err) => {
  console.error('Failed to start in-memory MongoDB:', err.message);
  process.exit(1);
});
