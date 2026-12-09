import { Badge, type BadgeTone } from "@/components/ui/badge";
import type { OrderStatus, MailboxStatus } from "@prisma/client";

const ORDER_TONES: Record<OrderStatus, BadgeTone> = {
  PENDING: "yellow",
  PROVISIONING: "blue",
  ACTIVE: "green",
  FAILED: "red",
};

const MAILBOX_TONES: Record<MailboxStatus, BadgeTone> = {
  PENDING: "yellow",
  ACTIVE: "green",
  FAILED: "red",
};

const LABELS: Record<OrderStatus | MailboxStatus, string> = {
  PENDING: "Pending",
  PROVISIONING: "Provisioning",
  ACTIVE: "Active",
  FAILED: "Failed",
};

export function OrderStatusBadge({ status }: { status: OrderStatus }) {
  return <Badge tone={ORDER_TONES[status]}>{LABELS[status]}</Badge>;
}

export function MailboxStatusBadge({ status }: { status: MailboxStatus }) {
  return <Badge tone={MAILBOX_TONES[status]}>{LABELS[status]}</Badge>;
}