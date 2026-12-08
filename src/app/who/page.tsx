"use client";

import { RequireAccess } from "@/components/RequireAccess";
import { SharePanel } from "@/features/access/SharePanel";

export default function WhoPage() {
  return (
    <RequireAccess>
      <SharePanel />
    </RequireAccess>
  );
}
