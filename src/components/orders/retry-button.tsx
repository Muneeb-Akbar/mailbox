"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { RotateCcw } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";

export function RetryButton({ orderId }: { orderId: string }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  const retry = async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/admin/orders/${orderId}/retry`, {
        method: "POST",
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error?.message ?? "Retry failed");
        return;
      }
      toast.success("Order queued for re-provisioning");
      router.refresh();
    } catch {
      toast.error("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Button size="sm" variant="secondary" loading={loading} onClick={retry}>
      {!loading && <RotateCcw className="h-3.5 w-3.5" aria-hidden />}
      Retry
    </Button>
  );
}