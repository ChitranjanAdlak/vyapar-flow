import { prisma } from '../src/lib/prisma.js';
import { seedInitialData } from '../src/lib/seedData.js';

seedInitialData({ resetAdmin: true })
  .then(async () => {
    console.log('Database seeded successfully (Admin: vikram@shreepashuaahar.in / Admin@123)');
    await prisma.$disconnect();
  })
  .catch(async (err) => {
    console.error('Seed failed:', err);
    await prisma.$disconnect();
    process.exit(1);
  });
