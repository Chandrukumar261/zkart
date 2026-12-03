"use client";

import { useState } from "react";
import { CreditCard, Trash2 } from "lucide-react";

export interface AddressItem {
  id: string;
  label: string;
  recipient: string;
  line1: string;
  city: string;
  postalCode: string;
  country: string;
  isDefault: boolean;
}

export function AddressesClient({
  initialAddresses,
}: {
  initialAddresses: AddressItem[];
}) {
  const [addresses, setAddresses] = useState(initialAddresses);
  const [label, setLabel] = useState("");
  const [recipient, setRecipient] = useState("Alex Rivera");
  const [line1, setLine1] = useState("");
  const [city, setCity] = useState("");
  const [postalCode, setPostalCode] = useState("");
  const [country, setCountry] = useState("United Kingdom");
  const [saving, setSaving] = useState(false);

  const persistAddresses = async (next: AddressItem[]) => {
    setSaving(true);
    try {
      const res = await fetch("/api/account/addresses", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ addresses: next }),
      });
      if (res.ok) {
        setAddresses(next);
      }
    } finally {
      setSaving(false);
    }
  };

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    const next: AddressItem[] = [
      ...addresses,
      {
        id: `addr_${Date.now()}`,
        label: label || city,
        recipient,
        line1,
        city,
        postalCode,
        country,
        isDefault: addresses.length === 0,
      },
    ];
    await persistAddresses(next);
    setLabel("");
    setLine1("");
    setCity("");
    setPostalCode("");
  };

  const handleDelete = async (id: string) => {
    await persistAddresses(addresses.filter((a) => a.id !== id));
  };

  return (
    <div className="space-y-8">
      <section className="grid gap-4 sm:grid-cols-2">
        {addresses.map((addr) => (
          <div
            key={addr.id}
            className="flex flex-col justify-between rounded-lg border border-[var(--border-hairline)] bg-white p-4 text-xs"
          >
            <div>
              <div className="flex items-center justify-between">
                <span className="font-semibold text-[var(--ink-carbon)]">
                  {addr.label}
                </span>
                {addr.isDefault && (
                  <span className="rounded bg-[var(--surface-stone)] px-2 py-0.5 text-[11px] font-medium">
                    Default
                  </span>
                )}
              </div>
              <p className="mt-2 text-[var(--ink-slate)]">{addr.recipient}</p>
              <p className="text-[var(--ink-slate)]">{addr.line1}</p>
              <p className="text-[var(--ink-slate)]">
                {addr.city} {addr.postalCode} · {addr.country}
              </p>
            </div>
            <button
              type="button"
              onClick={() => handleDelete(addr.id)}
              className="mt-4 inline-flex w-fit items-center gap-1 text-[var(--status-danger)] hover:underline"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Remove address
            </button>
          </div>
        ))}
      </section>

      <form
        onSubmit={handleAdd}
        className="space-y-4 rounded-lg border border-[var(--border-hairline)] bg-white p-5"
      >
        <h2 className="font-display text-lg font-semibold">
          Add International Address
        </h2>
        <div className="grid gap-3 sm:grid-cols-2">
          <input
            required
            placeholder="Label (e.g. London Office)"
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            className="rounded-md border border-[var(--border-hairline)] px-3 py-2 text-xs"
          />
          <input
            required
            placeholder="Recipient name"
            value={recipient}
            onChange={(e) => setRecipient(e.target.value)}
            className="rounded-md border border-[var(--border-hairline)] px-3 py-2 text-xs"
          />
          <input
            required
            placeholder="Street line"
            value={line1}
            onChange={(e) => setLine1(e.target.value)}
            className="rounded-md border border-[var(--border-hairline)] px-3 py-2 text-xs sm:col-span-2"
          />
          <input
            required
            placeholder="City"
            value={city}
            onChange={(e) => setCity(e.target.value)}
            className="rounded-md border border-[var(--border-hairline)] px-3 py-2 text-xs"
          />
          <input
            required
            placeholder="Postal code"
            value={postalCode}
            onChange={(e) => setPostalCode(e.target.value)}
            className="rounded-md border border-[var(--border-hairline)] px-3 py-2 text-xs"
          />
          <input
            required
            placeholder="Country"
            value={country}
            onChange={(e) => setCountry(e.target.value)}
            className="rounded-md border border-[var(--border-hairline)] px-3 py-2 text-xs sm:col-span-2"
          />
        </div>
        <button
          type="submit"
          disabled={saving}
          className="rounded-md bg-[var(--ink-carbon)] px-4 py-2 text-xs font-medium text-[var(--canvas-porcelain)]"
        >
          {saving ? "Saving…" : "Save address"}
        </button>
      </form>

      <section className="rounded-lg border border-[var(--border-hairline)] bg-white p-5 text-xs">
        <h2 className="flex items-center gap-2 font-display text-base font-semibold">
          <CreditCard className="h-4 w-4 text-[var(--accent-cobalt)]" />
          Tokenized Payment Methods (PCI-SAQ-A Vault)
        </h2>
        <p className="mt-1 text-[var(--ink-slate)]">
          Stored securely on Stripe Customer Vault (`privateMetadata.stripeCustomerId`) — no raw PAN data touches Zkart servers.
        </p>
        <div className="mt-3 flex flex-wrap gap-3">
          <div className="rounded border border-[var(--border-hairline)] px-3 py-2">
            Visa •••• 4242 · Expires 09/28
          </div>
          <div className="rounded border border-[var(--border-hairline)] px-3 py-2">
            Apple Pay / Link Verified
          </div>
        </div>
      </section>
    </div>
  );
}
