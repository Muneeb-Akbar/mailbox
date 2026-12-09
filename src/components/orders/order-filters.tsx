"use client";

import { useRouter, usePathname, useSearchParams } from "next/navigation";
import { useState } from "react";
import { Search } from "lucide-react";
import { Input } from "@/components/ui/input";

const selectClass =
  "h-10 rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-700 shadow-sm focus:outline-2 focus:outline-indigo-600";

export function OrderFilters() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [search, setSearch] = useState(searchParams.get("search") ?? "");

  const update = (key: string, value: string) => {
    const params = new URLSearchParams(searchParams);
    if (value) params.set(key, value);
    else params.delete(key);
    params.delete("page");
    router.replace(`${pathname}?${params.toString()}`);
  };

  return (
    <div className="mb-4 flex flex-col gap-3 sm:flex-row">
      <form
        className="relative flex-1"
        onSubmit={(e) => {
          e.preventDefault();
          update("search", search);
        }}
      >
        <Search
          className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
          aria-hidden
        />
        <Input
          className="pl-9"
          placeholder="Search domain or customer…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          aria-label="Search orders"
        />
      </form>
      <select
        className={selectClass}
        value={searchParams.get("status") ?? ""}
        onChange={(e) => update("status", e.target.value)}
        aria-label="Filter by status"
      >
        <option value="">All statuses</option>
        <option value="PENDING">Pending</option>
        <option value="PROVISIONING">Provisioning</option>
        <option value="ACTIVE">Active</option>
        <option value="FAILED">Failed</option>
      </select>
      <select
        className={selectClass}
        value={searchParams.get("provider") ?? ""}
        onChange={(e) => update("provider", e.target.value)}
        aria-label="Filter by provider"
      >
        <option value="">All providers</option>
        <option value="GOOGLE">Google</option>
        <option value="MICROSOFT">Microsoft</option>
      </select>
    </div>
  );
}