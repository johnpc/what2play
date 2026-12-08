"use client";

import { RequireAuth } from "@/components/RequireAuth";
import { NewRoundForm } from "@/features/rounds/NewRoundForm";

export default function NewRoundPage() {
  return (
    <RequireAuth>
      <div className="flex flex-col gap-5">
        <div>
          <h1 className="text-3xl font-bold">Start a round</h1>
          <p className="text-muted">
            Pick the voting method you want to try this time, and which games are on the table.
          </p>
        </div>
        <NewRoundForm />
      </div>
    </RequireAuth>
  );
}
