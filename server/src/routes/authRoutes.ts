import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { prisma } from '../lib/prisma.js';
import { requireAuth, signToken } from '../middleware/auth.js';
import { buildDefaultSettingsForUser } from '../lib/seedData.js';

export const authRouter = Router();

const loginSchema = z.object({
  email: z.string().trim().email(),
  password: z.string().min(4),
});

const registerSchema = z.object({
  name: z.string().trim().min(2),
  businessName: z.string().trim().min(2),
  mobile: z.string().trim().regex(/^[6-9]\d{9}$/),
  email: z.string().trim().email(),
  password: z.string().min(6),
  plan: z.enum(['starter', 'pro', 'enterprise']).optional().default('starter'),
});

authRouter.post('/register', async (req, res, next) => {
  try {
    const input = registerSchema.parse(req.body);
    const normalizedEmail = input.email.toLowerCase();

    const existing = await prisma.user.findUnique({ where: { email: normalizedEmail } });
    if (existing) {
      res.status(409).json({ error: 'An account with this email already exists.' });
      return;
    }

    const passwordHash = await bcrypt.hash(input.password, 10);

    const user = await prisma.$transaction(async (tx) => {
      const created = await tx.user.create({
        data: {
          name: input.name,
          email: normalizedEmail,
          passwordHash,
          role: 'owner',
          businessName: input.businessName,
          mobile: input.mobile,
          plan: input.plan,
        },
      });

      await tx.businessSettings.create({
        data: buildDefaultSettingsForUser({
          userId: created.id,
          ownerName: created.name,
          ownerEmail: created.email,
          businessName: input.businessName,
          mobile: input.mobile,
        }),
      });

      await tx.notification.create({
        data: {
          userId: created.id,
          titleEn: 'Welcome to Pashu Aahar ERP',
          titleHi: 'पशु आहार ERP में स्वागत है',
          descriptionEn: `Your private workspace for ${input.businessName} is ready. Add your first customer or delivery!`,
          descriptionHi: `${input.businessName} के लिए आपका निजी कार्यक्षेत्र तैयार है। अपना पहला ग्राहक या डिलीवरी जोड़ें!`,
          type: 'alert',
          read: false,
          link: '/customers',
        },
      });

      return created;
    });

    const token = signToken({
      userId: user.id,
      email: user.email,
      role: user.role,
      name: user.name,
    });

    res.status(201).json({
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        businessName: user.businessName,
        mobile: user.mobile,
        plan: user.plan,
      },
    });
  } catch (err) {
    next(err);
  }
});

authRouter.post('/login', async (req, res, next) => {
  try {
    const { email, password } = loginSchema.parse(req.body);
    const user = await prisma.user.findUnique({ where: { email: email.toLowerCase() } });
    if (!user) {
      res.status(401).json({ error: 'Invalid email or password' });
      return;
    }

    const ok = await bcrypt.compare(password, user.passwordHash);
    if (!ok) {
      res.status(401).json({ error: 'Invalid email or password' });
      return;
    }

    const token = signToken({
      userId: user.id,
      email: user.email,
      role: user.role,
      name: user.name,
    });

    res.json({
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        businessName: user.businessName,
        mobile: user.mobile,
        plan: user.plan,
      },
    });
  } catch (err) {
    next(err);
  }
});

authRouter.get('/me', requireAuth, async (req, res, next) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user!.userId },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        businessName: true,
        mobile: true,
        plan: true,
      },
    });
    if (!user) {
      res.status(401).json({ error: 'User not found' });
      return;
    }
    res.json({ user });
  } catch (err) {
    next(err);
  }
});
