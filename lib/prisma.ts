// Prisma Client Singleton for StubbleWatch
// Uses @prisma/adapter-neon over TLS WebSocket (port 443) when connected to Neon PostgreSQL
// so serverless/campus networks with throttled port 5432 work reliably, and prevents hot-reload
// connection pool exhaustion during Next.js development.

import { neonConfig } from "@neondatabase/serverless";
import { PrismaNeon } from "@prisma/adapter-neon";
import { PrismaClient } from "@prisma/client";
import ws from "ws";

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

function createPrismaClient(): PrismaClient {
  const connectionString = process.env.DATABASE_URL;
  const logLevel: ("query" | "error" | "warn")[] =
    process.env.NODE_ENV === "development" ? ["query", "error", "warn"] : ["error"];

  if (connectionString && connectionString.includes(".neon.tech")) {
    neonConfig.webSocketConstructor = ws;
    const adapter = new PrismaNeon({ connectionString });
    return new PrismaClient({ adapter, log: logLevel });
  }

  return new PrismaClient({ log: logLevel });
}

export const prisma = globalForPrisma.prisma ?? createPrismaClient();

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}

export default prisma;
