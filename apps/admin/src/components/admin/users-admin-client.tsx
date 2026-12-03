"use client";

import { useMemo, useState } from "react";
import { Plus, Search, Trash2 } from "lucide-react";

export interface AdminUserView {
  id: string;
  email: string;
  fullName: string;
  role: string;
  createdAt: string;
}

const ALL_ROLES = [
  "org:admin",
  "org:merchandiser",
  "org:warehouse_ops",
  "org:finance",
  "org:support",
  "customer",
];

const STAFF_ROLES = ALL_ROLES.filter((r) => r !== "customer");

export function UsersAdminClient({
  initialUsers,
  currentAdminEmail,
  isSuperAdmin,
}: {
  initialUsers: AdminUserView[];
  currentAdminEmail: string;
  isSuperAdmin: boolean;
}) {
  const [users, setUsers] = useState(initialUsers);
  const [search, setSearch] = useState("");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [role, setRole] = useState("org:merchandiser");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<AdminUserView | null>(null);
  const [busy, setBusy] = useState(false);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return users.filter(
      (u) =>
        !q ||
        u.email.toLowerCase().includes(q) ||
        u.fullName.toLowerCase().includes(q) ||
        u.role.toLowerCase().includes(q),
    );
  }, [users, search]);

  const handleCreateStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setErrorMsg(null);
    try {
      const res = await fetch("/api/admin/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fullName, email, role }),
      });
      const data = (await res.json()) as AdminUserView & { error?: string };
      if (!res.ok) {
        setErrorMsg(data.error ?? "Unable to create staff account.");
        return;
      }
      setUsers((prev) => [...prev, data]);
      setFullName("");
      setEmail("");
    } finally {
      setBusy(false);
    }
  };

  const handleRoleChange = async (userId: string, nextRole: string) => {
    setBusy(true);
    setErrorMsg(null);
    try {
      const res = await fetch("/api/admin/users", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: userId, role: nextRole }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setErrorMsg(data.error ?? "Unable to update role.");
        return;
      }
      setUsers((prev) =>
        prev.map((u) => (u.id === userId ? { ...u, role: nextRole } : u)),
      );
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteUser = async (target: AdminUserView) => {
    setBusy(true);
    setErrorMsg(null);
    try {
      const res = await fetch("/api/admin/users", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: target.id }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setErrorMsg(data.error ?? "Unable to delete user.");
        return;
      }
      setUsers((prev) => prev.filter((u) => u.id !== target.id));
      setConfirmDelete(null);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-8">
      {isSuperAdmin && (
        <form
          onSubmit={handleCreateStaff}
          className="bg-card-gradient space-y-4 rounded-xl border border-[var(--border-hairline)] p-5 shadow-sm"
        >
          <h2 className="flex items-center gap-2 font-display text-lg font-semibold">
            <Plus className="h-4 w-4 text-[var(--accent-cobalt)]" />
            Provision Staff Account
          </h2>
          <div className="grid gap-3 sm:grid-cols-4 text-xs">
            <input
              required
              placeholder="Full name *"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="rounded border border-[var(--border-hairline)] px-3 py-2"
            />
            <input
              required
              type="email"
              placeholder="Staff email *"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="rounded border border-[var(--border-hairline)] px-3 py-2"
            />
            <select
              value={role}
              onChange={(e) => setRole(e.target.value)}
              className="rounded border border-[var(--border-hairline)] bg-white px-3 py-2 font-mono"
            >
              {STAFF_ROLES.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
            <button
              type="submit"
              disabled={busy}
              className="bg-brand-gradient rounded-lg px-4 py-2 font-semibold text-white shadow-sm disabled:opacity-60"
            >
              Create staff
            </button>
          </div>
        </form>
      )}

      {errorMsg && (
        <div className="rounded border border-[var(--status-danger)]/30 bg-[var(--status-danger)]/10 p-3 text-xs text-[var(--status-danger)]">
          {errorMsg}
        </div>
      )}

      <div className="bg-card-gradient rounded-xl border border-[var(--border-hairline)] p-5 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-display text-lg font-semibold">
            Accounts & RBAC Roles ({filtered.length})
          </h2>
          <div className="relative w-64">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--ink-slate)]" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, email, or role"
              className="w-full rounded border border-[var(--border-hairline)] py-1.5 pl-8 pr-3 text-xs"
            />
          </div>
        </div>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="border-b border-[var(--border-hairline)] text-[var(--ink-slate)]">
              <tr>
                <th className="py-2 pr-4 text-left">Name</th>
                <th className="py-2 pr-4 text-left">Email</th>
                <th className="py-2 pr-4 text-left">Role</th>
                <th className="py-2 pr-4 text-left">Portal Access</th>
                <th className="py-2 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-hairline)]">
              {filtered.map((u) => {
                const isSelf = u.email === currentAdminEmail;
                const isCustomer = u.role === "customer";
                return (
                  <tr key={u.id}>
                    <td className="py-2.5 pr-4 font-medium">{u.fullName}</td>
                    <td className="py-2.5 pr-4 font-mono">{u.email}</td>
                    <td className="py-2.5 pr-4">
                      {isSuperAdmin ? (
                        <select
                          disabled={busy || isSelf}
                          value={u.role}
                          onChange={(e) => handleRoleChange(u.id, e.target.value)}
                          className="rounded border border-[var(--border-hairline)] bg-white px-2 py-1 font-mono"
                        >
                          {ALL_ROLES.map((r) => (
                            <option key={r} value={r}>
                              {r}
                            </option>
                          ))}
                        </select>
                      ) : (
                        <span className="font-mono">{u.role}</span>
                      )}
                    </td>
                    <td className="py-2.5 pr-4">
                      <span
                        className={`rounded px-2 py-0.5 font-medium ${
                          isCustomer
                            ? "bg-[var(--status-danger)]/10 text-[var(--status-danger)]"
                            : "bg-[var(--status-success)]/10 text-[var(--status-success)]"
                        }`}
                      >
                        {isCustomer ? "Blocked (Customer)" : "Staff Permitted"}
                      </span>
                    </td>
                    <td className="py-2.5 text-right">
                      {isSuperAdmin && !isSelf && (
                        <button
                          type="button"
                          onClick={() => setConfirmDelete(u)}
                          className="inline-flex items-center gap-1 rounded border border-[var(--border-hairline)] px-2 py-1 text-[var(--status-danger)] hover:bg-[var(--status-danger)]/10"
                        >
                          <Trash2 className="h-3 w-3" />
                          Delete
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {confirmDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md rounded-lg border border-[var(--border-hairline)] bg-white p-6">
            <h3 className="font-display text-lg font-bold">
              Delete account &lsquo;{confirmDelete.fullName}&rsquo;?
            </h3>
            <p className="mt-2 text-xs leading-relaxed text-[var(--ink-slate)]">
              This will permanently remove <strong>{confirmDelete.email}</strong> ({confirmDelete.role}) from the database.
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmDelete(null)}
                className="rounded border border-[var(--border-hairline)] px-4 py-2 text-xs font-medium"
              >
                Keep account
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => handleDeleteUser(confirmDelete)}
                className="rounded bg-[var(--status-danger)] px-4 py-2 text-xs font-medium text-white"
              >
                Delete account
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
