import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma.js';
import { requireAuth } from '../middleware/auth.js';
import { processAssistantMessage } from '../services/assistantEngine.js';

export const assistantRouter = Router();
assistantRouter.use(requireAuth);

const chatSchema = z.object({
  message: z.string().trim().min(1),
  language: z.enum(['en', 'hi']).default('en'),
});

const executeSchema = z.object({
  permissionStep1Granted: z.literal(true),
  permissionStep2Confirmed: z.literal(true),
  action: z.object({
    type: z.enum([
      'add_delivery',
      'add_payment',
      'add_customer',
      'add_driver_trip',
      'add_driver_payment',
      'update_market_rate',
      'delete_customer',
    ]),
    payload: z.record(z.unknown()),
  }),
});

assistantRouter.post('/chat', async (req, res, next) => {
  try {
    const { message, language } = chatSchema.parse(req.body);
    const response = await processAssistantMessage(message, language, req.user!.userId);
    res.json(response);
  } catch (err) {
    next(err);
  }
});

assistantRouter.post('/execute', async (req, res, next) => {
  try {
    const parsed = executeSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(403).json({
        error:
          'Double permission (Step 1 + Step 2 confirmation) is required before executing AI actions.',
      });
      return;
    }

    const userId = req.user!.userId;
    const { type, payload } = parsed.data.action;

    if (type === 'update_market_rate') {
      const rate = z.coerce.number().positive().parse(payload.rate);
      await prisma.businessSettings.update({
        where: { userId },
        data: { defaultMarketRatePerKg: rate },
      });
      res.json({
        ok: true,
        summaryEn: `Default market rate updated to ₹${rate}/KG.`,
        summaryHi: `डिफ़ॉल्ट बाजार भाव ₹${rate}/किग्रा अपडेट हो गया है।`,
        link: '/settings',
      });
      return;
    }

    if (type === 'add_customer') {
      const input = z
        .object({
          name: z.string().trim().min(2),
          mobile: z.string().trim().regex(/^[6-9]\d{9}$/),
          villageCity: z.string().trim().min(2),
          address: z.string().trim().min(3),
          notes: z.string().optional(),
        })
        .parse(payload);

      const all = await prisma.customer.findMany({
        where: { userId },
        select: { code: true },
      });
      const maxNum = all.reduce((max, c) => {
        const m = c.code.match(/(\d+)$/);
        return Math.max(max, m ? Number(m[1]) : 1000);
      }, 1000);

      const customer = await prisma.customer.create({
        data: {
          ...input,
          userId,
          code: `PA-${maxNum + 1}`,
          createdAt: new Date().toISOString().slice(0, 10),
        },
      });
      res.json({
        ok: true,
        summaryEn: `Customer "${customer.name}" (${customer.code}) added successfully.`,
        summaryHi: `ग्राहक "${customer.name}" (${customer.code}) सफलतापूर्वक जुड़ गया है।`,
        link: `/customers/${customer.id}`,
      });
      return;
    }

    if (type === 'add_delivery') {
      const input = z
        .object({
          customerId: z.string().min(1),
          deliveryDate: z.string().min(1),
          deliveryPlace: z.string().trim().min(2),
          product: z.string().trim().min(2),
          quantityKg: z.coerce.number().positive(),
          marketRatePerKg: z.coerce.number().positive(),
          actualRatePerKg: z.coerce.number().positive(),
          remarks: z.string().optional(),
        })
        .parse(payload);

      const customer = await prisma.customer.findFirst({
        where: { id: input.customerId, userId },
      });
      if (!customer) {
        res.status(404).json({ error: 'Customer not found' });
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

      await prisma.notification.create({
        data: {
          userId,
          titleEn: 'AI Assistant: Delivery Recorded',
          titleHi: 'AI सहायक: नई डिलीवरी दर्ज',
          descriptionEn: `${delivery.quantityKg} KG to ${customer.name} — ${delivery.billNumber}`,
          descriptionHi: `${customer.name} को ${delivery.quantityKg} किग्रा — ${delivery.billNumber}`,
          type: 'delivery',
          link: `/customers/${customer.id}`,
        },
      });

      res.json({
        ok: true,
        summaryEn: `Delivery ${delivery.billNumber} (₹${totalAmount.toLocaleString('en-IN')}) recorded for ${customer.name}.`,
        summaryHi: `${customer.name} के लिए डिलीवरी ${delivery.billNumber} (₹${totalAmount.toLocaleString('en-IN')}) दर्ज हो गई है।`,
        link: `/customers/${customer.id}`,
      });
      return;
    }

    if (type === 'add_payment') {
      const input = z
        .object({
          customerId: z.string().min(1),
          paymentDate: z.string().min(1),
          amount: z.coerce.number().positive(),
          mode: z.enum(['cash', 'upi', 'bank_transfer', 'other']),
          notes: z.string().optional(),
        })
        .parse(payload);

      const customer = await prisma.customer.findFirst({
        where: { id: input.customerId, userId },
      });
      if (!customer) {
        res.status(404).json({ error: 'Customer not found' });
        return;
      }

      const payment = await prisma.payment.create({
        data: {
          ...input,
          userId,
          createdAt: new Date().toISOString(),
        },
      });

      await prisma.notification.create({
        data: {
          userId,
          titleEn: 'AI Assistant: Payment Received',
          titleHi: 'AI सहायक: भुगतान दर्ज हुआ',
          descriptionEn: `₹${payment.amount.toLocaleString('en-IN')} received from ${customer.name}.`,
          descriptionHi: `${customer.name} से ₹${payment.amount.toLocaleString('en-IN')} प्राप्त हुए।`,
          type: 'payment',
          link: `/customers/${customer.id}`,
        },
      });

      res.json({
        ok: true,
        summaryEn: `Payment of ₹${payment.amount.toLocaleString('en-IN')} recorded for ${customer.name}.`,
        summaryHi: `${customer.name} का ₹${payment.amount.toLocaleString('en-IN')} भुगतान दर्ज हो गया है।`,
        link: `/customers/${customer.id}`,
      });
      return;
    }

    if (type === 'add_driver_trip') {
      const input = z
        .object({
          driverId: z.string().min(1),
          tripDate: z.string().min(1),
          fromPlace: z.string().trim().min(2),
          toPlace: z.string().trim().min(2),
          loadWeightKg: z.coerce.number().min(0),
          tripFare: z.coerce.number().positive(),
          routeExpense: z.coerce.number().min(0).default(0),
          remarks: z.string().optional(),
        })
        .parse(payload);

      const driver = await prisma.driver.findFirst({
        where: { id: input.driverId, userId },
      });
      if (!driver) {
        res.status(404).json({ error: 'Driver not found' });
        return;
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

      await prisma.driverTrip.create({
        data: {
          ...input,
          userId,
          tripNumber,
          totalPayable,
          createdAt: new Date().toISOString(),
        },
      });

      res.json({
        ok: true,
        summaryEn: `Trip ${tripNumber} (${input.fromPlace} → ${input.toPlace}, ₹${totalPayable.toLocaleString('en-IN')}) recorded for ${driver.name}.`,
        summaryHi: `${driver.name} की ट्रिप ${tripNumber} (${input.fromPlace} → ${input.toPlace}, ₹${totalPayable.toLocaleString('en-IN')}) दर्ज हो गई है।`,
        link: '/drivers',
      });
      return;
    }

    if (type === 'add_driver_payment') {
      const input = z
        .object({
          driverId: z.string().min(1),
          paymentDate: z.string().min(1),
          amount: z.coerce.number().positive(),
          mode: z.enum(['cash', 'upi', 'bank_transfer', 'other']),
          paymentType: z
            .enum(['trip_settlement', 'advance', 'bhatta', 'salary'])
            .default('trip_settlement'),
          notes: z.string().optional(),
        })
        .parse(payload);

      const driver = await prisma.driver.findFirst({
        where: { id: input.driverId, userId },
      });
      if (!driver) {
        res.status(404).json({ error: 'Driver not found' });
        return;
      }

      await prisma.driverPayment.create({
        data: {
          ...input,
          userId,
          createdAt: new Date().toISOString(),
        },
      });

      res.json({
        ok: true,
        summaryEn: `Payment of ₹${input.amount.toLocaleString('en-IN')} recorded for driver ${driver.name}.`,
        summaryHi: `ड्राइवर ${driver.name} को ₹${input.amount.toLocaleString('en-IN')} का भुगतान दर्ज हो गया है।`,
        link: '/drivers',
      });
      return;
    }

    if (type === 'delete_customer') {
      const customerId = z.string().min(1).parse(payload.customerId);
      const cust = await prisma.customer.findFirst({
        where: { id: customerId, userId },
      });
      if (!cust) {
        res.status(404).json({ error: 'Customer not found' });
        return;
      }
      await prisma.customer.delete({ where: { id: cust.id } });
      res.json({
        ok: true,
        summaryEn: `Customer "${cust.name}" removed.`,
        summaryHi: `ग्राहक "${cust.name}" हटाया गया।`,
        link: '/customers',
      });
    }
  } catch (err) {
    next(err);
  }
});
