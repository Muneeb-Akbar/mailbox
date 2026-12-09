import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { randomUUID } from "node:crypto";
import { prisma } from "@/lib/db";
import { ForbiddenError, NotFoundError } from "@/lib/errors";
import type { SessionUser } from "@/modules/auth/session";
import { orderService } from "@/modules/orders/order.service";
import { orderRepository } from "@/modules/orders/order.repository";

let customerA: SessionUser;
let customerB: SessionUser;
let admin: SessionUser;

beforeAll(async () => {
  const make = async (name: string, role: "ADMIN" | "CUSTOMER") => {
    const user = await prisma.user.create({
      data: {
        email: `${name}-${randomUUID().slice(0, 8)}@test.local`,
        passwordHash: "not-a-real-hash",
        name,
        role,
      },
    });
    return { id: user.id, email: user.email, name: user.name, role: user.role };
  };
  customerA = await make("Customer A", "CUSTOMER");
  customerB = await make("Customer B", "CUSTOMER");
  admin = await make("Admin", "ADMIN");
});

afterAll(async () => {
  await prisma.$executeRawUnsafe('TRUNCATE "User" CASCADE');
  await prisma.$disconnect();
});

const input = (domain: string, overrides = {}) => ({
  domain,
  provider: "GOOGLE" as const,
  mailboxCount: 3,
  idempotencyKey: randomUUID(),
  ...overrides,
});

describe("order creation (PostgreSQL integration)", () => {
  it("creates an order with mailboxes and a creation audit entry atomically", async () => {
    const { order, created } = await orderService.createOrder(
      customerA.id,
      input("integration-create.com")
    );
    expect(created).toBe(true);
    expect(order.status).toBe("PENDING");

    const details = await orderService.getOrderForUser(order.id, customerA);
    expect(details.mailboxes).toHaveLength(3);
    expect(details.mailboxes.map((m) => m.email)).toEqual([
      "mailbox1@integration-create.com",
      "mailbox2@integration-create.com",
      "mailbox3@integration-create.com",
    ]);
    expect(details.auditLogs).toHaveLength(1);
    expect(details.auditLogs[0]).toMatchObject({
      previousStatus: null,
      newStatus: "PENDING",
      actorId: customerA.id,
    });
  });

  it("is idempotent: replaying the same key returns the original order", async () => {
    const payload = input("integration-idempotent.com");
    const first = await orderService.createOrder(customerA.id, payload);
    const second = await orderService.createOrder(customerA.id, payload);

    expect(first.created).toBe(true);
    expect(second.created).toBe(false);
    expect(second.order.id).toBe(first.order.id);

    const count = await prisma.order.count({
      where: { customerId: customerA.id, idempotencyKey: payload.idempotencyKey },
    });
    expect(count).toBe(1);
    const mailboxCount = await prisma.mailbox.count({
      where: { orderId: first.order.id },
    });
    expect(mailboxCount).toBe(3);
  });

  it("is idempotent under concurrent duplicate requests", async () => {
    const payload = input("integration-concurrent.com");
    const results = await Promise.all(
      Array.from({ length: 5 }, () =>
        orderService.createOrder(customerA.id, payload)
      )
    );
    const ids = new Set(results.map((r) => r.order.id));
    expect(ids.size).toBe(1);
    expect(results.filter((r) => r.created)).toHaveLength(1);

    const count = await prisma.order.count({
      where: { customerId: customerA.id, idempotencyKey: payload.idempotencyKey },
    });
    expect(count).toBe(1);
  });

  it("allows the same idempotency key for different customers", async () => {
    const key = randomUUID();
    const a = await orderService.createOrder(
      customerA.id,
      input("integration-scope-a.com", { idempotencyKey: key })
    );
    const b = await orderService.createOrder(
      customerB.id,
      input("integration-scope-b.com", { idempotencyKey: key })
    );
    expect(a.order.id).not.toBe(b.order.id);
  });

  it("prevents customers from reading other customers' orders", async () => {
    const { order } = await orderService.createOrder(
      customerA.id,
      input("integration-private.com")
    );
    await expect(
      orderService.getOrderForUser(order.id, customerB)
    ).rejects.toThrow(NotFoundError);
    const asAdmin = await orderService.getOrderForUser(order.id, admin);
    expect(asAdmin.id).toBe(order.id);
  });
});

describe("retry and worker claiming (PostgreSQL integration)", () => {
  it("rejects customer retry and allows admin retry with mailbox reset", async () => {
    const { order } = await orderService.createOrder(
      customerA.id,
      input("integration-retry.com")
    );
    await orderService.transitionOrder(order.id, "PROVISIONING", null);
    await orderService.markMailbox(
      (await prisma.mailbox.findFirstOrThrow({ where: { orderId: order.id } })).id,
      "FAILED",
      "simulated failure"
    );
    await orderService.transitionOrder(order.id, "FAILED", null);

    await expect(orderService.retryOrder(order.id, customerA)).rejects.toThrow(
      ForbiddenError
    );

    await orderService.retryOrder(order.id, admin);
    const details = await orderService.getOrderForUser(order.id, admin);
    expect(details.status).toBe("PENDING");
    expect(details.mailboxes.every((m) => m.status === "PENDING")).toBe(true);
    expect(details.mailboxes.every((m) => m.errorMessage === null)).toBe(true);
    const last = details.auditLogs[details.auditLogs.length - 1];
    expect(last).toMatchObject({
      previousStatus: "FAILED",
      newStatus: "PENDING",
      actorId: admin.id,
    });
  });

  it("claims each pending order exactly once across concurrent workers", async () => {
    const created = await Promise.all([
      orderService.createOrder(customerA.id, input("integration-claim-1.com")),
      orderService.createOrder(customerA.id, input("integration-claim-2.com")),
    ]);
    // Earlier tests left other PENDING orders; drain them all in concurrent
    // batches of 4 simulated workers and verify no order is claimed twice.
    const drainStart = new Date();
    const claimedIds: string[] = [];
    for (;;) {
      const batch = await Promise.all(
        Array.from({ length: 4 }, () => orderRepository.claimNextPending(null))
      );
      const ids = batch.filter(Boolean).map((c) => c!.id);
      if (ids.length === 0) break;
      claimedIds.push(...ids);
    }
    expect(new Set(claimedIds).size).toBe(claimedIds.length);
    for (const { order } of created) {
      expect(claimedIds).toContain(order.id);
    }
    expect(await orderRepository.claimNextPending(null)).toBeNull();

    for (const id of claimedIds) {
      const order = await prisma.order.findUniqueOrThrow({ where: { id } });
      expect(order.status).toBe("PROVISIONING");
    }
    const claimAudits = await prisma.auditLog.count({
      where: {
        orderId: { in: claimedIds },
        previousStatus: "PENDING",
        newStatus: "PROVISIONING",
        createdAt: { gte: drainStart },
      },
    });
    expect(claimAudits).toBe(claimedIds.length);
  });
});