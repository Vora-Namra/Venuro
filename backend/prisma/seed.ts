import type { PrismaClient } from '@prisma/client';
import { hashPassword } from '../src/modules/auth/auth.crypto';
import { getConfig } from '../src/config/env';
import { createPrismaClient } from '../src/shared/prisma';
import { logger } from '../src/shared/logger';

export interface AdminSeedInput {
  name: string;
  email: string;
  password: string;
}

/**
 * Idempotently ensures the configured system administrator exists without overwriting existing user data.
 */
export async function seedAdminUser(prisma: PrismaClient, admin: AdminSeedInput): Promise<void> {
  const email = admin.email.trim().toLowerCase();
  const passwordHash = await hashPassword(admin.password);

  await prisma.user.upsert({
    where: { email },
    update: {},
    create: {
      name: admin.name.trim(),
      email,
      passwordHash,
      role: 'ADMIN',
    },
  });
}

async function main() {
  await import('dotenv/config');
  const config = getConfig();
  const prisma = createPrismaClient(config.DATABASE_URL);
  try {
    await seedAdminUser(prisma, {
      name: config.ADMIN_NAME,
      email: config.ADMIN_EMAIL,
      password: config.ADMIN_PASSWORD,
    });
    logger.info({ email: config.ADMIN_EMAIL }, 'Idempotent admin seed completed');
  } finally {
    await prisma.$disconnect();
  }
}

if (require.main === module) {
  main().catch((err) => {
    logger.error({ err }, 'Admin seed failed');
    process.exit(1);
  });
}
