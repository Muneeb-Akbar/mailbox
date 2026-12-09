import { prisma } from "@/lib/db";

export class AuditService {
  async list(page: number, pageSize: number, orderId?: string) {
    const where = orderId ? { orderId } : undefined;
    const [items, total] = await Promise.all([
      prisma.auditLog.findMany({
        where,
        include: {
          actor: { select: { id: true, name: true, email: true } },
          order: { select: { id: true, domain: true } },
        },
        orderBy: { createdAt: "desc" },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      prisma.auditLog.count({ where }),
    ]);
    return { items, total };
  }
}

export const auditService = new AuditService();