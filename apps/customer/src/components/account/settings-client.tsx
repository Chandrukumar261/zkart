"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  Camera,
  Check,
  CreditCard,
  Eye,
  EyeOff,
  Globe,
  KeyRound,
  MapPin,
  Package,
  Palette,
  Trash2,
  User,
} from "lucide-react";
import { REGIONS, type LocaleCode } from "@zkart/core/i18n";
import { ThemeModeSwitcher } from "@zkart/core/theme-mode";
import { useCommerce } from "@/components/providers/commerce-provider";
import type { AddressItem } from "@/components/account/addresses-client";

export interface PaymentMethodItem {
  id: string;
  brand: string;
  last4: string;
  expiry: string;
  label: string;
  isDefault: boolean;
}

export interface OrderSummaryItem {
  id: string;
  orderNumber: string;
  status: string;
  displayTotalFormatted: string;
  carrier: string;
  trackingNumber: string;
  createdAt: string;
}

const PRESET_AVATARS = [
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 80 80'%3E%3Cdefs%3E%3ClinearGradient id='g1' x1='0' y1='0' x2='1' y2='1'%3E%3Cstop offset='0%25' stop-color='%232563eb'/%3E%3Cstop offset='100%25' stop-color='%237c3aed'/%3E%3C/linearGradient%3E%3C/defs%3E%3Crect width='80' height='80' rx='40' fill='url(%23g1)'/%3E%3Ccircle cx='40' cy='31' r='13' fill='%23fff' fill-opacity='.9'/%3E%3Cpath d='M18 67c3-13 13-19 22-19s19 6 22 19' fill='%23fff' fill-opacity='.9'/%3E%3C/svg%3E",
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 80 80'%3E%3Cdefs%3E%3ClinearGradient id='g2' x1='0' y1='0' x2='1' y2='1'%3E%3Cstop offset='0%25' stop-color='%23db2777'/%3E%3Cstop offset='100%25' stop-color='%234f46e5'/%3E%3C/linearGradient%3E%3C/defs%3E%3Crect width='80' height='80' rx='40' fill='url(%23g2)'/%3E%3Ccircle cx='40' cy='31' r='13' fill='%23fff' fill-opacity='.92'/%3E%3Cpath d='M18 67c3-13 13-19 22-19s19 6 22 19' fill='%23fff' fill-opacity='.92'/%3E%3C/svg%3E",
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 80 80'%3E%3Cdefs%3E%3ClinearGradient id='g3' x1='0' y1='0' x2='1' y2='1'%3E%3Cstop offset='0%25' stop-color='%230d9488'/%3E%3Cstop offset='100%25' stop-color='%232563eb'/%3E%3C/linearGradient%3E%3C/defs%3E%3Crect width='80' height='80' rx='40' fill='url(%23g3)'/%3E%3Ccircle cx='40' cy='31' r='13' fill='%23fff' fill-opacity='.92'/%3E%3Cpath d='M18 67c3-13 13-19 22-19s19 6 22 19' fill='%23fff' fill-opacity='.92'/%3E%3C/svg%3E",
];

