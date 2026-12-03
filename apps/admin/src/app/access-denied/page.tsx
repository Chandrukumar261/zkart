import Link from "next/link";
import { ShieldOff } from "lucide-react";

export default function AccessDeniedPage() {
  return (
    <div className="flex min-h-screen items-center justify-center px-4 py-10">
      <div className="bg-card-gradient w-full max-w-md overflow-hidden rounded-2xl border border-[var(--border-hairline)] shadow-xl">
        <div className="bg-hero-gradient p-6 text-white">
          <div className="flex items-center gap-3">
            <ShieldOff className="h-6 w-6 shrink-0 text-rose-300" />
            <h1 className="font-display text-xl font-bold">
              Admin Access Restricted
            </h1>
          </div>
        </div>
        <div className="p-6">
          <p className="text-sm leading-relaxed text-[var(--ink-slate)]">
            Your current account does not hold an authorized Zkart staff role (
            <code className="font-mono text-xs">org:admin</code>,{" "}
            <code className="font-mono text-xs">org:merchandiser</code>,{" "}
            <code className="font-mono text-xs">org:warehouse_ops</code>, or{" "}
            <code className="font-mono text-xs">org:finance</code>). Customer accounts are separated from this portal.
          </p>
          <p className="mt-3 text-xs text-[var(--ink-slate)]">
            If you are a staff member, request an organization role assignment from your Operations Lead (
            <span className="font-medium text-[var(--ink-carbon)]">
              ops.lead@zkart.global
            </span>
            ) or sign in with your staff account.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link
              href="/login"
              className="bg-brand-gradient rounded-md px-4 py-2 text-xs font-semibold text-white"
            >
              Sign in as staff
            </Link>
            <a
              href="http://localhost:3000"
              className="rounded-md border border-[var(--border-hairline)] px-4 py-2 text-xs font-medium text-[var(--ink-carbon)] hover:bg-[var(--surface-stone)]"
            >
              Go to Customer Storefront
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
