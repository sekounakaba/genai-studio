import { PrismaClient } from "@prisma/client";

// ─── Prisma Client Singleton ────────────────────────────────────────────
// Prevents multiple Prisma Client instances in development (hot reload).
// © 2024 Sekouna KABA - DataSphere Innovation

declare global {
  namespace NodeJS {
    interface Global {
      _prisma?: PrismaClient;
    }
  }
}

function createPrismaClient(): PrismaClient {
  return new PrismaClient({
    log:
      process.env.NODE_ENV === "development"
        ? [
            { emit: "event", level: "query" },
            { emit: "stdout", level: "warn" },
            { emit: "stdout", level: "error" },
          ]
        : [
            { emit: "stdout", level: "warn" },
            { emit: "stdout", level: "error" },
          ],
    errorFormat: process.env.NODE_ENV === "development" ? "colorful" : "minimal",
  });

  // Development: log queries
  if (process.env.NODE_ENV === "development") {
    prisma.$on("query", (e) => {
      if (e.duration > 100) {
        console.warn(`[Prisma] Slow query (${e.duration}ms): ${e.query}`);
      }
    });
  }
}

const prisma = global._prisma || createPrismaClient();

if (process.env.NODE_ENV !== "production") {
  global._prisma = prisma;
}

export { prisma };
