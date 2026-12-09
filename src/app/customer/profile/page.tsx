import type { Metadata } from "next";
import { User, Mail, Shield, CalendarDays, Package } from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { formatDate } from "@/lib/format";
import { requireUser } from "@/modules/auth/guards";
import { authService } from "@/modules/auth/auth.service";

export const metadata: Metadata = { title: "Profile" };
export const dynamic = "force-dynamic";

export default async function ProfilePage() {
  const session = await requireUser();
  const profile = await authService.getProfile(session.id);

  const rows = [
    { icon: User, label: "Name", value: profile.name },
    { icon: Mail, label: "Email", value: profile.email },
    { icon: CalendarDays, label: "Member since", value: formatDate(profile.createdAt) },
    { icon: Package, label: "Total orders", value: String(profile._count.orders) },
  ];

  return (
    <div>
      <PageHeader title="Profile" description="Your account information" />
      <Card className="max-w-lg divide-y divide-slate-100">
        <div className="flex items-center gap-4 p-5">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-indigo-100 text-lg font-semibold text-indigo-700">
            {profile.name.charAt(0)}
          </div>
          <div>
            <p className="text-sm font-semibold text-slate-900">{profile.name}</p>
            <Badge tone={profile.role === "ADMIN" ? "indigo" : "slate"} className="mt-1">
              <Shield className="h-3 w-3" aria-hidden /> {profile.role}
            </Badge>
          </div>
        </div>
        {rows.map((row) => (
          <div key={row.label} className="flex items-center gap-3 px-5 py-4">
            <row.icon className="h-4 w-4 text-slate-400" aria-hidden />
            <span className="w-32 text-sm text-slate-500">{row.label}</span>
            <span className="text-sm font-medium text-slate-900">{row.value}</span>
          </div>
        ))}
      </Card>
    </div>
  );
}