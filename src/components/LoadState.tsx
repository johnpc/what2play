import type { ReactNode } from "react";

type Props = {
  isLoading: boolean;
  isError: boolean;
  isEmpty?: boolean;
  emptyTitle?: string;
  emptyHint?: ReactNode;
  onRetry?: () => void;
  children: ReactNode;
};

/** Every data screen has four outcomes; this renders all of them the same way. */
export function LoadState({ isLoading, isError, isEmpty, emptyTitle, emptyHint, onRetry, children }: Props) {
  if (isError)
    return (
      <div className="card flex items-center justify-between gap-4 p-5">
        <p className="text-danger">Couldn&apos;t load this. Check your connection.</p>
        {onRetry && (
          <button className="btn-ghost" onClick={onRetry}>
            Retry
          </button>
        )}
      </div>
    );
  if (isLoading)
    return (
      <div className="card animate-pulse p-5 text-muted" aria-busy="true">
        Loading…
      </div>
    );
  if (isEmpty)
    return (
      <div className="card p-8 text-center">
        <p className="text-lg font-semibold">{emptyTitle ?? "Nothing here yet"}</p>
        {emptyHint && <p className="mt-1 text-muted">{emptyHint}</p>}
      </div>
    );
  return <>{children}</>;
}
