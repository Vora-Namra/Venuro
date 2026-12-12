import { Prisma, type EventCategory, type PrismaClient } from '@prisma/client';
import { hashPassword } from '../src/modules/auth/auth.crypto';
import { getConfig } from '../src/config/env';
import { createPrismaClient } from '../src/shared/prisma';
import { logger } from '../src/shared/logger';

export interface AdminSeedInput {
  name: string;
  email: string;
  password: string;
}

export interface SampleEventSeed {
  eventCode: string;
  name: string;
  description: string;
  venue: string;
  category: EventCategory;
  eventDate: Date;
  ticketPrice: string;
  totalSeats: number;
}

export const SAMPLE_EVENTS: SampleEventSeed[] = [
  {
    eventCode: 'VEN-CONC-2027',
    name: 'Midnight Brass & Strings Symphony',
    description:
      'An intimate candlelit evening featuring a 32-piece chamber orchestra performing contemporary brass and string arrangements.',
    venue: 'Royal Conservatory Hall',
    category: 'CONCERT',
    eventDate: new Date('2027-02-14T19:30:00.000Z'),
    ticketPrice: '85.00',
    totalSeats: 240,
  },
  {
    eventCode: 'VEN-CHAR-2027',
    name: 'Harbor Light Charity Benefit Concert',
    description:
      'Annual benefit showcase uniting acoustic ensembles and guest soloists to fund community youth music programs and instruments.',
    venue: 'Waterfront Pavilion',
    category: 'FESTIVAL',
    eventDate: new Date('2027-03-06T18:00:00.000Z'),
    ticketPrice: '120.00',
    totalSeats: 180,
  },
  {
    eventCode: 'VEN-CONF-2027',
    name: 'Craft & Systems Engineering Forum',
    description:
      'A single-track gathering of principal engineers and architects exploring evolutionary design, database reliability, and TDD.',
    venue: 'Mercantile Civic Center',
    category: 'CONFERENCE',
    eventDate: new Date('2027-04-22T09:00:00.000Z'),
    ticketPrice: '195.00',
    totalSeats: 300,
  },
  {
    eventCode: 'VEN-THTR-2027',
    name: 'The Glass Conservatory — Opening Night',
    description:
      'A newly commissioned stage drama set in a botanical archive, followed by an onstage conversation with the cast.',
    venue: 'Alder Street Playhouse',
    category: 'THEATRE',
    eventDate: new Date('2027-05-15T20:00:00.000Z'),
    ticketPrice: '65.00',
    totalSeats: 120,
  },
];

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

/**
 * Idempotently seeds realistic upcoming events so new environments render a complete catalog.
 */
export async function seedSampleEvents(prisma: PrismaClient): Promise<void> {
  for (const event of SAMPLE_EVENTS) {
    await prisma.event.upsert({
      where: { eventCode: event.eventCode },
      update: {},
      create: {
        eventCode: event.eventCode,
        name: event.name,
        description: event.description,
        venue: event.venue,
        category: event.category,
        eventDate: event.eventDate,
        ticketPrice: new Prisma.Decimal(event.ticketPrice),
        totalSeats: event.totalSeats,
        availableSeats: event.totalSeats,
        status: 'ACTIVE',
      },
    });
  }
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
    await seedSampleEvents(prisma);
    logger.info({ email: config.ADMIN_EMAIL }, 'Idempotent admin and sample events seed completed');
  } finally {
    await prisma.$disconnect();
  }
}

if (require.main === module) {
  main().catch((err) => {
    logger.error({ err }, 'Seed failed');
    process.exit(1);
  });
}
