import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@zkart/core/prisma";
import { ensureSeeded } from "@zkart/core/catalog-repo";
import { getCustomerSession } from "@/lib/customer-auth";

const AddressItemSchema = z.object({
  id: z.string(),
  label: z.string().min(1),
  recipient: z.string().min(1),
  line1: z.string().min(1),
  city: z.string().min(1),
  postalCode: z.string().min(1),
  country: z.string().min(1),
  isDefault: z.boolean(),
});

const PaymentMethodItemSchema = z.object({
  id: z.string(),
  brand: z.string().min(1),
  last4: z.string().min(2).max(16),
  expiry: z.string().min(2).max(16),
  label: z.string().min(1),
  isDefault: z.boolean(),
});

const PatchSettingsSchema = z.object({
  fullName: z.string().min(2).max(100).optional(),
  avatarUrl: z.string().max(400000).nullable().optional(),
  currentPassword: z.string().optional(),
  newPassword: z.string().min(6).max(128).optional(),
  addresses: z.array(AddressItemSchema).optional(),
  paymentMethods: z.array(PaymentMethodItemSchema).optional(),
});

function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${derived}`;
}

function verifyPassword(password: string, storedHash: string): boolean {
  const [salt, keyHex] = storedHash.split(":");
  if (!salt || !keyHex) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const keyBuf = Buffer.from(keyHex, "hex");
  if (derived.length !== keyBuf.length) return false;
  return crypto.timingSafeEqual(derived, keyBuf);
}

async function resolveActiveCustomerEmail(): Promise<string> {
  const session = await getCustomerSession();
  return session.email;
}

export async function GET() {
  await ensureSeeded();
  const email = await resolveActiveCustomerEmail();
  const user =
    (await prisma.user.findUnique({ where: { email } })) ??
    (await prisma.user.findUnique({
      where: { email: "alex.rivera@zkart.global" },
    }));

  if (!user) {
    return NextResponse.json({ error: "Customer not found" }, { status: 404 });
  }

  return NextResponse.json({
    id: user.id,
    email: user.email,
    fullName: user.fullName,
    avatarUrl: user.avatarUrl,
    preferredLocale: user.preferredLocale,
    preferredCurrency: user.preferredCurrency,
    hasPassword: Boolean(user.passwordHash),
    addresses: JSON.parse(user.addressesJson),
    paymentMethods: JSON.parse(user.paymentMethodsJson),
  });
}

export async function PATCH(request: Request) {
  await ensureSeeded();
  const email = await resolveActiveCustomerEmail();
  const user =
    (await prisma.user.findUnique({ where: { email } })) ??
    (await prisma.user.findUnique({
      where: { email: "alex.rivera@zkart.global" },
    }));

  if (!user) {
    return NextResponse.json({ error: "Customer not found" }, { status: 404 });
  }

  const body: unknown = await request.json();
  const parsed = PatchSettingsSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid settings payload" },
      { status: 400 },
    );
  }

  const updateData: {
    fullName?: string;
    avatarUrl?: string | null;
    passwordHash?: string;
    addressesJson?: string;
    paymentMethodsJson?: string;
  } = {};

  if (parsed.data.fullName !== undefined) {
    updateData.fullName = parsed.data.fullName.trim();
  }
  if (parsed.data.avatarUrl !== undefined) {
    updateData.avatarUrl = parsed.data.avatarUrl;
  }
  if (parsed.data.newPassword !== undefined) {
    if (user.passwordHash) {
      if (
        !parsed.data.currentPassword ||
        !verifyPassword(parsed.data.currentPassword, user.passwordHash)
      ) {
        return NextResponse.json(
          { error: "Current password does not match." },
          { status: 400 },
        );
      }
    }
    updateData.passwordHash = hashPassword(parsed.data.newPassword);
  }
  if (parsed.data.addresses !== undefined) {
    updateData.addressesJson = JSON.stringify(parsed.data.addresses);
  }
  if (parsed.data.paymentMethods !== undefined) {
    updateData.paymentMethodsJson = JSON.stringify(parsed.data.paymentMethods);
  }

  const updated = await prisma.user.update({
    where: { id: user.id },
    data: updateData,
  });

  return NextResponse.json({
    id: updated.id,
    email: updated.email,
    fullName: updated.fullName,
    avatarUrl: updated.avatarUrl,
    hasPassword: Boolean(updated.passwordHash),
    addresses: JSON.parse(updated.addressesJson),
    paymentMethods: JSON.parse(updated.paymentMethodsJson),
  });
}

export async function DELETE() {
  await ensureSeeded();
  const email = await resolveActiveCustomerEmail();
  const user =
    (await prisma.user.findUnique({ where: { email } })) ??
    (await prisma.user.findUnique({
      where: { email: "alex.rivera@zkart.global" },
    }));

  if (!user) {
    return NextResponse.json({ error: "Customer not found" }, { status: 404 });
  }

  await prisma.user.update({
    where: { id: user.id },
    data: { avatarUrl: null },
  });

  return NextResponse.json({ ok: true, avatarUrl: null });
}
