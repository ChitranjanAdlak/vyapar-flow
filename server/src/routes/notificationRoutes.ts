import { Router } from 'express';
import { prisma } from '../lib/prisma.js';
import { requireAuth } from '../middleware/auth.js';

export const notificationRouter = Router();
notificationRouter.use(requireAuth);

notificationRouter.post('/mark-read', async (_req, res, next) => {
  try {
    await prisma.notification.updateMany({ data: { read: true } });
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});
