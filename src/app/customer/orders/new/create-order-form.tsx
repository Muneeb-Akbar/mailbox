"use client";

import { useState } from "react";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { CheckCircle2, Globe, Mail, Hash } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { createOrderSchema } from "@/lib/validation";
import { shortId, PROVIDER_LABELS } from "@/lib/format";

const formSchema = createOrderSchema.omit({ idempotencyKey: true });
type FormValues = ReturnType<typeof formSchema.parse>;

interface CreatedOrder {
  id: string;
  domain: string;
  provider: string;
  mailboxCount: number;
}

export function CreateOrderForm() {
  // One key per logical order: reused across retries of the same submission,
  // regenerated only when the user starts a new order.
  const [idempotencyKey, setIdempotencyKey] = useState(() => crypto.randomUUID());
  const [created, setCreated] = useState<CreatedOrder | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: { domain: "", provider: "GOOGLE", mailboxCount: 5 },
  });

  const onSubmit = handleSubmit(async (values) => {
    setFormError(null);
    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...values, idempotencyKey }),
      });
      const data = await res.json();
      if (!res.ok) {
        const message = data.error?.message ?? "Could not create the order";
        setFormError(message);
        toast.error(message);
        return;
      }
      toast.success(
        data.created
          ? "Order created — provisioning will start shortly"
          : "Order already exists for this request"
      );
      setCreated(data.order);
    } catch {
      setFormError("Network error. Please try again.");
      toast.error("Network error. Please try again.");
    }
  });

  const startNewOrder = () => {
    setCreated(null);
    setFormError(null);
    setIdempotencyKey(crypto.randomUUID());
    reset({ domain: "", provider: "GOOGLE", mailboxCount: 5 });
  };

  if (created) {
    return (
      <Card>
        <CardContent className="pt-6">
          <div className="flex flex-col items-center py-4 text-center">
            <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-emerald-100">
              <CheckCircle2 className="h-6 w-6 text-emerald-600" aria-hidden />
            </div>
            <h2 className="text-lg font-semibold text-slate-900">Order confirmed</h2>
            <p className="mt-1 text-sm text-slate-500">
              {created.mailboxCount}{" "}
              {PROVIDER_LABELS[created.provider] ?? created.provider} mailbox
              {created.mailboxCount === 1 ? "" : "es"} for{" "}
              <span className="font-medium text-slate-700">{created.domain}</span>
            </p>
            <p className="mt-2 font-mono text-xs text-slate-400">
              Order {shortId(created.id)}
            </p>
            <div className="mt-6 flex gap-3">
              <Link href={`/customer/orders/${created.id}`}>
                <Button>View order</Button>
              </Link>
              <Button variant="secondary" onClick={startNewOrder}>
                Create another
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardContent className="pt-6">
        <form onSubmit={onSubmit} className="space-y-5" noValidate>
          <div className="space-y-1.5">
            <Label htmlFor="domain">
              <span className="inline-flex items-center gap-1.5">
                <Globe className="h-3.5 w-3.5 text-slate-400" aria-hidden /> Domain name
              </span>
            </Label>
            <Input
              id="domain"
              placeholder="example.com"
              autoComplete="off"
              invalid={!!errors.domain}
              {...register("domain")}
            />
            {errors.domain ? (
              <p className="text-xs text-red-600">{errors.domain.message}</p>
            ) : (
              <p className="text-xs text-slate-400">
                Mailboxes will be created as mailbox1@{`{domain}`}, mailbox2@…
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label>
              <span className="inline-flex items-center gap-1.5">
                <Mail className="h-3.5 w-3.5 text-slate-400" aria-hidden /> Email provider
              </span>
            </Label>
            <div className="grid grid-cols-2 gap-3">
              {[
                { value: "GOOGLE", label: "Google", hint: "Workspace" },
                { value: "MICROSOFT", label: "Microsoft", hint: "365" },
              ].map((option) => (
                <label key={option.value} className="cursor-pointer">
                  <input
                    type="radio"
                    value={option.value}
                    className="peer sr-only"
                    {...register("provider")}
                  />
                  <div className="rounded-lg border border-slate-300 bg-white px-4 py-3 shadow-sm transition-colors peer-checked:border-indigo-600 peer-checked:bg-indigo-50/50 peer-checked:ring-1 peer-checked:ring-indigo-600 hover:bg-slate-50">
                    <p className="text-sm font-medium text-slate-900">{option.label}</p>
                    <p className="text-xs text-slate-500">{option.hint}</p>
                  </div>
                </label>
              ))}
            </div>
            {errors.provider && (
              <p className="text-xs text-red-600">{errors.provider.message}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="mailboxCount">
              <span className="inline-flex items-center gap-1.5">
                <Hash className="h-3.5 w-3.5 text-slate-400" aria-hidden /> Number of
                mailboxes
              </span>
            </Label>
            <Input
              id="mailboxCount"
              type="number"
              min={1}
              max={50}
              invalid={!!errors.mailboxCount}
              {...register("mailboxCount", { valueAsNumber: true })}
            />
            {errors.mailboxCount ? (
              <p className="text-xs text-red-600">{errors.mailboxCount.message}</p>
            ) : (
              <p className="text-xs text-slate-400">Between 1 and 50 mailboxes</p>
            )}
          </div>

          {formError && (
            <p
              role="alert"
              className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700"
            >
              {formError}
            </p>
          )}

          <Button type="submit" loading={isSubmitting} className="w-full">
            {isSubmitting ? "Creating order…" : "Create Order"}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}