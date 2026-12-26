import { Router } from 'express';
import { prisma } from '../lib/prisma.js';
import { requireAuth } from '../middleware/auth.js';
import {
  buildDefaultSettingsForUser,
  clearUserWorkspaceData,
  seedVikramWorkspace,
} from '../lib/seedData.js';

export const bootstrapRouter = Router();

bootstrapRouter.use(requireAuth);

async function fetchUserBootstrap(userId: string) {
  let settings = await prisma.businessSettings.findUnique({ where: { userId } });
  if (!settings) {
    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (user) {
      settings = await prisma.businessSettings.create({
        data: buildDefaultSettingsForUser({
          userId: user.id,
          ownerName: user.name,
          ownerEmail: user.email,
          businessName: user.businessName || `${user.name} Pashu Aahar`,
          mobile: user.mobile ?? undefined,
        }),
      });
    }
  }

  const [
    customers,
    deliveries,
    payments,
    drivers,
    driverTrips,
    driverPayments,
    notifications,
  ] = await Promise.all([
    prisma.customer.findMany({ where: { userId }, orderBy: { createdAt: 'desc' } }),
    prisma.delivery.findMany({ where: { userId }, orderBy: { createdAt: 'desc' } }),
    prisma.payment.findMany({ where: { userId }, orderBy: { createdAt: 'desc' } }),
    prisma.driver.findMany({ where: { userId }, orderBy: { joinedDate: 'desc' } }),
    prisma.driverTrip.findMany({ where: { userId }, orderBy: { createdAt: 'desc' } }),
    prisma.driverPayment.findMany({ where: { userId }, orderBy: { createdAt: 'desc' } }),
    prisma.notification.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      take: 30,
    }),
  ]);

  return {
    customers,
    deliveries,
    payments,
    drivers,
    driverTrips,
    driverPayments,
    settings,
    notifications,
  };
}

bootstrapRouter.get('/bootstrap', async (req, res, next) => {
  try {
    const payload = await fetchUserBootstrap(req.user!.userId);
    res.json(payload);
  } catch (err) {
    next(err);
  }
});

bootstrapRouter.post('/reset-demo', async (req, res, next) => {
  try {
    const userId = req.user!.userId;
    if (req.user!.email === 'vikram@shreepashuaahar.in') {
      await seedVikramWorkspace(userId);
    } else {
      await clearUserWorkspaceData(userId);
    }
    const payload = await fetchUserBootstrap(userId);
    res.json(payload);
  } catch (err) {
    next(err);
  }
});
