import dotenv from 'dotenv';

dotenv.config();

export const env = {
  port: Number(process.env.PORT ?? 5000),
  jwtSecret:
    process.env.JWT_SECRET ?? 'pashu-aahar-erp-super-secret-change-in-production-2026',
  databaseUrl: process.env.DATABASE_URL ?? 'file:./dev.db',
};
