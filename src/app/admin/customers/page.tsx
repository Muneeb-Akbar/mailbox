import type { Metadata } from "next";
import { Suspense } from "react";
import { PageHeader } from "@/components/layout/page-header";
import { Card } from "@/components/ui/card";
import { Table, TD, TH, TR } from "@/components/ui/table";
import { Pagination } from "@/components/ui/pagination";
import { Badge } from "@/components/ui/badge";
import { formatDate } from "@/lib/format";
import { customerService } from "@/modules/customers/customer.service";

export const metadata: Metadata = { title: "Customers" };
export const dynamic = "force-dynamic";

export default async function AdminCustomersPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const raw = await searchParams;
  const page = Math.max(1, Number(raw.page) || 1);
  const pageSize = 10;
  const { items, total } = await customerService.list(page, pageSize);

  return (
    <div>
      <PageHeader title="Customers" description={`${total} registered customer${total === 1 ? "" : "s"}`} />
      <Card className="overflow-hidden">
        <Table>
          <thead>
            <tr>
              <TH>Name</TH>
              <TH>Email</TH>
              <TH>Orders</TH>
              <TH>Joined</TH>
            </tr>
          </thead>
          <tbody>
            {items.map((customer) => (
              <TR key={customer.id}>
                <TD className="font-medium text-slate-900">{customer.name}</TD>
                <TD>{customer.email}</TD>
                <TD>
                  <Badge tone="indigo">{customer._count.orders}</Badge>
                </TD>
                <TD className="text-slate-500">{formatDate(customer.createdAt)}</TD>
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