"use client";

import type { ReactNode } from "react";
import { ClerkProvider } from "@clerk/nextjs";

export function AuthWrapper({
  children,
  publishableKey,
}: {
  children: ReactNode;
  publishableKey?: string;
}) {
  if (publishableKey && publishableKey.trim().length > 0) {
    return (
      <ClerkProvider publishableKey={publishableKey}>{children}</ClerkProvider>
    );
  }
  return <>{children}</>;
}
