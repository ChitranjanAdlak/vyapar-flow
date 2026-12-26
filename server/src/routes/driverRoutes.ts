import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma.js';
import { requireAuth } from '../middleware/auth.js';

export const driverRouter = Router();
driverRouter.use(requireAuth);

const driverSchema = z.object({
  name: z.string().trim().min(2),
  mobile: z.string().trim().regex(/^[6-9]\d{9}$/),
  vehicleNumber: z.string().trim().min(4),
  vehicleType: z.string().trim().min(2),
  licenseNumber: z.string().trim().min(4),
  address: z.string().trim().min(3),
  defaultTripFare: z.number().min(0),
  status: z.enum(['active', 'inactive']),
  notes: z.string().optional(),
});

const tripSchema = z.object({
  driverId: z.string().min(1),
  tripDate: z.string().min(1),
  fromPlace: z.string().trim().min(2),
  toPlace: z.string().trim().min(2),
  customerId: z.string().optional(),
  loadWeightKg: z.number().min(0),
  distanceKm: z.number().min(0).optional(),
  tripFare: z.number().positive(),
  routeExpense: z.number().min(0),
  remarks: z.string().optional(),
});

const driverPaymentSchema = z.object({
  driverId: z.string().min(1),
  paymentDate: z.string().min(1),
  amount: z.number().positive(),
  mode: z.enum(['cash', 'upi', 'bank_transfer', 'other']),
  paymentType: z.enum(['trip_settlement', 'advance', 'bhatta', 'salary']),
  referenceNumber: z.string().optional(),
  notes: z.string().optional(),
});

driverRouter.get('/', async (req, res, next) => {
  try {
    const userId = req.user!.userId;
    const [drivers, trips, payments] = await Promise.all([
      prisma.driver.findMany({ where: { userId }, orderBy: { joinedDate: 'desc' } }),
      prisma.driverTrip.findMany({ where: { userId }, orderBy: { createdAt: 'desc' } }),
      prisma.driverPayment.findMany({ where: { userId }, orderBy: { createdAt: 'desc' } }),
    ]);
    res.json({ drivers, trips, payments });
  } catch (err) {
    next(err);
  }
});

driverRouter.post('/', async (req, res, next) => {
  try {
    const userId = req.user!.userId;
    const input = driverSchema.parse(req.body);
    const existing = await prisma.driver.findMany({
      where: { userId },
      select: { code: true },
    });
    const maxNum = existing.reduce((max, d) => {
      const m = d.code.match(/(\d+)$/);
      return Math.max(max, m ? Number(m[1]) : 100);
    }, 100);

    const driver = await prisma.driver.create({
      data: {
        ...input,
        userId,
        code: `DRV-${maxNum + 1}`,
        joinedDate: new Date().toISOString().slice(0, 10),
      },
    });
    res.status(201).json({ driver });
  } catch (err) {
    next(err);
  }
});

driverRouter.put('/:id', async (req, res, next) => {
  try {
    const userId = req.user!.userId;
    const existing = await prisma.driver.findFirst({
      where: { id: req.params.id, userId },
    });
    if (!existing) {
      res.status(404).json({ error: 'Driver not found' });
      return;
    }

    const input = driverSchema.parse(req.body);
    const driver = await prisma.driver.update({
      where: { id: existing.id },
      data: input,
    });
    res.json({ driver });
  } catch (err) {
    next(err);
  }
});

driverRouter.delete('/:id', async (req, res, next) => {
  try {
    const userId = req.user!.userId;
    const existing = await prisma.driver.findFirst({
      where: { id: req.params.id, userId },
    });
    if (!existing) {
      res.status(404).json({ error: 'Driver not found' });
      return;
    }
    await prisma.driver.delete({ where: { id: existing.id } });
    res.status(204).send();
  } catch (err) {
    next(err);
  }
});

driverRouter.post('/trips', async (req, res, next) => {
  try {
    const userId = req.user!.userId;
    const input = tripSchema.parse(req.body);
    const driver = await prisma.driver.findFirst({
      where: { id: input.driverId, userId },
    });
    if (!driver) {
      res.status(404).json({ error: 'Selected driver not found' });
      return;
    }

    let safeCustomerId: string | null = null;
    if (input.customerId) {
      const cust = await prisma.customer.findFirst({
        where: { id: input.customerId, userId },
      });
      if (cust) safeCustomerId = cust.id;
    }

    const existingTrips = await prisma.driverTrip.findMany({
      where: { userId },
      select: { tripNumber: true },
    });
    const year = new Date().getFullYear();
    const maxNum = existingTrips.reduce((max, t) => {
      const m = t.tripNumber.match(/(\d+)$/);
      return Math.max(max, m ? Number(m[1]) : 0);
    }, 0);
    const tripNumber = `TRP-${year}-${String(maxNum + 1).padStart(3, '0')}`;
    const totalPayable = Math.round(input.tripFare + input.routeExpense);

    const trip = await prisma.driverTrip.create({
      data: {
        ...input,
        userId,
        customerId: safeCustomerId,
        tripNumber,
        totalPayable,
        createdAt: new Date().toISOString(),
      },
    });

    const notification = await prisma.notification.create({
      data: {
        userId,
        titleEn: 'Driver Trip Recorded',
        titleHi: 'ड्राइवर ट्रिप दर्ज हुई',
        descriptionEn: `${driver.name}: ${trip.fromPlace} → ${trip.toPlace} (₹${totalPayable.toLocaleString('en-IN')})`,
        descriptionHi: `${driver.name}: ${trip.fromPlace} → ${trip.toPlace} (₹${totalPayable.toLocaleString('en-IN')})`,
        type: 'delivery',
        link: '/drivers',
      },
    });

    res.status(201).json({ trip, notification });
  } catch (err) {
    next(err);
  }
});

driverRouter.post('/payments', async (req, res, next) => {
  try {
    const userId = req.user!.userId;
    const input = driverPaymentSchema.parse(req.body);
    const driver = await prisma.driver.findFirst({
      where: { id: input.driverId, userId },
    });
    if (!driver) {
      res.status(404).json({ error: 'Selected driver not found' });
      return;
    }

    const payment = await prisma.driverPayment.create({
      data: {
        ...input,
        userId,
        createdAt: new Date().toISOString(),
      },
    });

    const notification = await prisma.notification.create({
      data: {
        userId,
        titleEn: 'Driver Payment Recorded',
        titleHi: 'ड्राइवर भुगतान दर्ज हुआ',
        descriptionEn: `₹${payment.amount.toLocaleString('en-IN')} paid to ${driver.name}.`,
        descriptionHi: `${driver.name} को ₹${payment.amount.toLocaleString('en-IN')} का भुगतान।`,
        type: 'payment',
        link: '/drivers',
      },
    });

    res.status(201).json({ payment, notification });
  } catch (err) {
    next(err);
  }
});
