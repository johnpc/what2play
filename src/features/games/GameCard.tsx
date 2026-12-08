import Image from "next/image";
import type { ReactNode } from "react";
import type { GameRow } from "@/lib/database.types";
import { formatPrice } from "@/lib/steam";

type Props = {
  game: GameRow;
  nominatorName?: string;
  footer?: ReactNode;
  selected?: boolean;
  onClick?: () => void;
  compact?: boolean;
};

export function GameCard({ game, nominatorName, footer, selected, onClick, compact }: Props) {
  const price = formatPrice(game.price_cents, game.price_currency, game.is_free);
  const Wrapper = onClick ? "button" : "div";
  return (
    <Wrapper
      onClick={onClick}
      className={`card flex w-full flex-col overflow-hidden text-left transition ${
        onClick ? "hover:border-muted" : ""
      } ${selected ? "ring-2 ring-accent" : ""}`}
    >
      {game.header_image && !compact && (
        <div className="relative aspect-[460/215] w-full bg-panel-2">
          <Image
            src={game.header_image}
            alt=""
            fill
            sizes="(max-width: 768px) 100vw, 33vw"
            className="object-cover"
            unoptimized
          />
        </div>
      )}
      <div className="flex flex-1 flex-col gap-2 p-4">
        <div className="flex items-start justify-between gap-3">
          <h3 className="font-semibold leading-tight">{game.title}</h3>
          {price && (
            <span className={`shrink-0 text-sm ${game.discount_pct > 0 ? "text-accent" : "text-muted"}`}>
              {price}
              {game.discount_pct > 0 && ` (-${game.discount_pct}%)`}
            </span>
          )}
        </div>
        {!compact && game.short_description && (
          <p className="line-clamp-3 text-sm text-muted">{game.short_description}</p>
        )}
        <div className="flex flex-wrap gap-1.5">
          <span className="chip">{game.max_players}+ players</span>
          {game.coop && <span className="chip border-accent/40 text-accent">co-op</span>}
          {game.online_coop && <span className="chip">online</span>}
          {game.genres.slice(0, 2).map((g) => (
            <span key={g} className="chip">
              {g}
            </span>
          ))}
        </div>
        {game.note && <p className="text-sm italic text-fg/80">&ldquo;{game.note}&rdquo;</p>}
        <div className="mt-auto flex items-center justify-between pt-1 text-xs text-muted">
          <span>{nominatorName ? `nominated by ${nominatorName}` : ""}</span>
          {game.store_url && (
            <a
              href={game.store_url}
              target="_blank"
              rel="noreferrer"
              className="underline hover:text-fg"
              onClick={(e) => e.stopPropagation()}
            >
              Steam ↗
            </a>
          )}
        </div>
        {footer}
      </div>
    </Wrapper>
  );
}
