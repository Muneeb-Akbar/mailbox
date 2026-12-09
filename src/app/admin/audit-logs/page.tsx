import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { PageHeader } from "@/components/layout/page-header";
import { Card } from "@/components/ui/card";
import { Table, TD, TH, TR } from "@/components/ui/table";
import { Pagination } from "@/components/ui/pagination";
import { Badge } from "@/components/ui/badge";
import { OrderStatusBadge } from "@/components/orders/status-badge";
import { formatDate, shortId } from "@/lib/format";
import { auditService } from "@/modules/audit/audit.service";

export const metadata: Metadata = { title: "Audit logs" };
export const dynamic = "force-dynamic";

export default async function AdminAuditLogsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const raw = await searchParams;
  const page = Math.max(1, Number(raw.page) || 1);
  const pageSize = 20;
  const { items, total } = await auditService.list(page, pageSize);

  return (
    <div>
      <PageHeader
        title="Audit Logs"
        description={`${total} recorded status transition${total === 1 ? "" : "s"}`}
      />
      <Card className="overflow-hidden">
        <Table>
          <thead>
            <tr>
              <TH>Order</TH>
              <TH>Previous</TH>
              <TH>New</TH>
              <TH>Changed by</TH>
              <TH>Timestamp</TH>
            </tr>
          </thead>
          <tbody>
            {items.map((entry) => (
              <TR key={entry.id}>
                <TD>
                  <Link
                    href={`/admin/orders/${entry.order.id}`}
                    className="font-medium text-indigo-600 hover:underline"
                  >
                    {entry.order.domain}
                  </Link>{" "}
                  <span className="font-mono text-xs text-slate-400">
                    {shortId(entry.order.id)}
                  </span>
                </TD>
                <TD>
                  {entry.previousStatus ? (
                    <OrderStatusBadge status={entry.previousStatus} />
                  ) : (
                    <Badge tone="slate">Created</Badge>
                  )}
                </TD>
                <TD>
                  <OrderStatusBadge status={entry.newStatus} />
                </TD>
                <TD>
                  {entry.actor ? (
                    <>
                      <p className="font-medium text-slate-900">{entry.actor.name}</p>
                      <p className="text-xs text-slate-500">{entry.actor.email}</p>
                    </>
                  ) : (
                    <Badge tone="slate">System worker</Badge>
                  )}
                </TD>
                <TD className="text-slate-500">{formatDate(entry.createdAt)}</TD>
              </TR>
            ))}
          </tbody>
        </Table>
        <Suspense>
          <Pagination page={page} pageSize={pageSize} total={total} />
        </Suspense>
      </Card>
    </div>
  );
}