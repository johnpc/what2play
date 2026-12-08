"use client";

import { useState } from "react";
import { RequireAccess } from "@/components/RequireAccess";
import { SteamSearch } from "@/features/steam/SteamSearch";
import { useSteamDetails } from "@/features/steam/useSteam";
import { NominateForm } from "@/features/games/NominateForm";
import { useGames } from "@/features/games/useGames";

export default function NominatePage() {
  return (
    <RequireAccess>
      <Nominate />
    </RequireAccess>
  );
}

type Stage = { kind: "search" } | { kind: "steam"; appid: number } | { kind: "manual" };

function Nominate() {
  const [stage, setStage] = useState<Stage>({ kind: "search" });
  const { games } = useGames();
  const taken = new Set(games.map((g) => g.steam_appid).filter((id): id is number => id !== null));
  const appid = stage.kind === "steam" ? stage.appid : null;
  const details = useSteamDetails(appid);

  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-5">
      <div>
        <h1 className="text-3xl font-bold">Nominate a game</h1>
        <p className="text-muted">
          Anything goes, as long as four or more of us can play it. Co-op gets bonus affection.
        </p>
      </div>
      {stage.kind === "search" && (
        <>
          <SteamSearch onPick={(id) => setStage({ kind: "steam", appid: id })} disabledAppIds={taken} />
          <button className="self-start text-sm text-muted underline" onClick={() => setStage({ kind: "manual" })}>
            Not on Steam? Add it by hand
          </button>
        </>
      )}
      {stage.kind === "steam" && details.isPending && <p className="text-muted">Pulling details from Steam…</p>}
      {stage.kind === "steam" && details.isError && (
        <div className="card p-4">
          <p className="text-danger">{details.error.message}</p>
          <button className="btn-ghost mt-3" onClick={() => setStage({ kind: "manual" })}>
            Add it by hand instead
          </button>
        </div>
      )}
      {stage.kind === "steam" && details.data && (
        <NominateForm steam={details.data} onBack={() => setStage({ kind: "search" })} />
      )}
      {stage.kind === "manual" && <NominateForm steam={null} onBack={() => setStage({ kind: "search" })} />}
    </div>
  );
}
