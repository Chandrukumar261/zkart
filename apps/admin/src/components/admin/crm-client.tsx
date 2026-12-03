"use client";

import { useMemo, useState } from "react";
import {
  Building2,
  Mail,
  MessageSquare,
  Phone,
  Plus,
  Search,
  Sparkles,
  Trash2,
  UserCheck,
  X,
} from "lucide-react";

export type CrmStage = "lead" | "active" | "vip" | "at_risk";

export interface CrmContactView {
  id: string;
  email: string;
  fullName: string;
  phone: string;
  company: string;
  crmStage: CrmStage;
  crmOwner: string;
  crmTags: string;
  crmNotes: string;
  loyaltyPoints: number;
  preferredCurrency: string;
  addressCount: number;
  orderCount: number;
  returnsCount: number;
  signalsCount: number;
  ltvUsdCents: number;
  lastContactAt: string;
  recentOrders: {
    orderNumber: string;
    status: string;
    totalFormatted: string;
    createdAt: string;
  }[];
}

const STAGE_META: Record<
  CrmStage,
  { label: string; badgeClass: string }
> = {
  lead: {
    label: "Lead",
    badgeClass: "bg-[var(--accent-cobalt)]/12 text-[var(--accent-cobalt)]",
  },
  active: {
    label: "Active",
    badgeClass: "bg-[var(--status-success)]/12 text-[var(--status-success)]",
  },
  vip: {
    label: "VIP",
    badgeClass: "bg-[var(--accent-violet)]/15 text-[var(--accent-violet)]",
  },
  at_risk: {
    label: "At Risk",
    badgeClass: "bg-[var(--status-danger)]/12 text-[var(--status-danger)]",
  },
};

function formatUsd(cents: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
  }).format(cents / 100);
}

