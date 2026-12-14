import { PrismaClient } from "@prisma/client";
import { appwritePrisma } from "./appwrite-db";

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

const useAppwrite = Boolean(process.env.APPWRITE_PROJECT_ID && process.env.APPWRITE_API_KEY);

export const prisma: PrismaClient = useAppwrite
  ? (appwritePrisma as unknown as PrismaClient)
  : (globalForPrisma.prisma ??
    new PrismaClient({
      log: process.env.NODE_ENV === "development" ? ["error", "warn"] : ["error"],
    }));

if (!useAppwrite && process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}
