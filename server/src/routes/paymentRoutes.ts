import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma.js';
import { requireAuth } from '../middleware/auth.js';

export const paymentRouter = Router();
paymentRouter.use(requireAuth);

const paymentSchema = z.object({
  customerId: z.string().min(1),
  paymentDate: z.string().min(1),
  amount: z.number().positive(),
  mode: z.enum(['cash', 'upi', 'bank_transfer', 'other']),
  referenceNumber: z.string().optional(),
  notes: z.string().optional(),
});

paymentRouter.get('/', async (req, res, next) => {
  try {
    const userId = req.user!.userId;
    const payments = await prisma.payment.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
    });
    res.json(payments);
  } catch (err) {
    next(err);
  }
});

paymentRouter.post('/', async (req, res, next) => {
  try {
    const userId = req.user!.userId;
    const input = paymentSchema.parse(req.body);
    const customer = await prisma.customer.findFirst({
      where: { id: input.customerId, userId },
    });
    if (!customer) {
      res.status(404).json({ error: 'Selected customer not found' });
      return;
    }

    const payment = await prisma.payment.create({
      data: {
        ...input,
        userId,
        createdAt: new Date().toISOString(),
      },
    });

    const notification = await prisma.notification.create({
      data: {
        userId,
        titleEn: 'Payment Received',
        titleHi: 'भुगतान प्राप्त हुआ',
        descriptionEn: `₹${payment.amount.toLocaleString('en-IN')} received from ${customer.name}.`,
        descriptionHi: `${customer.name} से ₹${payment.amount.toLocaleString('en-IN')} प्राप्त हुए।`,
        type: 'payment',
        link: `/customers/${customer.id}`,
      },
    });

    res.status(201).json({ payment, notification });
  } catch (err) {
    next(err);
  }
});