export function CrmClient({
  initialContacts,
  staffName,
  canWrite,
  isAdmin,
}: {
  initialContacts: CrmContactView[];
  staffName: string;
  canWrite: boolean;
  isAdmin: boolean;
}) {
  const [contacts, setContacts] = useState<CrmContactView[]>(initialContacts);
  const [stageFilter, setStageFilter] = useState<"all" | CrmStage>("all");
  const [search, setSearch] = useState("");
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [showCreate, setShowCreate] = useState(false);

  const [newName, setNewName] = useState("");
  const [newEmail, setNewEmail] = useState("");
  const [newCompany, setNewCompany] = useState("");
  const [newPhone, setNewPhone] = useState("");
  const [newStage, setNewStage] = useState<CrmStage>("lead");
  const [newTags, setNewTags] = useState("");
  const [newNotes, setNewNotes] = useState("");

  const [editStage, setEditStage] = useState<CrmStage>("active");
  const [editOwner, setEditOwner] = useState("");
  const [editPhone, setEditPhone] = useState("");
  const [editCompany, setEditCompany] = useState("");
  const [editTags, setEditTags] = useState("");
  const [editNotes, setEditNotes] = useState("");
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return contacts.filter((c) => {
      if (stageFilter !== "all" && c.crmStage !== stageFilter) return false;
      if (
        q &&
        !c.fullName.toLowerCase().includes(q) &&
        !c.email.toLowerCase().includes(q) &&
        !c.company.toLowerCase().includes(q) &&
        !c.crmTags.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [contacts, stageFilter, search]);

  const activeContact = useMemo(
    () => contacts.find((c) => c.id === activeId) ?? null,
    [contacts, activeId],
  );

  const totalLtvCents = useMemo(
    () => contacts.reduce((s, c) => s + c.ltvUsdCents, 0),
    [contacts],
  );
  const vipCount = contacts.filter((c) => c.crmStage === "vip").length;
  const leadCount = contacts.filter((c) => c.crmStage === "lead").length;

  const openContact = (contact: CrmContactView) => {
    setActiveId(contact.id);
    setEditStage(contact.crmStage);
    setEditOwner(contact.crmOwner);
    setEditPhone(contact.phone);
    setEditCompany(contact.company);
    setEditTags(contact.crmTags);
    setEditNotes(contact.crmNotes);
  };

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const handleBulkStage = async (stage: CrmStage) => {
    if (selectedIds.length === 0 || !canWrite) return;
    setBusy(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/admin/crm", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ids: selectedIds, crmStage: stage }),
      });
      if (res.ok) {
        setContacts((prev) =>
          prev.map((c) =>
            selectedIds.includes(c.id) ? { ...c, crmStage: stage } : c,
          ),
        );
        setSelectedIds([]);
        setFeedback(`Moved selected contacts to ${STAGE_META[stage].label}.`);
      }
    } finally {
      setBusy(false);
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canWrite) return;
    setBusy(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/admin/crm", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName: newName,
          email: newEmail,
          company: newCompany,
          phone: newPhone,
          crmStage: newStage,
          crmOwner: staffName,
          crmTags: newTags,
          crmNotes: newNotes,
        }),
      });
      const data = (await res.json()) as {
        id?: string;
        email?: string;
        fullName?: string;
        phone?: string;
        company?: string;
        crmStage?: CrmStage;
        crmOwner?: string;
        crmTags?: string;
        crmNotes?: string;
        error?: string;
      };
      if (!res.ok || !data.id) {
        setFeedback(data.error ?? "Unable to create contact.");
        return;
      }
      const created: CrmContactView = {
        id: data.id,
        email: data.email ?? newEmail,
        fullName: data.fullName ?? newName,
        phone: data.phone ?? newPhone,
        company: data.company ?? newCompany,
        crmStage: data.crmStage ?? newStage,
        crmOwner: data.crmOwner ?? staffName,
        crmTags: data.crmTags ?? newTags,
        crmNotes: data.crmNotes ?? newNotes,
        loyaltyPoints: 0,
        preferredCurrency: "USD",
        addressCount: 0,
        orderCount: 0,
        returnsCount: 0,
        signalsCount: 0,
        ltvUsdCents: 0,
        lastContactAt: new Date().toISOString(),
        recentOrders: [],
      };
      setContacts((prev) => [created, ...prev]);
      setNewName("");
      setNewEmail("");
      setNewCompany("");
      setNewPhone("");
      setNewTags("");
      setNewNotes("");
      setShowCreate(false);
      setFeedback(`Added ${created.fullName} to CRM.`);
    } finally {
      setBusy(false);
    }
  };

  const handleSaveDrawer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeContact || !canWrite) return;
    setBusy(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/admin/crm", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: activeContact.id,
          crmStage: editStage,
          crmOwner: editOwner,
          phone: editPhone,
          company: editCompany,
          crmTags: editTags,
          crmNotes: editNotes,
        }),
      });
      if (res.ok) {
        setContacts((prev) =>
          prev.map((c) =>
            c.id === activeContact.id
              ? {
                  ...c,
                  crmStage: editStage,
                  crmOwner: editOwner,
                  phone: editPhone,
                  company: editCompany,
                  crmTags: editTags,
                  crmNotes: editNotes,
                  lastContactAt: new Date().toISOString(),
                }
              : c,
          ),
        );
        setFeedback(`Saved profile for ${activeContact.fullName}.`);
      }
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async (contact: CrmContactView) => {
    if (!isAdmin) return;
    setBusy(true);
    try {
      const res = await fetch("/api/admin/crm", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: contact.id }),
      });
      if (res.ok) {
        setContacts((prev) => prev.filter((c) => c.id !== contact.id));
        if (activeId === contact.id) setActiveId(null);
        setFeedback(`Removed ${contact.fullName}.`);
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="bg-card-gradient rounded-xl border border-[var(--border-hairline)] p-4 shadow-sm">
          <p className="text-xs text-[var(--ink-slate)]">Total Contacts</p>
          <p className="tabular-nums font-mono mt-1 text-2xl font-bold">
            {contacts.length}
          </p>
        </div>
        <div className="bg-card-gradient rounded-xl border border-[var(--border-hairline)] p-4 shadow-sm">
          <p className="text-xs text-[var(--ink-slate)]">VIP Accounts</p>
          <p className="tabular-nums font-mono mt-1 text-2xl font-bold text-[var(--accent-violet)]">
            {vipCount}
          </p>
        </div>
        <div className="bg-card-gradient rounded-xl border border-[var(--border-hairline)] p-4 shadow-sm">
          <p className="text-xs text-[var(--ink-slate)]">Open Leads</p>
          <p className="tabular-nums font-mono mt-1 text-2xl font-bold text-[var(--accent-cobalt)]">
            {leadCount}
          </p>
        </div>
        <div className="bg-card-gradient rounded-xl border border-[var(--border-hairline)] p-4 shadow-sm">
          <p className="text-xs text-[var(--ink-slate)]">Customer Lifetime Value</p>
          <p className="text-brand-gradient tabular-nums font-mono mt-1 text-2xl font-bold">
            {formatUsd(totalLtvCents)}
          </p>
        </div>
      </div>

      {feedback && (
        <div className="rounded-lg border border-[var(--accent-cobalt)]/30 bg-[var(--accent-cobalt)]/10 px-4 py-2.5 text-xs font-semibold text-[var(--ink-carbon)]">
          {feedback}
        </div>
      )}

      <div className="bg-card-gradient rounded-xl border border-[var(--border-hairline)] p-5 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-2">
            {(["all", "vip", "active", "lead", "at_risk"] as const).map(
              (stage) => (
                <button
                  key={stage}
                  type="button"
                  onClick={() => setStageFilter(stage)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-bold transition-colors ${
                    stageFilter === stage
                      ? "bg-brand-gradient text-white shadow-sm"
                      : "border border-[var(--border-hairline)] bg-[var(--surface-card)] text-[var(--ink-slate)] hover:text-[var(--ink-carbon)]"
                  }`}
                >
                  {stage === "all" ? "All" : STAGE_META[stage].label}
                </button>
              ),
            )}
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="relative w-64">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--ink-slate)]" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search customer, company, tag..."
                className="w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-card)] py-1.5 pl-8 pr-3 text-xs"
              />
            </div>

            {canWrite && (
              <button
                type="button"
                onClick={() => setShowCreate((prev) => !prev)}
                className="bg-brand-gradient inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-bold text-white shadow-sm"
              >
                <Plus className="h-3.5 w-3.5" />
                Add Contact
              </button>
            )}
          </div>
        </div>

        {showCreate && canWrite && (
          <form
            onSubmit={handleCreate}
            className="mt-5 grid gap-3 rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-card)] p-4 text-xs sm:grid-cols-3"
          >
            <input
              required
              placeholder="Full name *"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              className="rounded-lg border border-[var(--border-hairline)] px-3 py-2"
            />
            <input
              required
              type="email"
              placeholder="Email *"
              value={newEmail}
              onChange={(e) => setNewEmail(e.target.value)}
              className="rounded-lg border border-[var(--border-hairline)] px-3 py-2"
            />
            <input
              placeholder="Company"
              value={newCompany}
              onChange={(e) => setNewCompany(e.target.value)}
              className="rounded-lg border border-[var(--border-hairline)] px-3 py-2"
            />
            <input
              placeholder="Phone"
              value={newPhone}
              onChange={(e) => setNewPhone(e.target.value)}
              className="rounded-lg border border-[var(--border-hairline)] px-3 py-2"
            />
            <select
              value={newStage}
              onChange={(e) => setNewStage(e.target.value as CrmStage)}
              className="rounded-lg border border-[var(--border-hairline)] px-3 py-2 font-semibold"
            >
              <option value="lead">Lead</option>
              <option value="active">Active</option>
              <option value="vip">VIP</option>
              <option value="at_risk">At Risk</option>
            </select>
            <input
              placeholder="Tags (comma separated)"
              value={newTags}
              onChange={(e) => setNewTags(e.target.value)}
              className="rounded-lg border border-[var(--border-hairline)] px-3 py-2"
            />
            <input
              placeholder="Initial CRM note"
              value={newNotes}
              onChange={(e) => setNewNotes(e.target.value)}
              className="rounded-lg border border-[var(--border-hairline)] px-3 py-2 sm:col-span-2"
            />
            <button
              type="submit"
              disabled={busy}
              className="bg-brand-gradient rounded-lg px-4 py-2 font-bold text-white"
            >
              Save Contact
            </button>
          </form>
        )}

        {selectedIds.length > 0 && canWrite && (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[var(--accent-cobalt)]/30 bg-[var(--accent-cobalt)]/10 px-4 py-2 text-xs">
            <span className="font-semibold">
              {selectedIds.length} selected
            </span>
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[var(--ink-slate)]">Move stage:</span>
              {(["lead", "active", "vip", "at_risk"] as const).map((s) => (
                <button
                  key={s}
                  type="button"
                  disabled={busy}
                  onClick={() => handleBulkStage(s)}
                  className="rounded-md border border-[var(--border-hairline)] bg-[var(--surface-card)] px-2.5 py-1 font-semibold hover:bg-[var(--surface-stone)]"
                >
                  {STAGE_META[s].label}
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="border-b border-[var(--border-hairline)] text-[var(--ink-slate)]">
              <tr>
                <th className="py-2.5 pr-3 text-left">
                  <span className="sr-only">Select</span>
                </th>
                <th className="py-2.5 pr-4 text-left">Customer</th>
                <th className="py-2.5 pr-4 text-left">Stage</th>
                <th className="py-2.5 pr-4 text-right">Orders</th>
                <th className="py-2.5 pr-4 text-right">Lifetime Value</th>
                <th className="py-2.5 pr-4 text-right">Points</th>
                <th className="py-2.5 pr-4 text-left">Owner</th>
                <th className="py-2.5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-hairline)]">
              {filtered.map((c) => {
                const meta = STAGE_META[c.crmStage] ?? STAGE_META.active;
                return (
                  <tr
                    key={c.id}
                    className="transition-colors hover:bg-[var(--surface-stone)]/40"
                  >
                    <td className="py-3 pr-3">
                      <input
                        type="checkbox"
                        checked={selectedIds.includes(c.id)}
                        onChange={() => toggleSelect(c.id)}
                        aria-label={`Select ${c.fullName}`}
                      />
                    </td>
                    <td className="py-3 pr-4">
                      <p className="font-semibold text-[var(--ink-carbon)]">
                        {c.fullName}
                      </p>
                      <p className="text-[11px] text-[var(--ink-slate)]">
                        {c.email}
                        {c.company ? ` · ${c.company}` : ""}
                      </p>
                    </td>
                    <td className="py-3 pr-4">
                      <span
                        className={`rounded-full px-2.5 py-0.5 font-semibold ${meta.badgeClass}`}
                      >
                        {meta.label}
                      </span>
                    </td>
                    <td className="tabular-nums font-mono py-3 pr-4 text-right">
                      {c.orderCount}
                    </td>
                    <td className="tabular-nums font-mono py-3 pr-4 text-right font-semibold">
                      {formatUsd(c.ltvUsdCents)}
                    </td>
                    <td className="tabular-nums font-mono py-3 pr-4 text-right text-[var(--ink-slate)]">
                      {c.loyaltyPoints}
                    </td>
                    <td className="py-3 pr-4 text-[var(--ink-slate)]">
                      {c.crmOwner}
                    </td>
                    <td className="py-3 text-right">
                      <button
                        type="button"
                        onClick={() => openContact(c)}
                        className="rounded-md border border-[var(--border-hairline)] bg-[var(--surface-card)] px-2.5 py-1 font-semibold hover:bg-[var(--surface-stone)]"
                      >
                        View 360°
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {activeContact && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Customer profile for ${activeContact.fullName}`}
          className="fixed inset-0 z-50 flex justify-end bg-black/45 backdrop-blur-xs"
        >
          <div className="h-full w-full max-w-lg overflow-y-auto border-l border-[var(--border-hairline)] bg-[var(--surface-card)] p-6 shadow-2xl">
            <div className="flex items-start justify-between gap-4 border-b border-[var(--border-hairline)] pb-4">
              <div>
                <p className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[var(--accent-cobalt)]">
                  <Sparkles className="h-3.5 w-3.5" />
                  Customer Profile
                </p>
                <h2 className="mt-1 font-display text-xl font-bold">
                  {activeContact.fullName}
                </h2>
                <div className="mt-1 flex flex-wrap items-center gap-3 text-xs text-[var(--ink-slate)]">
                  <span className="inline-flex items-center gap-1">
                    <Mail className="h-3.5 w-3.5" />
                    {activeContact.email}
                  </span>
                  {activeContact.phone && (
                    <span className="inline-flex items-center gap-1">
                      <Phone className="h-3.5 w-3.5" />
                      {activeContact.phone}
                    </span>
                  )}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setActiveId(null)}
                aria-label="Close panel"
                className="rounded-lg border border-[var(--border-hairline)] p-1.5 hover:bg-[var(--surface-stone)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-5 grid grid-cols-3 gap-3 text-center text-xs">
              <div className="rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-stone)]/50 p-3">
                <p className="text-[var(--ink-slate)]">Orders</p>
                <p className="mt-1 font-mono text-base font-bold">
                  {activeContact.orderCount}
                </p>
              </div>
              <div className="rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-stone)]/50 p-3">
                <p className="text-[var(--ink-slate)]">Lifetime Value</p>
                <p className="mt-1 font-mono text-base font-bold text-[var(--accent-cobalt)]">
                  {formatUsd(activeContact.ltvUsdCents)}
                </p>
              </div>
              <div className="rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-stone)]/50 p-3">
                <p className="text-[var(--ink-slate)]">Activity Signals</p>
                <p className="mt-1 font-mono text-base font-bold">
                  {activeContact.signalsCount}
                </p>
              </div>
            </div>

            <form onSubmit={handleSaveDrawer} className="mt-6 space-y-4 text-xs">
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="space-y-1">
                  <span className="font-semibold">Stage</span>
                  <select
                    value={editStage}
                    disabled={!canWrite}
                    onChange={(e) => setEditStage(e.target.value as CrmStage)}
                    className="w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-card)] px-3 py-2 font-semibold"
                  >
                    <option value="lead">Lead</option>
                    <option value="active">Active</option>
                    <option value="vip">VIP</option>
                    <option value="at_risk">At Risk</option>
                  </select>
                </label>
                <label className="space-y-1">
                  <span className="flex items-center gap-1 font-semibold">
                    <UserCheck className="h-3.5 w-3.5 text-[var(--accent-cobalt)]" />
                    Account Owner
                  </span>
                  <input
                    value={editOwner}
                    disabled={!canWrite}
                    onChange={(e) => setEditOwner(e.target.value)}
                    className="w-full rounded-lg border border-[var(--border-hairline)] px-3 py-2"
                  />
                </label>
                <label className="space-y-1">
                  <span className="flex items-center gap-1 font-semibold">
                    <Building2 className="h-3.5 w-3.5 text-[var(--accent-violet)]" />
                    Company
                  </span>
                  <input
                    value={editCompany}
                    disabled={!canWrite}
                    onChange={(e) => setEditCompany(e.target.value)}
                    className="w-full rounded-lg border border-[var(--border-hairline)] px-3 py-2"
                  />
                </label>
                <label className="space-y-1">
                  <span className="flex items-center gap-1 font-semibold">
                    <Phone className="h-3.5 w-3.5 text-[var(--accent-cobalt)]" />
                    Phone
                  </span>
                  <input
                    value={editPhone}
                    disabled={!canWrite}
                    onChange={(e) => setEditPhone(e.target.value)}
                    className="w-full rounded-lg border border-[var(--border-hairline)] px-3 py-2"
                  />
                </label>
              </div>

              <label className="block space-y-1">
                <span className="font-semibold">Tags</span>
                <input
                  value={editTags}
                  disabled={!canWrite}
                  onChange={(e) => setEditTags(e.target.value)}
                  className="w-full rounded-lg border border-[var(--border-hairline)] px-3 py-2"
                />
              </label>

              <label className="block space-y-1">
                <span className="flex items-center gap-1 font-semibold">
                  <MessageSquare className="h-3.5 w-3.5 text-[var(--accent-violet)]" />
                  Relationship Notes
                </span>
                <textarea
                  rows={4}
                  value={editNotes}
                  disabled={!canWrite}
                  onChange={(e) => setEditNotes(e.target.value)}
                  className="w-full rounded-lg border border-[var(--border-hairline)] px-3 py-2"
                />
              </label>

              {canWrite && (
                <div className="flex items-center justify-between gap-3 pt-1">
                  <button
                    type="submit"
                    disabled={busy}
                    className="bg-brand-gradient rounded-lg px-4 py-2 font-bold text-white shadow-sm"
                  >
                    Save Changes
                  </button>
                  {isAdmin && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => handleDelete(activeContact)}
                      className="inline-flex items-center gap-1 rounded-lg border border-[var(--status-danger)]/40 px-3 py-2 font-semibold text-[var(--status-danger)] hover:bg-[var(--status-danger)]/10"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Remove
                    </button>
                  )}
                </div>
              )}
            </form>

            <div className="mt-6 border-t border-[var(--border-hairline)] pt-5">
              <h3 className="font-display text-sm font-bold">Recent Orders</h3>
              {activeContact.recentOrders.length === 0 ? (
                <p className="mt-2 text-xs text-[var(--ink-slate)]">
                  No orders yet.
                </p>
              ) : (
                <div className="mt-3 divide-y divide-[var(--border-hairline)] text-xs">
                  {activeContact.recentOrders.map((o) => (
                    <div
                      key={o.orderNumber}
                      className="flex items-center justify-between py-2"
                    >
                      <span className="font-mono font-semibold">
                        {o.orderNumber}
                      </span>
                      <span className="capitalize text-[var(--ink-slate)]">
                        {o.status.replace("_", " ")}
                      </span>
                      <span className="font-mono font-bold">
                        {o.totalFormatted}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
