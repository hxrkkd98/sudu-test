import { Router } from 'express';
import { prisma } from '../lib/prisma.js';

const router = Router();

// Render health check: 200 only when the API can reach Postgres.
router.get('/healthz', async (req, res) => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    res.json({ status: 'ok', db: 'ok' });
  } catch {
    res.status(503).json({ status: 'error', db: 'unreachable' });
  }
});

export default router;
