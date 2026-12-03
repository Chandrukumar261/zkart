import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@zkart/core/prisma";
import { ensureSeeded } from "@zkart/core/catalog-repo";
import {
  ADMIN_COOKIE_NAME,
  ADMIN_ROLES,
  signAdminToken,
  type AdminRole,
} from "@/lib/admin-auth";

const LoginSchema = z.object({
  email: z.string().email(),
  passcode: z.string().min(4),
});

export async function POST(request: Request) {
  await ensureSeeded();

  const body: unknown = await request.json();
  const parsed = LoginSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Enter a valid staff email and passcode." },
      { status: 400 },
    );
  }

  const email = parsed.data.email.trim().toLowerCase();
  const expectedPasscode =
    process.env.ADMIN_STAFF_PASSCODE || "zkart-admin-2026";

  const user = await prisma.user.findUnique({ where: { email } });

  if (user && !ADMIN_ROLES.includes(user.role as AdminRole)) {
    await prisma.auditLog.create({
      data: {
        actorEmail: email,
        actorRole: user.role,
        action: "auth:blocked_customer_login",
        resource: "admin_portal",
        detail: "Blocked customer account attempt on Admin Portal login",
      },
    });
    return NextResponse.json(
      {
        error:
          "Customer accounts cannot log in to the Admin Portal. Please use the Customer Storefront site (port 3000).",
      },
      { status: 403 },
    );
  }

  if (!user || parsed.data.passcode !== expectedPasscode) {
    return NextResponse.json(
      { error: "Invalid staff credentials or unauthorized account." },
      { status: 401 },
    );
  }

  const role = user.role as AdminRole;
  const token = signAdminToken({
    email: user.email,
    role,
    exp: Date.now() + 1000 * 60 * 60 * 12,
  });

  await prisma.auditLog.create({
    data: {
      actorEmail: user.email,
      actorRole: role,
      action: "auth:admin_login",
      resource: "admin_portal",
      detail: `Staff signed in with role ${role}`,
    },
  });

  const response = NextResponse.json({
    ok: true,
    email: user.email,
    role,
  });

  response.cookies.set(ADMIN_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 12,
  });

  return response;
}
