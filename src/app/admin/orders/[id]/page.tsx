import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { OrderDetailsView } from "@/components/orders/order-details";
import { NotFoundError, ValidationError } from "@/lib/errors";
import { requireAdmin } from "@/modules/auth/guards";
import { orderService } from "@/modules/orders/order.service";

export const metadata: Metadata = { title: "Order details" };
export const dynamic = "force-dynamic";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default async function AdminOrderDetailsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const admin = await requireAdmin();
  const { id } = await params;
  if (!UUID_REGEX.test(id)) notFound();

  try {
    const order = await orderService.getOrderForUser(id, admin);
    return <OrderDetailsView order={order} backHref="/admin/orders" isAdmin />;
  } catch (error) {
    if (error instanceof NotFoundError || error instanceof ValidationError) {
      notFound();
    }
    throw error;
  }
}