import type { Metadata } from "next";
import { Suspense } from "react";
import { PageHeader } from "@/components/layout/page-header";
import { OrdersTable } from "@/components/orders/orders-table";
import { OrderFilters } from "@/components/orders/order-filters";
import { Pagination } from "@/components/ui/pagination";
import { orderQuerySchema } from "@/lib/validation";
import { requireAdmin } from "@/modules/auth/guards";
import { orderService } from "@/modules/orders/order.service";

export const metadata: Metadata = { title: "All orders" };
export const dynamic = "force-dynamic";

export default async function AdminOrdersPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const admin = await requireAdmin();
  const raw = await searchParams;
  const query = orderQuerySchema.parse(
    Object.fromEntries(
      Object.entries(raw).filter(([, v]) => typeof v === "string")
    )
  );
  const { items, total } = await orderService.listOrders(admin, query);

  return (
    <div>
      <PageHeader title="All Orders" description={`${total} order${total === 1 ? "" : "s"}`} />
      <Suspense>
        <OrderFilters />
      </Suspense>
      <OrdersTable orders={items} basePath="/admin/orders" showCustomer showRetry />
      <div className="mt-4">
        <Suspense>
          <Pagination page={query.page} pageSize={query.pageSize} total={total} />
        </Suspense>
      </div>
    </div>
  );
}