import { requireAdmin } from "@/modules/auth/guards";
import {
  ADMIN_NAV,
  DashboardShell,
} from "@/components/layout/dashboard-shell";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const admin = await requireAdmin();
  return (
    <DashboardShell user={admin} items={ADMIN_NAV}>
      {children}
    </DashboardShell>
  );
}