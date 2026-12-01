import request from 'supertest';
import app from '../src/app.js';
import { prisma } from '../src/lib/prisma.js';

export { app, prisma };

/** Empties every table and resets id sequences so each test starts clean. */
export async function resetDb() {
  await prisma.$executeRawUnsafe('TRUNCATE TABLE production_orders, users RESTART IDENTITY CASCADE');
}

/** Registers a user and returns a ready-to-use `Authorization` header value. */
export async function authHeader(email = 'manager@test.local') {
  const res = await request(app).post('/api/auth/register').send({ email, password: 'password123' });
  return `Bearer ${res.body.accessToken}`;
}
