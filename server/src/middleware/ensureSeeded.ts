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
        const userCount = await prisma.user.count();
        if (userCount === 0) {
          await seedInitialData({ resetAdmin: true });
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
