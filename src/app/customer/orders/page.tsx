import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { PlusCircle } from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { OrdersTable } from "@/components/orders/orders-table";
import { Pagination } from "@/components/ui/pagination";
import { orderQuerySchema } from "@/lib/validation";
import { requireUser } from "@/modules/auth/guards";
import { orderService } from "@/modules/orders/order.service";

export const metadata: Metadata = { title: "My orders" };
export const dynamic = "force-dynamic";

export default async function CustomerOrdersPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const user = await requireUser();
  const raw = await searchParams;
  const query = orderQuerySchema.parse(
    Object.fromEntries(
      Object.entries(raw).filter(([, v]) => typeof v === "string")
    )
  );
  const { items, total } = await orderService.listOrders(user, query);

  return (
    <div>
      <PageHeader
        title="My Orders"
        description={`${total} order${total === 1 ? "" : "s"}`}
        action={
          <Link href="/customer/orders/new">
            <Button>
              <PlusCircle className="h-4 w-4" aria-hidden /> Create New Order
            </Button>
          </Link>
        }
      />
      <OrdersTable orders={items} basePath="/customer/orders" />
      <div className="mt-4">
        <Suspense>
          <Pagination page={query.page} pageSize={query.pageSize} total={total} />
        </Suspense>
      </div>
    </div>
  );
}