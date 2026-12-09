import type { OrderStatus, Role } from "@prisma/client";
import { ConflictError, ForbiddenError } from "@/lib/errors";

export const ORDER_TRANSITIONS: Record<OrderStatus, readonly OrderStatus[]> = {
  PENDING: ["PROVISIONING"],
  PROVISIONING: ["ACTIVE", "FAILED"],
  ACTIVE: [],
  FAILED: ["PENDING"],
};

export interface TransitionActor {
  role: Role;
}

export function canTransition(from: OrderStatus, to: OrderStatus): boolean {
  return ORDER_TRANSITIONS[from].includes(to);
}

/**
 * Validates a transition. `actor` is null for the system worker.
 * FAILED → PENDING (retry) is restricted to ADMIN actors.
 */
export function assertTransition(
  from: OrderStatus,
  to: OrderStatus,
  actor: TransitionActor | null
): void {
  if (!canTransition(from, to)) {
    throw new ConflictError(`Invalid status transition: ${from} → ${to}`);
  }
  if (from === "FAILED" && to === "PENDING" && actor?.role !== "ADMIN") {
    throw new ForbiddenError("Only administrators can retry failed orders");
  }
}