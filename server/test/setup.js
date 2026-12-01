// Loaded by Mocha before any test file (see .mocharc.json).
// Points the app at the TEST database and brings its schema up to date.
import { execSync } from 'node:child_process';
import { config as loadEnv } from 'dotenv';

process.env.NODE_ENV = 'test';
loadEnv({ path: '.env.test', override: true, quiet: true });

// Guard rail: the suite truncates tables, so never run it against a non-test database.
const dbName = new URL(process.env.DATABASE_URL ?? 'postgresql://x/none').pathname.slice(1);
if (!dbName.endsWith('_test')) {
  throw new Error(`Refusing to run tests against "${dbName}": database name must end with _test (see .env.test).`);
}

export async function mochaGlobalSetup() {
  execSync('npx prisma migrate deploy', {
    stdio: 'ignore',
    env: { ...process.env, PRISMA_ENV_FILE: '.env.test' },
  });
}

export async function mochaGlobalTeardown() {
  const { prisma } = await import('../src/lib/prisma.js');
  await prisma.$disconnect();
}
