import { prisma } from "@zkart/core/prisma";
import { requireAdminPage, ROLE_PERMISSIONS } from "@/lib/admin-auth";
import { AdminShell } from "@/components/admin/admin-shell";
import { WebhookReplayClient } from "@/components/admin/webhook-replay-client";

export const dynamic = "force-dynamic";

export default async function AdminIntegrationsPage() {
  const session = await requireAdminPage("integrations:read");

  const [webhooks, auditLogs, users] = await Promise.all([
    prisma.webhookEvent.findMany({ orderBy: { createdAt: "desc" }, take: 20 }),
    prisma.auditLog.findMany({ orderBy: { createdAt: "desc" }, take: 20 }),
    prisma.user.findMany({ orderBy: { createdAt: "asc" } }),
  ]);

  return (
    <AdminShell
      title="Integrations"
      subtitle="Connected gateways, access directory, and activity logs."
      staffEmail={session.email}
      staffName={session.fullName}
      role={session.role}
      permissions={session.permissions}
    >
      <div className="space-y-8">
        <section className="bg-card-gradient rounded-xl border border-[var(--border-hairline)] p-5 shadow-sm">
          <h2 className="font-display text-lg font-semibold">
            Access Directory
          </h2>
          <p className="mt-1 text-xs text-[var(--ink-slate)]">
            Customer accounts are restricted to the Storefront (port 3000).
          </p>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="border-b border-[var(--border-hairline)] text-[var(--ink-slate)]">
                <tr>
                  <th className="py-2 pr-4 text-left">Account</th>
                  <th className="py-2 pr-4 text-left">Email</th>
                  <th className="py-2 pr-4 text-left">Role</th>
                  <th className="py-2 text-left">Admin Portal Access</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-hairline)]">
                {users.map((u) => {
                  const isStaff = u.role in ROLE_PERMISSIONS;
                  return (
                    <tr key={u.id}>
                      <td className="py-2.5 pr-4 font-medium">{u.fullName}</td>
                      <td className="py-2.5 pr-4 font-mono">{u.email}</td>
                      <td className="py-2.5 pr-4 font-mono">{u.role}</td>
                      <td className="py-2.5">
                        <span
                          className={`rounded px-2 py-0.5 font-medium ${
                            isStaff
                              ? "bg-[var(--status-success)]/10 text-[var(--status-success)]"
                              : "bg-[var(--status-danger)]/10 text-[var(--status-danger)]"
                          }`}
                        >
                          {isStaff ? "Permitted (Staff)" : "Blocked (Customer)"}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>

        <section className="bg-card-gradient rounded-xl border border-[var(--border-hairline)] p-5 shadow-sm">
          <h2 className="font-display text-lg font-semibold">
            Activity Log ({auditLogs.length})
          </h2>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="border-b border-[var(--border-hairline)] text-[var(--ink-slate)]">
                <tr>
                  <th className="py-2 pr-4 text-left">Actor</th>
                  <th className="py-2 pr-4 text-left">Action</th>
                  <th className="py-2 pr-4 text-left">Resource</th>
                  <th className="py-2 text-left">Detail</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-hairline)]">
                {auditLogs.map((log) => (
                  <tr key={log.id}>
                    <td className="py-2 pr-4 font-mono">{log.actorEmail}</td>
                    <td className="py-2 pr-4 font-mono font-semibold">
                      {log.action}
                    </td>
                    <td className="py-2 pr-4 font-mono">{log.resource}</td>
                    <td className="py-2 text-[var(--ink-slate)]">{log.detail}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <WebhookReplayClient
          initialWebhooks={webhooks.map((evt) => ({
            id: evt.id,
            provider: evt.provider,
            eventType: evt.eventType,
            status: evt.status,
            payloadSummary: evt.payloadSummary,
          }))}
        />
      </div>
    </AdminShell>
  );
}
