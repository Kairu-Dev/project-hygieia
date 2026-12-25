import { beforeEach, describe, expect, it, vi } from "vitest";

const poolConstructor = vi.fn();
const adapterConstructor = vi.fn();
const prismaConstructor = vi.fn();

vi.mock("pg", () => ({
  Pool: function MockPool(config: unknown) {
    poolConstructor(config);
    return { config };
  },
}));

vi.mock("@prisma/adapter-pg", () => ({
  PrismaPg: function MockPrismaPg(pool: unknown) {
    adapterConstructor(pool);
    return { pool };
  },
}));

vi.mock("@prisma/client", () => ({
  PrismaClient: function MockPrismaClient(opts: unknown) {
    prismaConstructor(opts);
    return { opts };
  },
}));

describe("Prisma adapter singleton", () => {
  beforeEach(() => {
    vi.resetModules();
    poolConstructor.mockClear();
    adapterConstructor.mockClear();
    prismaConstructor.mockClear();
    delete (globalThis as { prismaGlobal?: unknown }).prismaGlobal;
  });

  it("shares one adapter-backed PrismaClient instance across lib/db and lib/prisma", async () => {
    const { default: db } = await import("@/lib/db");
    const { prisma } = await import("@/lib/prisma");

    expect(db).toBe(prisma);
    expect(poolConstructor).toHaveBeenCalledTimes(1);
    expect(poolConstructor).toHaveBeenCalledWith(
      expect.objectContaining({ connectionTimeoutMillis: 5000 })
    );
    expect(adapterConstructor).toHaveBeenCalledTimes(1);
    expect(prismaConstructor).toHaveBeenCalledTimes(1);
  });
});
