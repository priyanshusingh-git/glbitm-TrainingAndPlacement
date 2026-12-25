jest.mock('@prisma/adapter-pg', () => ({
  PrismaPg: jest.fn().mockImplementation((opts) => ({ __mockPgAdapter: true, opts })),
}));

jest.mock('@prisma/client', () => ({
  PrismaClient: jest.fn(),
}));

import { getPrismaClientOptions } from '../db';

describe('getPrismaClientOptions', () => {
  const originalEnv = process.env;

  beforeEach(() => {
    process.env = { ...originalEnv };
    delete process.env.DIRECT_URL;
    delete process.env.DATABASE_URL;
  });

  afterAll(() => {
    process.env = originalEnv;
  });

  it('prefers direct PostgreSQL URL over Prisma Accelerate URLs', () => {
    process.env.DIRECT_URL = 'postgresql://user:pass@db.example.com:5432/neondb';
    process.env.DATABASE_URL = 'prisma://accelerate.prisma-data.net/?api_key=test';

    const opts = getPrismaClientOptions() as any;
    expect(opts.adapter).toEqual({
      __mockPgAdapter: true,
      opts: expect.objectContaining({
        connectionString: 'postgresql://user:pass@db.example.com:5432/neondb',
        keepAlive: true,
      }),
    });
  });

  it('prefers pooled DATABASE_URL over unpooled DIRECT_URL when both are PostgreSQL URLs', () => {
    process.env.DATABASE_URL = 'postgresql://user:pass@db-pooler.example.com:5432/neondb';
    process.env.DIRECT_URL = 'postgresql://user:pass@db.example.com:5432/neondb';

    const opts = getPrismaClientOptions() as any;
    expect(opts.adapter).toEqual({
      __mockPgAdapter: true,
      opts: expect.objectContaining({
        connectionString: 'postgresql://user:pass@db-pooler.example.com:5432/neondb',
        keepAlive: true,
      }),
    });
  });

  it('treats prisma+postgres:// as an Accelerate URL instead of passing it to PrismaPg', () => {
    process.env.DATABASE_URL = 'prisma+postgres://accelerate.prisma-data.net/?api_key=test';

    const opts = getPrismaClientOptions() as any;
    expect(opts).toEqual({
      accelerateUrl: 'prisma+postgres://accelerate.prisma-data.net/?api_key=test',
    });
  });

  it('throws when no connection string is configured', () => {
    expect(() => getPrismaClientOptions()).toThrow('Prisma connection string is not configured.');
  });
});
