// Express app (no listen) so tests can import it with Supertest.
import express from 'express';
import cookieParser from 'cookie-parser';
import cors from 'cors';
import helmet from 'helmet';
import { config } from './config.js';
import healthRoutes from './routes/health.routes.js';
import authRoutes from './routes/auth.routes.js';
import orderRoutes from './routes/orders.routes.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';

const app = express();

app.set('trust proxy', 1); // Render terminates TLS at its proxy
app.use(helmet());
app.use(
  cors({
    origin: config.clientOrigins,
    credentials: true, // lets the browser send the refresh-token cookie
    exposedHeaders: ['X-Total-Count', 'X-Page', 'X-Limit', 'Location'],
  }),
);
app.use(express.json({ limit: '100kb' }));
app.use(cookieParser());

app.use(healthRoutes);
app.use('/api/auth', authRoutes);
app.use('/api/orders', orderRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

export default app;
