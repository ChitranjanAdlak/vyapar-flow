import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma.js';
import { requireAuth } from '../middleware/auth.js';

export const deliveryRouter = Router();
deliveryRouter.use(requireAuth);

const deliverySchema = z.object({
  customerId: z.string().min(1),
  deliveryDate: z.string().min(1),
  deliveryPlace: z.string().trim().min(2),
  product: z.string().trim().min(2),
  quantityKg: z.number().positive(),
  marketRatePerKg: z.number().positive(),
  actualRatePerKg: z.number().positive(),
  remarks: z.string().optional(),
});

deliveryRouter.get('/', async (req, res, next) => {
  try {
    const userId = req.user!.userId;
    const deliveries = await prisma.delivery.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
    });
    res.json(deliveries);
  } catch (err) {
    next(err);
  }
});

deliveryRouter.post('/', async (req, res, next) => {
  try {
    const userId = req.user!.userId;
    const input = deliverySchema.parse(req.body);
    const customer = await prisma.customer.findFirst({
      where: { id: input.customerId, userId },
    });
    if (!customer) {
      res.status(404).json({ error: 'Selected customer not found' });
      return;
    }

    const existingBills = await prisma.delivery.findMany({
      where: { userId },
      select: { billNumber: true },
    });
    const year = new Date().getFullYear();
    const maxNum = existingBills.reduce((max, d) => {
      const m = d.billNumber.match(/(\d+)$/);
      return Math.max(max, m ? Number(m[1]) : 100);
    }, 100);
    const billNumber = `INV-${year}-${String(maxNum + 1).padStart(4, '0')}`;
    const totalAmount = Math.round(input.quantityKg * input.actualRatePerKg);

    const delivery = await prisma.delivery.create({
      data: {
        ...input,
        userId,
        billNumber,
        totalAmount,
        createdAt: new Date().toISOString(),
      },
    });

    const notification = await prisma.notification.create({
      data: {
        userId,
        titleEn: 'Delivery Dispatched',
        titleHi: 'नई डिलीवरी दर्ज',
        descriptionEn: `${delivery.quantityKg} KG to ${customer.name} (${delivery.deliveryPlace}) — ${delivery.billNumber}`,
        descriptionHi: `${customer.name} (${delivery.deliveryPlace}) को ${delivery.quantityKg} किग्रा — ${delivery.billNumber}`,
        type: 'delivery',
        link: `/customers/${customer.id}`,
      },
    });

    res.status(201).json({ delivery, notification });
  } catch (err) {
    next(err);
  }
});
