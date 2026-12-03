export interface CustomerSessionContext {
  userId: string;
  clerkUserId: string | null;
  email: string;
  fullName: string;
  isClerkActive: boolean;
}

export function isClerkConfigured(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY &&
      process.env.CLERK_SECRET_KEY,
  );
}

export async function getCustomerSession(): Promise<CustomerSessionContext> {
  const clerkEnabled = isClerkConfigured();

  if (clerkEnabled) {
    try {
      const { auth, currentUser } = await import("@clerk/nextjs/server");
      const authState = await auth();
      if (authState.userId) {
        const user = await currentUser();
        return {
          userId: authState.userId,
          clerkUserId: authState.userId,
          email:
            user?.emailAddresses?.[0]?.emailAddress ?? "shopper@zkart.global",
          fullName:
            [user?.firstName, user?.lastName].filter(Boolean).join(" ") ||
            "Zkart Shopper",
          isClerkActive: true,
        };
      }
    } catch {
      // Fallback to demo shopper
    }
  }

  return {
    userId: "usr_demo_global_01",
    clerkUserId: null,
    email: "alex.rivera@zkart.global",
    fullName: "Alex Rivera",
    isClerkActive: clerkEnabled,
  };
}
