import Link from "next/link";
import { Package } from "lucide-react";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Table, TD, TH, TR } from "@/components/ui/table";
import { OrderStatusBadge } from "@/components/orders/status-badge";
import { RetryButton } from "@/components/orders/retry-button";
import { formatDate, shortId, PROVIDER_LABELS } from "@/lib/format";
import type { OrderListItem } from "@/modules/orders/order.repository";

export function OrdersTable({
  orders,
  basePath,
  showCustomer = false,
  showRetry = false,
  emptyAction,
}: {
  orders: OrderListItem[];
  basePath: string;
  showCustomer?: boolean;
  showRetry?: boolean;
  emptyAction?: React.ReactNode;
}) {
  if (orders.length === 0) {
    return (
      <Card>
        <EmptyState
          icon={Package}
          title="No orders found"
          description="Orders will appear here once created."
          action={emptyAction}
        />
      </Card>
    );
  }

  return (
    <Card className="overflow-hidden">
      <Table>
        <thead>
          <tr>
            <TH>Order ID</TH>
            {showCustomer && <TH>Customer</TH>}
            <TH>Domain</TH>
            <TH>Provider</TH>
            <TH>Mailboxes</TH>
            <TH>Status</TH>
            <TH>Created</TH>
            <TH className="text-right">Actions</TH>
          </tr>
        </thead>
        <tbody>
          {orders.map((order) => (
            <TR key={order.id}>
              <TD>
                <Link
                  href={`${basePath}/${order.id}`}
                  className="font-mono text-xs text-indigo-600 hover:underline"
                >
                  {shortId(order.id)}
                </Link>
              </TD>
              {showCustomer && (
                <TD>
                  <p className="font-medium text-slate-900">{order.customer.name}</p>
                  <p className="text-xs text-slate-500">{order.customer.email}</p>
                </TD>
              )}
              <TD className="font-medium text-slate-900">{order.domain}</TD>
              <TD>{PROVIDER_LABELS[order.provider]}</TD>
              <TD className="tabular-nums">{order.mailboxCount}</TD>
              <TD>
                <OrderStatusBadge status={order.status} />
              </TD>
              <TD className="text-slate-500">{formatDate(order.createdAt)}</TD>
              <TD className="text-right">
                <div className="flex items-center justify-end gap-2">
                  {showRetry && order.status === "FAILED" && (
                    <RetryButton orderId={order.id} />
                  )}
                  <Link
                    href={`${basePath}/${order.id}`}
                    className="text-xs font-medium text-indigo-600 hover:underline"
                  >
                    View
                  </Link>
                </div>
              </TD>
            </TR>
          ))}
        </tbody>
      </Table>
    </Card>
  );
}