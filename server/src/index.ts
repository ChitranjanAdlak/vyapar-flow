import { createApp } from './app.js';
import { env } from './config/env.js';
import { prisma } from './lib/prisma.js';

const app = createApp();

async function start() {
  try {
    await prisma.$connect();
    app.listen(env.port, '0.0.0.0', () => {
      console.log(`Pashu Aahar API running at http://localhost:${env.port}`);
    });
  } catch (err) {
    console.error('Failed to start API server:', err);
    process.exit(1);
  }
}

start();
