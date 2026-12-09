import { Prisma, type OrderStatus, type Provider } from "@prisma/client";
import { prisma } from "@/lib/db";

export const orderDetailsInclude = {
  customer: { select: { id: true, name: true, email: true } },
  mailboxes: { orderBy: { email: "asc" } },
  auditLogs: {
    orderBy: { createdAt: "asc" },
    include: { actor: { select: { id: true, name: true, email: true } } },
  },
} satisfies Prisma.OrderInclude;

export type OrderDetails = Prisma.OrderGetPayload<{
  include: typeof orderDetailsInclude;
}>;

export const orderListInclude = {
  customer: { select: { id: true, name: true, email: true } },
} satisfies Prisma.OrderInclude;

export type OrderListItem = Prisma.OrderGetPayload<{
  include: typeof orderListInclude;
}>;

export interface OrderFilters {
  customerId?: string;
  search?: string;
  status?: OrderStatus;
  provider?: Provider;
  page: number;
  pageSize: number;
}

export class OrderRepository {
  findByIdempotencyKey(customerId: string, idempotencyKey: string) {
    return prisma.order.findUnique({
      where: { customerId_idempotencyKey: { customerId, idempotencyKey } },
      include: orderListInclude,
    });
  }

  findDetails(orderId: string) {
    return prisma.order.findUnique({
      where: { id: orderId },
      include: orderDetailsInclude,
    });
  }

  async list(filters: OrderFilters) {
    const where: Prisma.OrderWhereInput = {
      ...(filters.customerId ? { customerId: filters.customerId } : {}),
      ...(filters.status ? { status: filters.status } : {}),
      ...(filters.provider ? { provider: filters.provider } : {}),
      ...(filters.search
        ? {
            OR: [
              { domain: { contains: filters.search, mode: "insensitive" } },
              {
                customer: {
                  email: { contains: filters.search, mode: "insensitive" },
                },
              },
              {
                customer: {
                  name: { contains: filters.search, mode: "insensitive" },
                },
              },
            ],
          }
        : {}),
    };
    const [items, total] = await Promise.all([
      prisma.order.findMany({
        where,
        include: orderListInclude,
        orderBy: { createdAt: "desc" },
        skip: (filters.page - 1) * filters.pageSize,
        take: filters.pageSize,
      }),
      prisma.order.count({ where }),
    ]);
    return { items, total };
  }

  countByStatus(customerId?: string) {
    return prisma.order.groupBy({
      by: ["status"],
      where: customerId ? { customerId } : undefined,
      _count: { _all: true },
    });
  }

  /**
   * Atomically claims the oldest PENDING order using row-level locking.
   * Concurrent workers skip locked rows, so an order is never claimed twice.
   * Returns the claimed order (now PROVISIONING) or null when none pending.
   */
  async claimNextPending(actorId: null): Promise<{ id: string } | null> {
    return prisma.$transaction(async (tx) => {
      const rows = await tx.$queryRaw<{ id: string }[]>`
        SELECT id FROM "Order"
        WHERE status = 'PENDING'
        ORDER BY "createdAt" ASC
        FOR UPDATE SKIP LOCKED
        LIMIT 1
      `;
      if (rows.length === 0) return null;
      const { id } = rows[0];
      await tx.order.update({
        where: { id },
        data: { status: "PROVISIONING" },
      });
      await tx.auditLog.create({
        data: {
          orderId: id,
          previousStatus: "PENDING",
          newStatus: "PROVISIONING",
          actorId: actorId,
        },
      });
      return { id };
    });
  }
}

export const orderRepository = new OrderRepository();