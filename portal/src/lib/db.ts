import { PrismaClient } from "@prisma/client"
import { PrismaPg } from "@prisma/adapter-pg"

function isAccelerateUrl(url?: string): boolean {
  return Boolean(
    url && (url.startsWith("prisma://") || url.startsWith("prisma+postgres://"))
  )
}

export function getPrismaClientOptions(): ConstructorParameters<typeof PrismaClient>[0] {
  const directUrl = process.env.DIRECT_URL?.trim()
  const databaseUrl = process.env.DATABASE_URL?.trim()

  // Prefer a direct PostgreSQL URL over Prisma Accelerate (prisma:// / prisma+postgres://),
  // as Accelerate endpoints may be retired/unavailable (P6003). Check DATABASE_URL first
  // so runtime queries use the pooled endpoint when DATABASE_URL (pooled) and DIRECT_URL (unpooled) differ.
  const pgConnectionString =
    (databaseUrl && !isAccelerateUrl(databaseUrl) ? databaseUrl : undefined) ||
    (directUrl && !isAccelerateUrl(directUrl) ? directUrl : undefined)

  if (pgConnectionString) {
    return {
      adapter: new PrismaPg({
        connectionString: pgConnectionString,
        max: 10,
        idleTimeoutMillis: 30_000,
        connectionTimeoutMillis: 10_000,
        keepAlive: true,
      }),
    }
  }

  const accelerateUrl =
    (isAccelerateUrl(databaseUrl) ? databaseUrl : undefined) ||
    (isAccelerateUrl(directUrl) ? directUrl : undefined)

  if (accelerateUrl) {
    return { accelerateUrl }
  }

  throw new Error("Prisma connection string is not configured.")
}

const prismaClientSingleton = () =>
  new PrismaClient(getPrismaClientOptions())

type PrismaClientSingleton = ReturnType<typeof prismaClientSingleton>

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClientSingleton | undefined
}

// Use a Proxy for lazy initialization to prevent build-time PrismaClientInitializationError
// during Next.js static analysis/page data collection.
const prisma = new Proxy({} as PrismaClientSingleton, {
  get(target, prop, receiver) {
    // Skip proxy for internal symbols or if we're just checking for existence
    if (typeof prop === 'symbol' || prop === 'toJSON' || prop === 'then') {
      return Reflect.get(target, prop, receiver);
    }
    
    // Initialize the real client if it hasn't been yet
    if (!globalForPrisma.prisma) {
      globalForPrisma.prisma = prismaClientSingleton();
    }
    
    const value = Reflect.get(globalForPrisma.prisma, prop);
    return typeof value === 'function' ? value.bind(globalForPrisma.prisma) : value;
  }
});

export default prisma
