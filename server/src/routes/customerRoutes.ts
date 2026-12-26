import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma.js';
import { requireAuth } from '../middleware/auth.js';

export const customerRouter = Router();
customerRouter.use(requireAuth);

const customerSchema = z.object({
  name: z.string().trim().min(2),
  mobile: z.string().trim().regex(/^[6-9]\d{9}$/),
  address: z.string().trim().min(3),
  villageCity: z.string().trim().min(2),
  notes: z.string().optional(),
});

function todayISO(): string {
  return new Date().toISOString().slice(0, 10);
}

customerRouter.get('/', async (req, res, next) => {
  try {
    const userId = req.user!.userId;
    const customers = await prisma.customer.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
    });
    res.json(customers);
  } catch (err) {
    next(err);
  }
});

customerRouter.post('/', async (req, res, next) => {
  try {
    const userId = req.user!.userId;
    const input = customerSchema.parse(req.body);
    const all = await prisma.customer.findMany({
      where: { userId },
      select: { code: true },
    });
    const maxNum = all.reduce((max, c) => {
      const m = c.code.match(/(\d+)$/);
      return Math.max(max, m ? Number(m[1]) : 1000);
    }, 1000);
    const code = `PA-${maxNum + 1}`;

    const customer = await prisma.customer.create({
      data: {
        ...input,
        userId,
        code,
        createdAt: todayISO(),
      },
    });

    const notification = await prisma.notification.create({
      data: {
        userId,
        titleEn: 'New Customer Added',
        titleHi: 'नया ग्राहक जोड़ा गया',
        descriptionEn: `${customer.name} (${customer.villageCity}) added as ${customer.code}.`,
        descriptionHi: `${customer.name} (${customer.villageCity}) को ${customer.code} के रूप में जोड़ा गया।`,
        type: 'alert',
        link: `/customers/${customer.id}`,
      },
    });

    res.status(201).json({ customer, notification });
  } catch (err) {
    next(err);
  }
});

customerRouter.put('/:id', async (req, res, next) => {
  try {
    const userId = req.user!.userId;
    const existing = await prisma.customer.findFirst({
      where: { id: req.params.id, userId },
    });
    if (!existing) {
      res.status(404).json({ error: 'Customer not found' });
      return;
    }

    const input = customerSchema.parse(req.body);
    const customer = await prisma.customer.update({
      where: { id: existing.id },
      data: input,
    });
    res.json({ customer });
  } catch (err) {
    next(err);
  }
});

customerRouter.delete('/:id', async (req, res, next) => {
  try {
    const userId = req.user!.userId;
    const existing = await prisma.customer.findFirst({
      where: { id: req.params.id, userId },
    });
    if (!existing) {
      res.status(404).json({ error: 'Customer not found' });
      return;
    }
    await prisma.customer.delete({ where: { id: existing.id } });
    res.status(204).send();
  } catch (err) {
    next(err);
  }
});
