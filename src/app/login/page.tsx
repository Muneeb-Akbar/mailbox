import type { Metadata } from "next";
import { Suspense } from "react";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Sign in" };

export default function LoginPage() {
  return (
    <main className="flex min-h-screen items-center justify-center px-4 py-12">
      <div className="w-full max-w-sm">
        <div className="mb-8 text-center">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-indigo-600 text-lg font-bold text-white shadow-sm">
            M
          </div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900">
            Mailbox Order Manager
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Sign in to manage your mailbox orders
          </p>
        </div>
        <Suspense>
          <LoginForm />
        </Suspense>
        <div className="mt-6 rounded-lg border border-slate-200 bg-white p-4 text-xs text-slate-500 shadow-sm">
          <p className="mb-2 font-medium text-slate-700">Demo accounts</p>
          <p>
            Admin: <code className="text-slate-700">admin@example.com</code> /{" "}
            <code className="text-slate-700">Admin123!</code>
          </p>
          <p className="mt-1">
            Customer:{" "}
            <code className="text-slate-700">customer@example.com</code> /{" "}
            <code className="text-slate-700">Customer123!</code>
          </p>
        </div>
      </div>
    </main>
  );
}