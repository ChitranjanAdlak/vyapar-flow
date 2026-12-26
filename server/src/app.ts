import express from 'express';
import cors from 'cors';
import { authRouter } from './routes/authRoutes.js';
import { bootstrapRouter } from './routes/bootstrapRoutes.js';
import { customerRouter } from './routes/customerRoutes.js';
import { deliveryRouter } from './routes/deliveryRoutes.js';
import { paymentRouter } from './routes/paymentRoutes.js';
import { driverRouter } from './routes/driverRoutes.js';
import { settingsRouter } from './routes/settingsRoutes.js';
import { notificationRouter } from './routes/notificationRoutes.js';
import { assistantRouter } from './routes/assistantRoutes.js';
import { ensureSeeded } from './middleware/ensureSeeded.js';
import { errorHandler } from './middleware/errorHandler.js';

export function createApp() {
  const app = express();

  app.use(cors());
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', service: 'pashu-aahar-api', timestamp: new Date().toISOString() });
  });

  app.use('/api', ensureSeeded);

  app.use('/api/auth', authRouter);
  app.use('/api', bootstrapRouter);
  app.use('/api/customers', customerRouter);
  app.use('/api/deliveries', deliveryRouter);
  app.use('/api/payments', paymentRouter);
  app.use('/api/drivers', driverRouter);
  app.use('/api/settings', settingsRouter);
  app.use('/api/notifications', notificationRouter);
  app.use('/api/assistant', assistantRouter);

  app.use(errorHandler);

  return app;
}
