import type { Metadata } from "next";
import { PageHeader } from "@/components/layout/page-header";
import { CreateOrderForm } from "./create-order-form";

export const metadata: Metadata = { title: "Create order" };

export default function CreateOrderPage() {
  return (
    <div className="max-w-xl">
      <PageHeader
        title="Create New Order"
        description="Provision mailboxes for your domain. Processing starts automatically."
      />
      <CreateOrderForm />
    </div>
  );
}