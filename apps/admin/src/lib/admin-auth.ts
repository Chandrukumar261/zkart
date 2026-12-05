import crypto from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { NextResponse } from "next/server";
import { prisma } from "@zkart/core/prisma";
import { ensureSeeded } from "@zkart/core/catalog-repo";

export type AdminRole =
  | "org:admin"
  | "org:merchandiser"
  | "org:warehouse_ops"
  | "org:finance"
  | "org:support";

export type AdminPermission =
  | "analytics:read"
  | "products:read"
  | "products:write"
  | "products:archive"
  | "orders:read"
  | "orders:write"
  | "inventory:read"
  | "inventory:write"
  | "ledger:read"
  | "integrations:read"
  | "integrations:write"
  | "audit:read";

export const ADMIN_ROLES: AdminRole[] = [
  "org:admin",
  "org:merchandiser",
  "org:warehouse_ops",
  "org:finance",
  "org:support",
];

export const ROLE_PERMISSIONS: Record<AdminRole, AdminPermission[]> = {
  "org:admin": [
    "analytics:read",
    "products:read",
    "products:write",
    "products:archive",
    "orders:read",
    "orders:write",
    "inventory:read",
    "inventory:write",
    "ledger:read",
    "integrations:read",
    "integrations:write",
    "audit:read",
  ],
  "org:merchandiser": [
    "analytics:read",
    "products:read",
    "products:write",
    "products:archive",
  ],
  "org:warehouse_ops": [
    "analytics:read",
    "orders:read",
    "orders:write",
    "inventory:read",
    "inventory:write",
  ],
  "org:finance": [
    "analytics:read",
    "orders:read",
    "ledger:read",
    "integrations:read",
    "integrations:write",
    "audit:read",
  ],
  "org:support": ["analytics:read", "orders:read", "audit:read"],
};

export const ADMIN_COOKIE_NAME = "zkart_admin_session";

export interface AdminSession {
  userId: string;
  email: string;
  fullName: string;
  role: AdminRole;
  permissions: AdminPermission[];
  authProvider: "clerk" | "staff_session";
}

function getSigningSecret(): string {
  return (
    process.env.ADMIN_SESSION_SECRET ||
    process.env.CLERK_SECRET_KEY ||
    "zkart-local-admin-portal-isolated-signing-key"
  );
}

export function isClerkConfigured(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY &&
      process.env.CLERK_SECRET_KEY,
  );
}

export function signAdminToken(payload: {
  email: string;
  role: AdminRole;
  exp: number;
}): string {
  const encoded = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const sig = crypto
    .createHmac("sha256", getSigningSecret())
    .update(encoded)
    .digest("base64url");
  return `${encoded}.${sig}`;
}

export function verifyAdminToken(token: string): {
  email: string;
  role: AdminRole;
  exp: number;
} | null {
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  const expected = crypto
    .createHmac("sha256", getSigningSecret())
    .update(encoded)
    .digest("base64url");

  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expected);
  if (
    sigBuf.length !== expBuf.length ||
    !crypto.timingSafeEqual(sigBuf, expBuf)
  ) {
    return null;
  }

  try {
    const parsed = JSON.parse(
      Buffer.from(encoded, "base64url").toString("utf8"),
    ) as { email: string; role: AdminRole; exp: number };
    if (Date.now() > parsed.exp) return null;
    if (!ADMIN_ROLES.includes(parsed.role)) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function hasPermission(
  session: AdminSession,
  permission: AdminPermission,
): boolean {
  return session.permissions.includes(permission);
}

export async function getAdminSession(): Promise<
  | { state: "authenticated"; session: AdminSession }
  | { state: "unauthenticated" }
  | { state: "forbidden_customer"; email: string }
> {
  await ensureSeeded();

  if (isClerkConfigured()) {
    try {
      const { auth, currentUser } = await import("@clerk/nextjs/server");
      const authState = await auth();
      if (authState.userId) {
        const user = await currentUser();
        const email =
          user?.emailAddresses?.[0]?.emailAddress ?? "unknown@zkart.global";
        const orgRole = authState.orgRole as string | undefined;

        if (!orgRole || !ADMIN_ROLES.includes(orgRole as AdminRole)) {
          return { state: "forbidden_customer", email };
        }

        const role = orgRole as AdminRole;
        return {
          state: "authenticated",
          session: {
            userId: authState.userId,
            email,
            fullName:
              [user?.firstName, user?.lastName].filter(Boolean).join(" ") ||
              "Admin Staff",
            role,
            permissions: ROLE_PERMISSIONS[role],
            authProvider: "clerk",
          },
        };
      }
      return { state: "unauthenticated" };
    } catch {
      return { state: "unauthenticated" };
    }
  }

  const cookieStore = await cookies();
  const rawToken = cookieStore.get(ADMIN_COOKIE_NAME)?.value;
  if (!rawToken) {
    return { state: "unauthenticated" };
  }

  const verified = verifyAdminToken(rawToken);
  if (!verified) {
    return { state: "unauthenticated" };
  }

  const dbUser = await prisma.user.findUnique({
    where: { email: verified.email },
  });
  if (!dbUser || !ADMIN_ROLES.includes(dbUser.role as AdminRole)) {
    return { state: "forbidden_customer", email: verified.email };
  }

  const role = dbUser.role as AdminRole;
  return {
    state: "authenticated",
    session: {
      userId: dbUser.id,
      email: dbUser.email,
      fullName: dbUser.fullName,
      role,
      permissions: ROLE_PERMISSIONS[role],
      authProvider: "staff_session",
    },
  };
}

export async function requireAdminPage(
  requiredPermission?: AdminPermission,
): Promise<AdminSession> {
  const result = await getAdminSession();
  if (result.state === "unauthenticated") {
    redirect("/login");
  }
  if (result.state === "forbidden_customer") {
    redirect("/access-denied");
  }
  if (
    requiredPermission &&
    !hasPermission(result.session, requiredPermission)
  ) {
    redirect("/access-denied");
  }
  return result.session;
}

export async function requireAdminApi(
  requiredPermission?: AdminPermission,
): Promise<
  | { ok: true; session: AdminSession }
  | { ok: false; response: NextResponse }
> {
  const result = await getAdminSession();
  if (result.state === "unauthenticated") {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "Admin authentication required." },
        { status: 401 },
      ),
    };
  }
  if (result.state === "forbidden_customer") {
    return {
      ok: false,
      response: NextResponse.json(
        {
          error:
            "Customer accounts are strictly blocked from the Admin Portal.",
        },
        { status: 403 },
      ),
    };
  }
  if (
    requiredPermission &&
    !hasPermission(result.session, requiredPermission)
  ) {
    return {
      ok: false,
      response: NextResponse.json(
        {
          error: `Role ${result.session.role} lacks permission ${requiredPermission}.`,
        },
        { status: 403 },
      ),
    };
  }
  return { ok: true, session: result.session };
}