export function SettingsClient({
  initialName,
  email,
  initialAvatarUrl,
  initialHasPassword,
  initialAddresses,
  initialPayments,
  recentOrders,
}: {
  initialName: string;
  email: string;
  initialAvatarUrl: string | null;
  initialHasPassword: boolean;
  initialAddresses: AddressItem[];
  initialPayments: PaymentMethodItem[];
  recentOrders: OrderSummaryItem[];
}) {
  const { locale, region, setLocale } = useCommerce();
  const [fullName, setFullName] = useState(initialName);
  const [avatarUrl, setAvatarUrl] = useState<string | null>(initialAvatarUrl);
  const [hasPassword, setHasPassword] = useState(initialHasPassword);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPass, setShowPass] = useState(false);

  const [addresses, setAddresses] = useState<AddressItem[]>(initialAddresses);
  const [addrLabel, setAddrLabel] = useState("");
  const [addrLine1, setAddrLine1] = useState("");
  const [addrCity, setAddrCity] = useState("");
  const [addrPostal, setAddrPostal] = useState("");
  const [addrCountry, setAddrCountry] = useState("United States");

  const [payments, setPayments] = useState<PaymentMethodItem[]>(initialPayments);
  const [pmBrand, setPmBrand] = useState("Visa");
  const [pmLast4, setPmLast4] = useState("");
  const [pmExpiry, setPmExpiry] = useState("10/29");
  const [pmLabel, setPmLabel] = useState("");

  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const notifyHeader = () => {
    window.dispatchEvent(new Event("zkart_profile_updated"));
  };

  const patchSettings = async (
    payload: Record<string, unknown>,
    successText: string,
  ) => {
    setSaving(true);
    setStatusMsg(null);
    setErrorMsg(null);
    try {
      const res = await fetch("/api/account/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = (await res.json()) as {
        error?: string;
        fullName?: string;
        avatarUrl?: string | null;
        hasPassword?: boolean;
        addresses?: AddressItem[];
        paymentMethods?: PaymentMethodItem[];
      };
      if (!res.ok) {
        setErrorMsg(data.error ?? "Unable to save settings.");
        return false;
      }
      if (data.fullName) setFullName(data.fullName);
      if (data.avatarUrl !== undefined) setAvatarUrl(data.avatarUrl);
      if (data.hasPassword !== undefined) setHasPassword(data.hasPassword);
      if (data.addresses) setAddresses(data.addresses);
      if (data.paymentMethods) setPayments(data.paymentMethods);
      setStatusMsg(successText);
      notifyHeader();
      return true;
    } catch {
      setErrorMsg("Network error while saving settings.");
      return false;
    } finally {
      setSaving(false);
    }
  };

  const handleAvatarUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 280 * 1024) {
      setErrorMsg("Please choose an image smaller than 280 KB.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        patchSettings({ avatarUrl: reader.result }, "Profile avatar updated.");
      }
    };
    reader.readAsDataURL(file);
  };

  const handleRemoveAvatar = async () => {
    setSaving(true);
    setStatusMsg(null);
    setErrorMsg(null);
    try {
      const res = await fetch("/api/account/settings", { method: "DELETE" });
      if (res.ok) {
        setAvatarUrl(null);
        setStatusMsg("Profile avatar removed.");
        notifyHeader();
      }
    } finally {
      setSaving(false);
    }
  };

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword.length < 6) {
      setErrorMsg("New password must be at least 6 characters.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setErrorMsg("New password and confirmation do not match.");
      return;
    }
    const ok = await patchSettings(
      {
        ...(hasPassword ? { currentPassword } : {}),
        newPassword,
      },
      "Password updated securely.",
    );
    if (ok) {
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    }
  };

  const handleAddAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    const next: AddressItem[] = [
      ...addresses,
      {
        id: `addr_${Date.now()}`,
        label: addrLabel || addrCity,
        recipient: fullName,
        line1: addrLine1,
        city: addrCity,
        postalCode: addrPostal,
        country: addrCountry,
        isDefault: addresses.length === 0,
      },
    ];
    const ok = await patchSettings({ addresses: next }, "Delivery address added.");
    if (ok) {
      setAddrLabel("");
      setAddrLine1("");
      setAddrCity("");
      setAddrPostal("");
    }
  };

  const handleAddPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    const next: PaymentMethodItem[] = [
      ...payments,
      {
        id: `pm_${Date.now()}`,
        brand: pmBrand,
        last4: pmLast4.trim() || "8888",
        expiry: pmExpiry.trim() || "10/29",
        label: pmLabel.trim() || `${pmBrand} Personal`,
        isDefault: payments.length === 0,
      },
    ];
    const ok = await patchSettings(
      { paymentMethods: next },
      "Payment method saved.",
    );
    if (ok) {
      setPmLast4("");
      setPmLabel("");
    }
  };

  const initials = fullName
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join("");

  return (
    <div className="space-y-8">
      {(statusMsg || errorMsg) && (
        <div
          role="status"
          className={`flex items-center gap-2 rounded-xl border px-4 py-3 text-xs font-medium ${
            errorMsg
              ? "border-[var(--status-danger)]/40 bg-[var(--status-danger)]/10 text-[var(--status-danger)]"
              : "border-[var(--status-success)]/40 bg-[var(--status-success)]/10 text-[var(--status-success)]"
          }`}
        >
          <Check className="h-4 w-4 shrink-0" />
          <span>{errorMsg ?? statusMsg}</span>
        </div>
      )}

      {/* 0. Appearance & Language Preferences */}
      <section className="bg-card-gradient rounded-xl border border-[var(--border-hairline)] p-6 shadow-sm">
        <h2 className="flex items-center gap-2 font-display text-lg font-bold">
          <Palette className="h-4 w-4 text-[var(--accent-violet)]" />
          Display Mode, Language &amp; Currency
        </h2>
        <p className="mt-1 text-xs text-[var(--ink-slate)]">
          Customize your light/dark interface theme and preferred storefront language, currency, and fulfillment hub.
        </p>

        <div className="mt-5 grid gap-5 sm:grid-cols-2">
          <div className="space-y-2 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-card)]/70 p-4">
            <p className="text-xs font-bold uppercase tracking-wider text-[var(--ink-slate)]">
              Appearance Mode
            </p>
            <ThemeModeSwitcher />
            <p className="text-[11px] text-[var(--ink-slate)]">
              Switch seamlessly between Light, Dark, or System Auto mode.
            </p>
          </div>

          <div className="space-y-2 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-card)]/70 p-4">
            <label className="block space-y-2">
              <span className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[var(--ink-slate)]">
                <Globe className="h-3.5 w-3.5 text-[var(--accent-cobalt)]" />
                Language &amp; Region
              </span>
              <select
                value={locale}
                onChange={(e) => setLocale(e.target.value as LocaleCode)}
                aria-label="Select storefront language and currency"
                className="w-full rounded-md border border-[var(--border-hairline)] bg-[var(--surface-card)] px-3 py-2 text-xs font-semibold text-[var(--ink-carbon)] focus:border-[var(--accent-cobalt)] focus:outline-none"
              >
                {Object.values(REGIONS).map((entry) => (
                  <option key={entry.locale} value={entry.locale}>
                    {entry.label} · {entry.currency}
                  </option>
                ))}
              </select>
            </label>
            <p className="text-[11px] text-[var(--ink-slate)]">
              Active hub: <strong className="text-[var(--ink-carbon)]">{region.defaultHub}</strong> · {region.taxLabel}
            </p>
          </div>
        </div>
      </section>

      {/* 1. Profile & Avatar */}
      <section className="bg-card-gradient rounded-xl border border-[var(--border-hairline)] p-6 shadow-sm">
        <h2 className="flex items-center gap-2 font-display text-lg font-bold">
          <User className="h-4 w-4 text-[var(--accent-cobalt)]" />
          Profile Identity & Avatar
        </h2>

        <div className="mt-5 flex flex-wrap items-center gap-6">
          {avatarUrl ? (
            <Image
              src={avatarUrl}
              alt={fullName}
              width={80}
              height={80}
              unoptimized
              className="h-20 w-20 rounded-full border-2 border-[var(--accent-cobalt)] object-cover shadow-md"
            />
          ) : (
            <div className="bg-brand-gradient flex h-20 w-20 items-center justify-center rounded-full text-xl font-bold text-white shadow-md">
              {initials || "ZK"}
            </div>
          )}

          <div className="space-y-3 text-xs">
            <div className="flex flex-wrap items-center gap-2">
              <label className="bg-brand-gradient inline-flex cursor-pointer items-center gap-1.5 rounded-md px-3.5 py-2 font-medium text-white shadow-sm hover:opacity-95">
                <Camera className="h-3.5 w-3.5" />
                Upload avatar
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleAvatarUpload}
                  className="sr-only"
                />
              </label>

              {avatarUrl && (
                <button
                  type="button"
                  disabled={saving}
                  onClick={handleRemoveAvatar}
                  className="inline-flex items-center gap-1.5 rounded-md border border-[var(--status-danger)]/40 px-3 py-2 font-medium text-[var(--status-danger)] hover:bg-[var(--status-danger)]/10"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Remove avatar
                </button>
              )}
            </div>

            <div className="flex items-center gap-2">
              <span className="text-[var(--ink-slate)]">Studio presets:</span>
              {PRESET_AVATARS.map((preset, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() =>
                    patchSettings({ avatarUrl: preset }, "Studio avatar applied.")
                  }
                  className="rounded-full border border-[var(--border-hairline)] p-0.5 hover:border-[var(--accent-cobalt)]"
                  title={`Apply preset avatar ${idx + 1}`}
                >
                  <Image
                    src={preset}
                    alt={`Preset ${idx + 1}`}
                    width={24}
                    height={24}
                    unoptimized
                    className="h-6 w-6 rounded-full"
                  />
                </button>
              ))}
            </div>
          </div>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            patchSettings({ fullName }, "Display name updated.");
          }}
          className="mt-6 grid gap-4 border-t border-[var(--border-hairline)] pt-5 sm:grid-cols-2 text-xs"
        >
          <label className="space-y-1">
            <span className="font-medium">Full name</span>
            <input
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="w-full rounded-md border border-[var(--border-hairline)] bg-[var(--surface-card)] px-3 py-2 text-sm"
            />
          </label>
          <label className="space-y-1">
            <span className="font-medium">Account email</span>
            <input
              disabled
              value={email}
              className="w-full rounded-md border border-[var(--border-hairline)] bg-[var(--surface-stone)] px-3 py-2 text-sm opacity-75"
            />
          </label>
          <div className="sm:col-span-2">
            <button
              type="submit"
              disabled={saving}
              className="bg-brand-gradient rounded-md px-4 py-2 font-semibold text-white hover:opacity-95 disabled:opacity-60"
            >
              Save profile name
            </button>
          </div>
        </form>
      </section>

      {/* 2. Password & Security */}
      <section className="bg-card-gradient rounded-xl border border-[var(--border-hairline)] p-6 shadow-sm">
        <h2 className="flex items-center gap-2 font-display text-lg font-bold">
          <KeyRound className="h-4 w-4 text-[var(--accent-violet)]" />
          Password & Security
        </h2>
        <p className="mt-1 text-xs text-[var(--ink-slate)]">
          {hasPassword
            ? "A password is set on your account. Enter your current password to change it."
            : "No local password set yet — create one below."}
        </p>

        <form
          onSubmit={handlePasswordSubmit}
          className="mt-4 grid gap-3 sm:grid-cols-3 text-xs"
        >
          {hasPassword && (
            <label className="space-y-1">
              <span className="font-medium">Current password</span>
              <input
                required
                type={showPass ? "text" : "password"}
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                className="w-full rounded-md border border-[var(--border-hairline)] bg-[var(--surface-card)] px-3 py-2 text-sm"
              />
            </label>
          )}
          <label className="space-y-1">
            <span className="font-medium">New password</span>
            <input
              required
              minLength={6}
              type={showPass ? "text" : "password"}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="w-full rounded-md border border-[var(--border-hairline)] bg-[var(--surface-card)] px-3 py-2 text-sm"
            />
          </label>
          <label className="space-y-1">
            <span className="font-medium">Confirm password</span>
            <input
              required
              minLength={6}
              type={showPass ? "text" : "password"}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="w-full rounded-md border border-[var(--border-hairline)] bg-[var(--surface-card)] px-3 py-2 text-sm"
            />
          </label>
          <div className="flex flex-wrap items-center gap-3 sm:col-span-3">
            <button
              type="submit"
              disabled={saving}
              className="rounded-md bg-[var(--ink-carbon)] px-4 py-2 font-medium text-[var(--canvas-porcelain)]"
            >
              Update password
            </button>
            <button
              type="button"
              onClick={() => setShowPass((v) => !v)}
              className="inline-flex items-center gap-1.5 text-[var(--ink-slate)] hover:text-[var(--ink-carbon)]"
            >
              {showPass ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
              {showPass ? "Hide passwords" : "Show passwords"}
            </button>
          </div>
        </form>
      </section>

      {/* 3. Addresses */}
      <section className="bg-card-gradient rounded-xl border border-[var(--border-hairline)] p-6 shadow-sm">
        <div className="flex items-center justify-between">
          <h2 className="flex items-center gap-2 font-display text-lg font-bold">
            <MapPin className="h-4 w-4 text-[var(--accent-cobalt)]" />
            Delivery Addresses ({addresses.length})
          </h2>
          <Link
            href="/account/addresses"
            className="text-xs font-medium text-[var(--accent-cobalt)] hover:underline"
          >
            Open full address book
          </Link>
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-2 text-xs">
          {addresses.map((addr) => (
            <div
              key={addr.id}
              className="flex flex-col justify-between rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-card)] p-3.5"
            >
              <div>
                <div className="flex items-center justify-between">
                  <strong className="text-[var(--ink-carbon)]">{addr.label}</strong>
                  {addr.isDefault && (
                    <span className="bg-brand-gradient rounded-full px-2 py-0.5 text-[10px] font-semibold text-white">
                      Default
                    </span>
                  )}
                </div>
                <p className="mt-1 text-[var(--ink-slate)]">
                  {addr.line1}, {addr.city} {addr.postalCode} · {addr.country}
                </p>
              </div>
              <div className="mt-3 flex items-center gap-3">
                {!addr.isDefault && (
                  <button
                    type="button"
                    onClick={() =>
                      patchSettings(
                        {
                          addresses: addresses.map((a) => ({
                            ...a,
                            isDefault: a.id === addr.id,
                          })),
                        },
                        `Default address set to ${addr.label}.`,
                      )
                    }
                    className="font-medium text-[var(--accent-cobalt)] hover:underline"
                  >
                    Set default
                  </button>
                )}
                <button
                  type="button"
                  onClick={() =>
                    patchSettings(
                      { addresses: addresses.filter((a) => a.id !== addr.id) },
                      "Address removed.",
                    )
                  }
                  className="text-[var(--status-danger)] hover:underline"
                >
                  Remove
                </button>
              </div>
            </div>
          ))}
        </div>

        <form onSubmit={handleAddAddress} className="mt-4 grid gap-2.5 sm:grid-cols-3 text-xs">
          <input
            required
            placeholder="Label (e.g. Tokyo Studio)"
            value={addrLabel}
            onChange={(e) => setAddrLabel(e.target.value)}
            className="rounded border border-[var(--border-hairline)] px-3 py-2"
          />
          <input
            required
            placeholder="Street address"
            value={addrLine1}
            onChange={(e) => setAddrLine1(e.target.value)}
            className="rounded border border-[var(--border-hairline)] px-3 py-2 sm:col-span-2"
          />
          <input
            required
            placeholder="City"
            value={addrCity}
            onChange={(e) => setAddrCity(e.target.value)}
            className="rounded border border-[var(--border-hairline)] px-3 py-2"
          />
          <input
            required
            placeholder="Postal code"
            value={addrPostal}
            onChange={(e) => setAddrPostal(e.target.value)}
            className="rounded border border-[var(--border-hairline)] px-3 py-2"
          />
          <input
            required
            placeholder="Country"
            value={addrCountry}
            onChange={(e) => setAddrCountry(e.target.value)}
            className="rounded border border-[var(--border-hairline)] px-3 py-2"
          />
          <div className="sm:col-span-3">
            <button
              type="submit"
              disabled={saving}
              className="rounded-md border border-[var(--border-hairline)] bg-[var(--surface-card)] px-4 py-2 font-medium hover:bg-[var(--surface-stone)]"
            >
              Add address
            </button>
          </div>
        </form>
      </section>

      {/* 4. Payment Methods */}
      <section className="bg-card-gradient rounded-xl border border-[var(--border-hairline)] p-6 shadow-sm">
        <h2 className="flex items-center gap-2 font-display text-lg font-bold">
          <CreditCard className="h-4 w-4 text-[var(--accent-violet)]" />
          Payment Methods ({payments.length})
        </h2>

        <div className="mt-4 grid gap-3 sm:grid-cols-2 text-xs">
          {payments.map((pm) => (
            <div
              key={pm.id}
              className="flex items-center justify-between rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-card)] p-3.5"
            >
              <div>
                <p className="font-semibold">
                  {pm.brand} •••• {pm.last4}{" "}
                  {pm.isDefault && (
                    <span className="bg-brand-gradient ml-1.5 rounded-full px-2 py-0.5 text-[10px] text-white">
                      Default
                    </span>
                  )}
                </p>
                <p className="text-[var(--ink-slate)]">
                  {pm.label} · Exp {pm.expiry}
                </p>
              </div>
              <div className="flex items-center gap-2.5">
                {!pm.isDefault && (
                  <button
                    type="button"
                    onClick={() =>
                      patchSettings(
                        {
                          paymentMethods: payments.map((p) => ({
                            ...p,
                            isDefault: p.id === pm.id,
                          })),
                        },
                        `Default payment set to ${pm.brand} ${pm.last4}.`,
                      )
                    }
                    className="font-medium text-[var(--accent-cobalt)] hover:underline"
                  >
                    Default
                  </button>
                )}
                <button
                  type="button"
                  onClick={() =>
                    patchSettings(
                      {
                        paymentMethods: payments.filter((p) => p.id !== pm.id),
                      },
                      "Payment method removed.",
                    )
                  }
                  className="text-[var(--status-danger)] hover:underline"
                >
                  Remove
                </button>
              </div>
            </div>
          ))}
        </div>

        <form onSubmit={handleAddPayment} className="mt-4 grid gap-2.5 sm:grid-cols-4 text-xs">
          <select
            value={pmBrand}
            onChange={(e) => setPmBrand(e.target.value)}
            className="rounded border border-[var(--border-hairline)] bg-[var(--surface-card)] px-3 py-2"
          >
            <option value="Visa">Visa Card</option>
            <option value="Mastercard">Mastercard</option>
            <option value="RuPay">RuPay Card</option>
            <option value="Amex">American Express</option>
            <option value="UPI">UPI Payment</option>
            <option value="COD">Cash on Delivery</option>
          </select>
          <input
            required
            maxLength={16}
            placeholder="Last 4 digits / UPI ID"
            value={pmLast4}
            onChange={(e) => setPmLast4(e.target.value)}
            className="rounded border border-[var(--border-hairline)] px-3 py-2 font-mono"
          />
          <input
            required
            placeholder="Expiry (MM/YY)"
            value={pmExpiry}
            onChange={(e) => setPmExpiry(e.target.value)}
            className="rounded border border-[var(--border-hairline)] px-3 py-2 font-mono"
          />
          <input
            placeholder="Nickname (Personal)"
            value={pmLabel}
            onChange={(e) => setPmLabel(e.target.value)}
            className="rounded border border-[var(--border-hairline)] px-3 py-2"
          />
          <div className="sm:col-span-4">
            <button
              type="submit"
              disabled={saving}
              className="rounded-md border border-[var(--border-hairline)] bg-[var(--surface-card)] px-4 py-2 font-medium hover:bg-[var(--surface-stone)]"
            >
              Add payment method
            </button>
          </div>
        </form>
      </section>

      {/* 5. Manage Orders */}
      <section className="bg-card-gradient rounded-xl border border-[var(--border-hairline)] p-6 shadow-sm">
        <div className="flex items-center justify-between">
          <h2 className="flex items-center gap-2 font-display text-lg font-bold">
            <Package className="h-4 w-4 text-[var(--accent-cobalt)]" />
            Manage Orders ({recentOrders.length})
          </h2>
          <div className="flex items-center gap-3 text-xs">
            <Link
              href="/account/orders"
              className="font-semibold text-[var(--accent-cobalt)] hover:underline"
            >
              All orders & invoices
            </Link>
            <Link
              href="/account/returns"
              className="font-medium text-[var(--ink-slate)] hover:text-[var(--ink-carbon)]"
            >
              Start return
            </Link>
          </div>
        </div>

        <div className="mt-4 divide-y divide-[var(--border-hairline)]">
          {recentOrders.map((ord) => (
            <div
              key={ord.id}
              className="flex flex-wrap items-center justify-between gap-3 py-3 text-xs"
            >
              <div>
                <p className="font-mono font-semibold text-[var(--ink-carbon)]">
                  {ord.orderNumber}
                </p>
                <p className="text-[var(--ink-slate)]">
                  {ord.carrier} · Tracking {ord.trackingNumber}
                </p>
              </div>
              <div className="flex items-center gap-3">
                <span className="rounded-full bg-[var(--surface-stone)] px-2.5 py-0.5 font-medium capitalize">
                  {ord.status.replace("_", " ")}
                </span>
                <span className="tabular-nums font-bold">
                  {ord.displayTotalFormatted}
                </span>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
