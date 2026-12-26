import type { NextFunction, Request, Response } from 'express';
import { prisma } from '../lib/prisma.js';
import { seedInitialData } from '../lib/seedData.js';

let seeded = false;
let seedingPromise: Promise<void> | null = null;

export async function ensureSeeded(
  _req: Request,
  _res: Response,
  next: NextFunction
): Promise<void> {
  if (seeded) {
    next();
    return;
  }

  try {
    if (!seedingPromise) {
      seedingPromise = (async () => {
        const vikram = await prisma.user.findUnique({
          where: { email: 'vikram@shreepashuaahar.in' },
          include: { settings: true },
        });
        if (!vikram || !vikram.settings) {
          await seedInitialData({ resetAdmin: !vikram });
        }
        seeded = true;
      })().finally(() => {
        seedingPromise = null;
      });
    }
    await seedingPromise;
    next();
  } catch (err) {
    next(err);
  }
}
