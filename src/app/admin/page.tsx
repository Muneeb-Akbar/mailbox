import type { Metadata } from "next";
import Link from "next/link";
import {
  Package,
  Clock,
  Loader,
  CheckCircle2,
  XCircle,
  Mail,
} from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { StatCard } from "@/components/ui/stat-card";
import { OrdersTable } from "@/components/orders/orders-table";
import { orderService } from "@/modules/orders/order.service";
import { orderRepository } from "@/modules/orders/order.repository";

export const metadata: Metadata = { title: "Admin overview" };
export const dynamic = "force-dynamic";

export default async function AdminOverviewPage() {
  const [stats, recent] = await Promise.all([
    orderService.getAdminOverview(),
    orderRepository.list({ page: 1, pageSize: 5 }),
  ]);

  return (
    <div>
      <PageHeader
        title="Overview"
        description="Provisioning activity across all customers"
        action={
          <Link
            href="/admin/orders"
            className="text-sm font-medium text-indigo-600 hover:underline"
          >
            View all orders →
          </Link>
        }
      />
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
        <StatCard label="Total Orders" value={stats.total} icon={Package} />
        <StatCard
          label="Pending"
          value={stats.byStatus.PENDING}
          icon={Clock}
          accent="text-amber-500"
        />
        <StatCard
          label="Provisioning"
          value={stats.byStatus.PROVISIONING}
          icon={Loader}
          accent="text-blue-500"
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
        <StatCard
          label="Mailboxes"
          value={stats.mailboxCount}
          icon={Mail}
          accent="text-indigo-500"
        />
      </div>
      <div className="mt-8">
        <h2 className="mb-3 text-sm font-semibold text-slate-900">Recent orders</h2>
        <OrdersTable orders={recent.items} basePath="/admin/orders" showCustomer showRetry />
      </div>
    </div>
  );
}