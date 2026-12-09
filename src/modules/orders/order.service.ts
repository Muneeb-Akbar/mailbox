import { Prisma, type OrderStatus } from "@prisma/client";
import { prisma } from "@/lib/db";
import { NotFoundError } from "@/lib/errors";
import type { CreateOrderInput, OrderQuery } from "@/lib/validation";
import type { SessionUser } from "@/modules/auth/session";
import {
  orderRepository,
  type OrderDetails,
  type OrderListItem,
} from "@/modules/orders/order.repository";
import { assertTransition } from "@/modules/orders/state-machine";

export interface CreateOrderResult {
  order: OrderListItem;
  created: boolean;
}

export class OrderService {
  /**
   * Idempotent creation: the (customerId, idempotencyKey) unique constraint
   * guarantees a repeated request returns the original order instead of
   * creating a duplicate, even under concurrent requests.
   */
  async createOrder(
    customerId: string,
    input: CreateOrderInput
  ): Promise<CreateOrderResult> {
    const existing = await orderRepository.findByIdempotencyKey(
      customerId,
      input.idempotencyKey
    );
    if (existing) return { order: existing, created: false };

    const mailboxes = Array.from({ length: input.mailboxCount }, (_, i) => ({
      email: `mailbox${i + 1}@${input.domain}`,
      provider: input.provider,
    }));

    try {
      const order = await prisma.order.create({
        data: {
          customerId,
          domain: input.domain,
          provider: input.provider,
          mailboxCount: input.mailboxCount,
          idempotencyKey: input.idempotencyKey,
          mailboxes: { create: mailboxes },
          auditLogs: {
            create: {
              previousStatus: null,
              newStatus: "PENDING",
              actorId: customerId,
            },
          },
        },
        include: { customer: { select: { id: true, name: true, email: true } } },
      });
      return { order, created: true };
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === "P2002"
      ) {
        const winner = await orderRepository.findByIdempotencyKey(
          customerId,
          input.idempotencyKey
        );
        if (winner) return { order: winner, created: false };
      }
      throw error;
    }
  }

  /** Customers may only read their own orders; other customers get 404. */
  async getOrderForUser(
    orderId: string,
    user: SessionUser
  ): Promise<OrderDetails> {
    const order = await orderRepository.findDetails(orderId);
    if (!order) throw new NotFoundError("Order not found");
    if (user.role !== "ADMIN" && order.customerId !== user.id) {
      throw new NotFoundError("Order not found");
    }
    return order;
  }

  listOrders(user: SessionUser, query: OrderQuery) {
    return orderRepository.list({
      ...query,
      customerId: user.role === "ADMIN" ? undefined : user.id,
    });
  }

  async getStats(customerId?: string) {
    const groups = await orderRepository.countByStatus(customerId);
    const byStatus: Record<OrderStatus, number> = {
      PENDING: 0,
      PROVISIONING: 0,
      ACTIVE: 0,
      FAILED: 0,
    };
    for (const group of groups) byStatus[group.status] = group._count._all;
    const total = Object.values(byStatus).reduce((a, b) => a + b, 0);
    return { total, byStatus };
  }

  /**
   * Applies a validated status transition and writes the audit log
   * in a single transaction. `actor` null means the system worker.
   */
  async transitionOrder(
    orderId: string,
    to: OrderStatus,
    actor: SessionUser | null
  ): Promise<void> {
    await prisma.$transaction(async (tx) => {
      const order = await tx.order.findUnique({
        where: { id: orderId },
        select: { status: true },
      });
      if (!order) throw new NotFoundError("Order not found");
      assertTransition(order.status, to, actor);
      await tx.order.update({ where: { id: orderId }, data: { status: to } });
      await tx.auditLog.create({
        data: {
          orderId,
          previousStatus: order.status,
          newStatus: to,
          actorId: actor?.id ?? null,
        },
      });
    });
  }

  /** Admin-only retry: FAILED → PENDING, mailboxes reset for re-provisioning. */
  async retryOrder(orderId: string, admin: SessionUser): Promise<void> {
    await prisma.$transaction(async (tx) => {
      const order = await tx.order.findUnique({
        where: { id: orderId },
        select: { status: true },
      });
      if (!order) throw new NotFoundError("Order not found");
      assertTransition(order.status, "PENDING", admin);
      await tx.order.update({
        where: { id: orderId },
        data: { status: "PENDING" },
      });
      await tx.mailbox.updateMany({
        where: { orderId },
        data: { status: "PENDING", errorMessage: null },
      });
      await tx.auditLog.create({
        data: {
          orderId,
          previousStatus: order.status,
          newStatus: "PENDING",
          actorId: admin.id,
        },
      });
    });
  }

  async markMailbox(
    mailboxId: string,
    status: "ACTIVE" | "FAILED",
    errorMessage?: string
  ): Promise<void> {
    await prisma.mailbox.update({
      where: { id: mailboxId },
      data: { status, errorMessage: errorMessage ?? null },
    });
  }

  async getAdminOverview() {
    const [stats, mailboxCount, customerCount] = await Promise.all([
      this.getStats(),
      prisma.mailbox.count(),
      prisma.user.count({ where: { role: "CUSTOMER" } }),
    ]);
    return { ...stats, mailboxCount, customerCount };
  }
}

export const orderService = new OrderService();