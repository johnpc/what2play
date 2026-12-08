"use client";

import { RequireAuth } from "@/components/RequireAuth";
import { AccountPanel } from "@/features/auth/AccountPanel";

export default function AccountPage() {
  return (
    <RequireAuth>
      <AccountPanel />
    </RequireAuth>
  );
}
