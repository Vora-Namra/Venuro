import { PrismaClient } from '@prisma/client';

const SAFE_SCHEMA_REGEX = /^[a-zA-Z_][a-zA-Z0-9_]*$/;

export function extractSchemaName(databaseUrl?: string): string {
  if (!databaseUrl) return 'public';
  try {
    const parsed = new URL(databaseUrl);
    const schema = parsed.searchParams.get('schema')?.trim();
    if (!schema) return 'public';
    if (!SAFE_SCHEMA_REGEX.test(schema)) {
      throw new Error(`Invalid PostgreSQL schema name: "${schema}"`);
    }
    return schema;
  } catch (err) {
    if (err instanceof Error && err.message.startsWith('Invalid PostgreSQL schema')) {
      throw err;
    }
    return 'public';
  }
}

export function createPrismaClient(databaseUrl?: string): PrismaClient {
  return new PrismaClient(
    databaseUrl
      ? {
          datasources: {
            db: { url: databaseUrl },
          },
        }
      : undefined,
  );
}
