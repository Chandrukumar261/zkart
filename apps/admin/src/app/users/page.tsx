import { prisma } from "@zkart/core/prisma";
import { requireAdminPage } from "@/lib/admin-auth";
import { AdminShell } from "@/components/admin/admin-shell";
import { UsersAdminClient } from "@/components/admin/users-admin-client";

export const dynamic = "force-dynamic";

export default async function AdminUsersPage() {
  const session = await requireAdminPage("integrations:read");
  const users = await prisma.user.findMany({ orderBy: { createdAt: "asc" } });

  return (
    <AdminShell
      title="Team"
      subtitle="Manage staff accounts and workspace roles."
      staffEmail={session.email}
      staffName={session.fullName}
      role={session.role}
      permissions={session.permissions}
    >
      <UsersAdminClient
        initialUsers={users.map((u) => ({
          id: u.id,
          email: u.email,
          fullName: u.fullName,
          role: u.role,
          createdAt: u.createdAt.toISOString(),
        }))}
        currentAdminEmail={session.email}
        isSuperAdmin={session.role === "org:admin"}
      />
    </AdminShell>
  );
}
