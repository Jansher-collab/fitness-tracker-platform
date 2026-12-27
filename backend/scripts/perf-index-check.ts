import mongoose from 'mongoose';
import os from 'os';
import { ENV } from '../src/config/env';
import { WorkoutsModel } from '../src/modules/workouts/models/workouts.model';
import { initDatabaseIndexes } from '../src/database/indexes';

const USER_COUNT = 50;
const DOC_COUNT = 20000;

function summarize(explain: any) {
  const stats = explain.executionStats || {};
  const plan = explain.queryPlanner?.winningPlan || {};
  return {
    executionTimeMillis: stats.executionTimeMillis,
    totalDocsExamined: stats.totalDocsExamined,
    totalKeysExamined: stats.totalKeysExamined,
    nReturned: stats.nReturned,
    winningStage: plan.stage || plan.queryPlan?.stage,
  };
}

function assertScratchDatabase(uri: string): void {
  const databaseName = uri.split('?')[0].split('/').pop() || '';
  if (!databaseName.endsWith('_perf_bench')) {
    throw new Error(
      `Refusing to run: this benchmark drops its database, so the URI database name must end with "_perf_bench" (got "${databaseName || 'none'}").`
    );
  }
}

async function main() {
  assertScratchDatabase(ENV.MONGODB_URI);
  await mongoose.connect(ENV.MONGODB_URI, { runtimeAdapters: { os } } as any);
  await mongoose.connection.dropDatabase();

  const userIds = Array.from({ length: USER_COUNT }, () => new mongoose.Types.ObjectId());
  const now = Date.now();
  const docs = Array.from({ length: DOC_COUNT }, (_, i) => ({
    name: `Bench Workout ${i}`,
    title: 'Bench',
    userId: userIds[i % USER_COUNT],
    trainerId: userIds[(i + 1) % USER_COUNT],
    status: i % 10 === 0 ? 'archived' : 'active',
    createdAt: new Date(now - i * 60000),
    updatedAt: new Date(now - i * 60000),
  }));

  for (let i = 0; i < docs.length; i += 2000) {
    await WorkoutsModel.insertMany(docs.slice(i, i + 2000));
  }

  // Baseline: only the single-field createdAt index exists.
  await WorkoutsModel.createIndexes();

  const query = { userId: userIds[3], status: 'active' };
  const sort = { createdAt: -1 as const, _id: -1 as const };

  const before = (await WorkoutsModel.find(query)
    .sort(sort)
    .limit(50)
    .explain('executionStats')) as any;

  await initDatabaseIndexes();
  console.log(
    'indexes:',
    (await WorkoutsModel.collection.indexes()).map((index) => index.key)
  );

  // Warm the newly created index so the reported timing reflects steady-state
  // query performance rather than first-load index I/O.
  await WorkoutsModel.find(query).sort(sort).limit(50).exec();

  const after = (await WorkoutsModel.find(query)
    .sort(sort)
    .limit(50)
    .explain('executionStats')) as any;

  console.log(
    JSON.stringify(
      {
        collection: WorkoutsModel.collection.name,
        documents: DOC_COUNT,
        query,
        before: summarize(before),
        after: summarize(after),
      },
      null,
      2
    )
  );

  await mongoose.connection.dropDatabase();
  await mongoose.disconnect();
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
