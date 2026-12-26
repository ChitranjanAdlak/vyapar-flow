import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma.js';
import { requireAuth } from '../middleware/auth.js';

export const settingsRouter = Router();
settingsRouter.use(requireAuth);

const settingsSchema = z.object({
  businessName: z.string().trim().min(2),
  businessNameHi: z.string().trim().min(2),
  tagline: z.string().trim().min(2),
  address: z.string().trim().min(3),
  cityState: z.string().trim().min(2),
  mobile: z.string().trim().regex(/^[6-9]\d{9}$/),
  email: z.string().trim().email(),
  defaultMarketRatePerKg: z.number().positive(),
  defaultProductName: z.string().trim().min(2),
  gstEnabled: z.boolean(),
  gstin: z.string().optional().default(''),
  gstRatePercent: z.number().min(0),
  bankName: z.string().trim().min(2),
  accountNumber: z.string().trim().min(4),
  ifscCode: z.string().trim().min(4),
  upiId: z.string().optional().default(''),
  invoiceFooterNote: z.string().optional().default(''),
  ownerName: z.string().trim().min(2),
  ownerRole: z.string().trim().min(2),
  ownerEmail: z.string().trim().email(),
});

settingsRouter.get('/', async (req, res, next) => {
  try {
    const userId = req.user!.userId;
    const settings = await prisma.businessSettings.findUnique({ where: { userId } });
    res.json({ settings });
  } catch (err) {
    next(err);
  }
});

settingsRouter.put('/', async (req, res, next) => {
  try {
    const userId = req.user!.userId;
    const input = settingsSchema.parse(req.body);
    const settings = await prisma.businessSettings.upsert({
      where: { userId },
      update: input,
      create: { userId, ...input },
    });
    res.json({ settings });
  } catch (err) {
    next(err);
  }
});
