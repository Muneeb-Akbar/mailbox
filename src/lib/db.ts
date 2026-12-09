import { PrismaClient } from "@prisma/client";
import { PrismaPostgresAdapter } from "@prisma/adapter-ppg";

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

function createPrismaClient() {
  const url = process.env.DATABASE_URL ?? "";
  const log =
    process.env.NODE_ENV === "development"
      ? (["warn", "error"] as const)
      : (["error"] as const);
  if (url.includes("db.prisma.io")) {
    // Prisma Postgres: raw TCP is unreliable from serverless/build environments;
    // the ppg driver tunnels over HTTP/WebSocket instead.
    return new PrismaClient({
      adapter: new PrismaPostgresAdapter({ connectionString: url }),
      log: [...log],
    });
  }
  return new PrismaClient({
    datasourceUrl: process.env.DATABASE_URL_POOLED ?? process.env.DATABASE_URL,
    log: [...log],
  });
}

export const prisma = globalForPrisma.prisma ?? createPrismaClient();

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;