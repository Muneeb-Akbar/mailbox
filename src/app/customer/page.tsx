import type { Metadata } from "next";
import Link from "next/link";
import { Package, Clock, CheckCircle2, XCircle, PlusCircle } from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { StatCard } from "@/components/ui/stat-card";
import { Button } from "@/components/ui/button";
import { OrdersTable } from "@/components/orders/orders-table";
import { requireUser } from "@/modules/auth/guards";
import { orderService } from "@/modules/orders/order.service";
import { orderRepository } from "@/modules/orders/order.repository";

export const metadata: Metadata = { title: "Overview" };
export const dynamic = "force-dynamic";

export default async function CustomerOverviewPage() {
  const user = await requireUser();
  const [stats, recent] = await Promise.all([
    orderService.getStats(user.id),
    orderRepository.list({ customerId: user.id, page: 1, pageSize: 5 }),
  ]);

  const createButton = (
    <Link href="/customer/orders/new">
      <Button>
        <PlusCircle className="h-4 w-4" aria-hidden /> Create New Order
      </Button>
    </Link>
  );

  return (
    <div>
      <PageHeader
        title={`Welcome back, ${user.name.split(" ")[0]}`}
        description="Your mailbox provisioning at a glance"
        action={createButton}
      />
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="Total Orders" value={stats.total} icon={Package} />
        <StatCard
          label="Pending"
          value={stats.byStatus.PENDING + stats.byStatus.PROVISIONING}
          icon={Clock}
          accent="text-amber-500"
        />
        <StatCard
          label="Active"
          value={stats.byStatus.ACTIVE}
          icon={CheckCircle2}
          accent="text-emerald-500"
        />
        <StatCard
          label="Failed"
          value={stats.byStatus.FAILED}
          icon={XCircle}
          accent="text-red-500"
        />
      </div>
      <div className="mt-8">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-sm font-semibold text-slate-900">Recent orders</h2>
          <Link
            href="/customer/orders"
            className="text-sm font-medium text-indigo-600 hover:underline"
          >
            View all →
          </Link>
        </div>
        <OrdersTable
          orders={recent.items}
          basePath="/customer/orders"
          emptyAction={createButton}
        />
      </div>
    </div>
  );
}