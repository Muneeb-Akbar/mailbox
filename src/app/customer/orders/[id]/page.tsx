import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { OrderDetailsView } from "@/components/orders/order-details";
import { NotFoundError } from "@/lib/errors";
import { requireUser } from "@/modules/auth/guards";
import { orderService } from "@/modules/orders/order.service";

export const metadata: Metadata = { title: "Order details" };
export const dynamic = "force-dynamic";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default async function CustomerOrderDetailsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await requireUser();
  const { id } = await params;
  if (!UUID_REGEX.test(id)) notFound();

  try {
    const order = await orderService.getOrderForUser(id, user);
    return (
      <OrderDetailsView order={order} backHref="/customer/orders" isAdmin={false} />
    );
  } catch (error) {
    if (error instanceof NotFoundError) notFound();
    throw error;
  }
}