// Prisma CLI configuration (migrate, generate, seed, studio).
// Locally, DATABASE_URL comes from .env (or .env.test when PRISMA_ENV_FILE is set);
// on Render it is injected as a real environment variable, so a missing file is fine.
import { config as loadEnv } from 'dotenv';
import { defineConfig } from 'prisma/config';

loadEnv({ path: process.env.PRISMA_ENV_FILE ?? '.env', quiet: true });

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: {
    path: 'prisma/migrations',
    seed: 'node prisma/seed.js',
  },
  datasource: {
    // Placeholder lets `prisma generate` run during install before DATABASE_URL exists.
    url: process.env.DATABASE_URL ?? 'postgresql://placeholder@localhost:5432/placeholder',
  },
});
