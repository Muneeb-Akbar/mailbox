import { requireUser } from "@/modules/auth/guards";
import {
  CUSTOMER_NAV,
  DashboardShell,
} from "@/components/layout/dashboard-shell";

export default async function CustomerLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await requireUser();
  return (
    <DashboardShell user={user} items={CUSTOMER_NAV}>
      {children}
    </DashboardShell>
  );
}