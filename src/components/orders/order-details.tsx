import { ArrowLeft, Globe, Mail, Hash, CalendarDays } from "lucide-react";
import Link from "next/link";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TD, TH, TR } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import {
  OrderStatusBadge,
  MailboxStatusBadge,
} from "@/components/orders/status-badge";
import { RetryButton } from "@/components/orders/retry-button";
import { formatDate, shortId, PROVIDER_LABELS } from "@/lib/format";
import type { OrderDetails } from "@/modules/orders/order.repository";

export function OrderDetailsView({
  order,
  backHref,
  isAdmin,
}: {
  order: OrderDetails;
  backHref: string;
  isAdmin: boolean;
}) {
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link
            href={backHref}
            className="mb-1 inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-slate-900"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden /> Back to orders
          </Link>
          <div className="flex items-center gap-3">
            <h1 className="text-xl font-semibold tracking-tight text-slate-900">
              {order.domain}
            </h1>
            <OrderStatusBadge status={order.status} />
          </div>
          <p className="mt-1 font-mono text-xs text-slate-500">Order {order.id}</p>
        </div>
        {isAdmin && order.status === "FAILED" && <RetryButton orderId={order.id} />}
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="p-4">
          <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
            <Globe className="h-3.5 w-3.5" aria-hidden /> Provider
          </div>
          <p className="mt-1.5 text-sm font-semibold text-slate-900">
            {PROVIDER_LABELS[order.provider]}
          </p>
        </Card>
        <Card className="p-4">
          <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
            <Mail className="h-3.5 w-3.5" aria-hidden /> Total mailboxes
          </div>
          <p className="mt-1.5 text-sm font-semibold tabular-nums text-slate-900">
            {order.mailboxCount}
          </p>
        </Card>
        <Card className="p-4">
          <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
            <CalendarDays className="h-3.5 w-3.5" aria-hidden /> Created
          </div>
          <p className="mt-1.5 text-sm font-semibold text-slate-900">
            {formatDate(order.createdAt)}
          </p>
        </Card>
        <Card className="p-4">
          <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
            <Hash className="h-3.5 w-3.5" aria-hidden /> Updated
          </div>
          <p className="mt-1.5 text-sm font-semibold text-slate-900">
            {formatDate(order.updatedAt)}
          </p>
        </Card>
      </div>

      {isAdmin && (
        <Card className="p-4">
          <p className="text-xs font-medium text-slate-500">Customer</p>
          <p className="mt-1 text-sm font-medium text-slate-900">
            {order.customer.name}{" "}
            <span className="font-normal text-slate-500">({order.customer.email})</span>
          </p>
        </Card>
      )}

      <Card className="overflow-hidden">
        <CardHeader>
          <CardTitle>Mailboxes</CardTitle>
        </CardHeader>
        <Table>
          <thead>
            <tr>
              <TH>Mailbox ID</TH>
              <TH>Email address</TH>
              <TH>Provider</TH>
              <TH>Status</TH>
              <TH>Created</TH>
            </tr>
          </thead>
          <tbody>
            {order.mailboxes.map((mailbox) => (
              <TR key={mailbox.id}>
                <TD className="font-mono text-xs text-slate-500">
                  {shortId(mailbox.id)}
                </TD>
                <TD>
                  <p className="font-medium text-slate-900">{mailbox.email}</p>
                  {mailbox.errorMessage && (
                    <p className="mt-0.5 max-w-md whitespace-normal text-xs text-red-600">
                      {mailbox.errorMessage}
                    </p>
                  )}
                </TD>
                <TD>{PROVIDER_LABELS[mailbox.provider]}</TD>
                <TD>
                  <MailboxStatusBadge status={mailbox.status} />
                </TD>
                <TD className="text-slate-500">{formatDate(mailbox.createdAt)}</TD>
              </TR>
            ))}
          </tbody>
        </Table>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Audit log</CardTitle>
        </CardHeader>
        <CardContent>
          <ol className="space-y-0">
            {order.auditLogs.map((entry, index) => (
              <li key={entry.id} className="relative flex gap-4 pb-6 last:pb-0">
                {index < order.auditLogs.length - 1 && (
                  <span className="absolute left-[7px] top-5 h-full w-px bg-slate-200" />
                )}
                <span className="relative mt-1 h-[15px] w-[15px] shrink-0 rounded-full border-2 border-indigo-200 bg-indigo-500" />
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    {entry.previousStatus ? (
                      <>
                        <OrderStatusBadge status={entry.previousStatus} />
                        <span className="text-xs text-slate-400">→</span>
                      </>
                    ) : (
                      <Badge tone="slate">Created</Badge>
                    )}
                    <OrderStatusBadge status={entry.newStatus} />
                  </div>
                  <p className="mt-1 text-xs text-slate-500">
                    by{" "}
                    <span className="font-medium text-slate-700">
                      {entry.actor ? entry.actor.name : "System worker"}
                    </span>{" "}
                    · {formatDate(entry.createdAt)}
                  </p>
                </div>
              </li>
            ))}
          </ol>
        </CardContent>
      </Card>
    </div>
  );
}