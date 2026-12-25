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

customerRouter.get('/', async (_req, res, next) => {
  try {
    const customers = await prisma.customer.findMany({ orderBy: { createdAt: 'desc' } });
    res.json(customers);
  } catch (err) {
    next(err);
  }
});

customerRouter.post('/', async (req, res, next) => {
  try {
    const input = customerSchema.parse(req.body);
    const all = await prisma.customer.findMany({ select: { code: true } });
    const maxNum = all.reduce((max, c) => {
      const m = c.code.match(/(\d+)$/);
      return Math.max(max, m ? Number(m[1]) : 1000);
    }, 1000);
    const code = `PA-${maxNum + 1}`;

    const customer = await prisma.customer.create({
      data: {
        ...input,
        code,
        createdAt: todayISO(),
      },
    });

    const notification = await prisma.notification.create({
      data: {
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
    const input = customerSchema.parse(req.body);
    const customer = await prisma.customer.update({
      where: { id: req.params.id },
      data: input,
    });
    res.json({ customer });
  } catch (err) {
    next(err);
  }
});

customerRouter.delete('/:id', async (req, res, next) => {
  try {
    await prisma.customer.delete({ where: { id: req.params.id } });
    res.status(204).send();
  } catch (err) {
    next(err);
  }
});
