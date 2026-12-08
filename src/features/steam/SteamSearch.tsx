"use client";

import Image from "next/image";
import { useState } from "react";
import { useSteamSearch } from "./useSteam";
import { formatPrice } from "@/lib/steam";
import { useDebounced } from "@/lib/useDebounced";

type Props = { onPick: (appid: number) => void; disabledAppIds: Set<number> };

export function SteamSearch({ onPick, disabledAppIds }: Props) {
  const [term, setTerm] = useState("");
  const debounced = useDebounced(term, 300);
  const search = useSteamSearch(debounced);

  return (
    <div className="flex flex-col gap-3">
      <input
        className="input text-lg"
        placeholder="Search Steam… e.g. Overcooked, Deep Rock Galactic"
        value={term}
        onChange={(e) => setTerm(e.target.value)}
        autoFocus
      />
      {search.isError && <p className="text-sm text-danger">{search.error.message}</p>}
      {search.isFetching && <p className="text-sm text-muted">Searching…</p>}
      {search.data && search.data.length === 0 && debounced.length >= 2 && (
        <p className="text-sm text-muted">Nothing on Steam matches that. Try another spelling.</p>
      )}
      <ul className="flex flex-col divide-y divide-line overflow-hidden rounded-xl border border-line">
        {(search.data ?? []).map((hit) => {
          const taken = disabledAppIds.has(hit.appid);
          return (
            <li key={hit.appid}>
              <button
                className="flex w-full items-center gap-3 p-2 text-left hover:bg-panel-2 disabled:opacity-50"
                disabled={taken}
                onClick={() => onPick(hit.appid)}
              >
                {hit.tinyImage ? (
                  <Image src={hit.tinyImage} alt="" width={92} height={35} className="rounded" unoptimized />
                ) : (
                  <div className="h-[35px] w-[92px] rounded bg-panel-2" />
                )}
                <span className="flex-1 font-medium">{hit.name}</span>
                <span className="text-sm text-muted">
                  {taken ? "already nominated" : formatPrice(hit.priceCents, hit.currency, hit.priceCents === 0)}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
