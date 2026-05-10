import { AsyncLocalStorage } from "node:async_hooks";
import { beforeAll, beforeEach, vi } from "vitest";

// Must run BEFORE any module imports next/headers. Vitest hoists vi.mock, so this is safe here.
const als = new AsyncLocalStorage<Map<string, string>>();
(globalThis as any).__testCookies = als;

vi.mock("next/headers", () => {
  return {
    cookies: async () => {
      const store = als.getStore() ?? new Map<string, string>();
      return {
        get: (name: string) => {
          const v = store.get(name);
          return v === undefined ? undefined : { name, value: v };
        },
        set: (name: string, value: string) => {
          store.set(name, value);
        },
      };
    },
  };
});

beforeAll(() => {
  if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
    process.env.JWT_SECRET = "test-secret-at-least-32-bytes-long-test-test";
  }
  if (!process.env.DATABASE_URL && process.env.DATABASE_URL_TEST) {
    process.env.DATABASE_URL = process.env.DATABASE_URL_TEST;
  }
});

beforeEach(async () => {
  const { prisma } = await import("@/lib/db");
  await prisma.$executeRawUnsafe(
    'TRUNCATE TABLE "Task", "ProjectMember", "Project", "User" RESTART IDENTITY CASCADE',
  );
});
