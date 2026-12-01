// One shared PrismaClient per process. Prisma 7 talks to Postgres through the `pg` driver adapter.
// The generated client is TypeScript; Node >= 22.18 loads it natively (type stripping).
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../generated/prisma/client.ts';
import { config } from '../config.js';

const adapter = new PrismaPg({ connectionString: config.databaseUrl });

export const prisma = new PrismaClient({ adapter });
