"use client";

import { useEffect, useSyncExternalStore, type ReactNode } from "react";

type Toast = { id: number; message: string };
type Listener = () => void;

// A tiny external store so non-React code (the react-query MutationCache) can push toasts.
const state: { toasts: Toast[]; listeners: Set<Listener>; nextId: number } = {
  toasts: [],
  listeners: new Set(),
  nextId: 1,
};
const emit = (): void => state.listeners.forEach((l) => l());
const EMPTY: Toast[] = [];

export const useToastStore = {
  getState: () => ({
    push(message: string): void {
      state.toasts = [...state.toasts, { id: state.nextId++, message }];
      emit();
    },
    dismiss(id: number): void {
      state.toasts = state.toasts.filter((t) => t.id !== id);
      emit();
    },
  }),
  subscribe(listener: Listener): () => void {
    state.listeners.add(listener);
    return () => state.listeners.delete(listener);
  },
  snapshot: (): Toast[] => state.toasts,
};

export function ToastProvider({ children }: { children: ReactNode }) {
  const toasts = useSyncExternalStore(useToastStore.subscribe, useToastStore.snapshot, () => EMPTY);
  useEffect(() => {
    if (toasts.length === 0) return;
    const t = setTimeout(() => useToastStore.getState().dismiss(toasts[0].id), 5000);
    return () => clearTimeout(t);
  }, [toasts]);
  return (
    <>
      {children}
      <div className="pointer-events-none fixed inset-x-0 bottom-4 z-50 flex flex-col items-center gap-2 px-4">
        {toasts.map((t) => (
          <div
            key={t.id}
            role="alert"
            className="pointer-events-auto card border-danger/40 px-4 py-2 text-sm text-danger"
          >
            {t.message}
          </div>
        ))}
      </div>
    </>
  );
}
