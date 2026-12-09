import { prisma } from "@/lib/db";

export class CustomerService {
  async list(page: number, pageSize: number) {
    const where = { role: "CUSTOMER" as const };
    const [items, total] = await Promise.all([
      prisma.user.findMany({
        where,
        select: {
          id: true,
          name: true,
          email: true,
          createdAt: true,
          _count: { select: { orders: true } },
        },
        orderBy: { createdAt: "desc" },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      prisma.user.count({ where }),
    ]);
    return { items, total };
  }
}

export const customerService = new CustomerService();