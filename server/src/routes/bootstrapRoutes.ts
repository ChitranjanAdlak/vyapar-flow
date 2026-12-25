import { Router } from 'express';
import { prisma } from '../lib/prisma.js';
import { requireAuth } from '../middleware/auth.js';
import { seedInitialData } from '../lib/seedData.js';

export const bootstrapRouter = Router();

bootstrapRouter.use(requireAuth);

bootstrapRouter.get('/bootstrap', async (_req, res, next) => {
  try {
    const [
      customers,
      deliveries,
      payments,
      drivers,
      driverTrips,
      driverPayments,
      settings,
      notifications,
    ] = await Promise.all([
      prisma.customer.findMany({ orderBy: { createdAt: 'desc' } }),
      prisma.delivery.findMany({ orderBy: { createdAt: 'desc' } }),
      prisma.payment.findMany({ orderBy: { createdAt: 'desc' } }),
      prisma.driver.findMany({ orderBy: { joinedDate: 'desc' } }),
      prisma.driverTrip.findMany({ orderBy: { createdAt: 'desc' } }),
      prisma.driverPayment.findMany({ orderBy: { createdAt: 'desc' } }),
      prisma.businessSettings.findUnique({ where: { id: 'default' } }),
      prisma.notification.findMany({ orderBy: { createdAt: 'desc' }, take: 30 }),
    ]);

    res.json({
      customers,
      deliveries,
      payments,
      drivers,
      driverTrips,
      driverPayments,
      settings,
      notifications,
    });
  } catch (err) {
    next(err);
  }
});

bootstrapRouter.post('/reset-demo', async (_req, res, next) => {
  try {
    await seedInitialData({ resetAdmin: false });
    const [
      customers,
      deliveries,
      payments,
      drivers,
      driverTrips,
      driverPayments,
      settings,
      notifications,
    ] = await Promise.all([
      prisma.customer.findMany({ orderBy: { createdAt: 'desc' } }),
      prisma.delivery.findMany({ orderBy: { createdAt: 'desc' } }),
      prisma.payment.findMany({ orderBy: { createdAt: 'desc' } }),
      prisma.driver.findMany({ orderBy: { joinedDate: 'desc' } }),
      prisma.driverTrip.findMany({ orderBy: { createdAt: 'desc' } }),
      prisma.driverPayment.findMany({ orderBy: { createdAt: 'desc' } }),
      prisma.businessSettings.findUnique({ where: { id: 'default' } }),
      prisma.notification.findMany({ orderBy: { createdAt: 'desc' }, take: 30 }),
    ]);

    res.json({
      customers,
      deliveries,
      payments,
      drivers,
      driverTrips,
      driverPayments,
      settings,
      notifications,
    });
  } catch (err) {
    next(err);
  }
});
