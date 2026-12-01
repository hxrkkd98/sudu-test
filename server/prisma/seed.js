// Seed data: one demo login + realistic production orders.
// Idempotent: the user is upserted, and orders are only inserted when the table is empty,
// so it is safe to run on every Render deploy.
// Run with: npm run db:seed
import 'dotenv/config';
import bcrypt from 'bcryptjs';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../src/generated/prisma/client.ts';

const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }) });

const DEMO_EMAIL = process.env.SEED_DEMO_EMAIL ?? 'demo@sudu.ai';
const DEMO_PASSWORD = process.env.SEED_DEMO_PASSWORD ?? 'demo12345';

// Due dates are relative to "today" so priority scores stay meaningful whenever the seed runs.
const daysFromToday = (n) => {
  const d = new Date();
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() + n));
};

const ORDERS = [
  { productName: 'Aluminium Housing A-220', quantity: 1200, status: 'IN_PROGRESS', due: 2 },
  { productName: 'Stainless Steel Bracket SB-14', quantity: 5000, status: 'PENDING', due: 5 },
  { productName: 'PCB Assembly – Controller v3', quantity: 350, status: 'PENDING', due: 1 },
  { productName: 'Hydraulic Valve HV-80', quantity: 80, status: 'IN_PROGRESS', due: 9 },
  { productName: 'Injection-Moulded Cap 38mm', quantity: 25000, status: 'PENDING', due: 14 },
  { productName: 'Gearbox Shaft GS-12', quantity: 600, status: 'PENDING', due: -1 },
  { productName: 'Copper Busbar 200A', quantity: 1500, status: 'COMPLETED', due: -3 },
  { productName: 'Silicone Gasket Kit', quantity: 10000, status: 'PENDING', due: 21 },
  { productName: 'Motor Mount MM-5', quantity: 240, status: 'COMPLETED', due: 0 },
  { productName: 'Sensor Harness SH-9', quantity: 900, status: 'IN_PROGRESS', due: 4 },
  { productName: 'Conveyor Roller CR-60', quantity: 150, status: 'PENDING', due: 30 },
  { productName: 'Laser-Cut Panel LP-3', quantity: 2000, status: 'PENDING', due: 45 },
];

async function main() {
  const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 12);
  await prisma.user.upsert({
    where: { email: DEMO_EMAIL },
    update: {},
    create: { email: DEMO_EMAIL, passwordHash, name: 'Demo Floor Manager' },
  });
  console.log(`Demo user ready: ${DEMO_EMAIL}`);

  const existing = await prisma.productionOrder.count();
  if (existing > 0) {
    console.log(`Skipped orders: table already has ${existing} rows.`);
    return;
  }
  await prisma.productionOrder.createMany({
    data: ORDERS.map(({ due, ...o }) => ({ ...o, dueDate: daysFromToday(due) })),
  });
  console.log(`Inserted ${ORDERS.length} production orders.`);
}

main()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
