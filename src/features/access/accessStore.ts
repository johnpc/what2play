// Where the shared key and the chosen name live in the browser, as an external store so React
// reads them with useSyncExternalStore (hydration-safe: the server snapshot is "unknown yet").

export const KEY_PARAM = "k";
const KEY_STORAGE = "what2play.key";
const ME_STORAGE = "what2play.me";

export type AccessSnapshot = {
  /** null = not read yet (server render); "" = no key on this device. */
  key: string | null;
  me: string | null;
};

export function readKeyFromUrl(search: string): string | null {
  const v = new URLSearchParams(search).get(KEY_PARAM);
  return v && v.length > 0 ? v : null;
}

export function stripKeyFromUrl(url: string): string {
  const u = new URL(url);
  u.searchParams.delete(KEY_PARAM);
  return u.pathname + (u.search ? u.search : "") + u.hash;
}

/** The link John shares: the current origin plus the key. */
export const shareLink = (origin: string, key: string): string => `${origin}/?${KEY_PARAM}=${encodeURIComponent(key)}`;

const SERVER_SNAPSHOT: AccessSnapshot = { key: null, me: null };
let snapshot: AccessSnapshot | null = null;
const listeners = new Set<() => void>();
const emit = (): void => listeners.forEach((l) => l());

function adoptKeyFromLink(): void {
  const fromUrl = readKeyFromUrl(window.location.search);
  if (!fromUrl) return;
  localStorage.setItem(KEY_STORAGE, fromUrl);
  window.history.replaceState(null, "", stripKeyFromUrl(window.location.href));
}

export const accessStore = {
  subscribe(listener: () => void): () => void {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },
  getSnapshot(): AccessSnapshot {
    if (!snapshot) {
      adoptKeyFromLink();
      snapshot = { key: localStorage.getItem(KEY_STORAGE) ?? "", me: localStorage.getItem(ME_STORAGE) };
    }
    return snapshot;
  },
  getServerSnapshot: (): AccessSnapshot => SERVER_SNAPSHOT,
  setMe(name: string): void {
    localStorage.setItem(ME_STORAGE, name);
    snapshot = { key: accessStore.getSnapshot().key, me: name };
    emit();
  },
  forget(): void {
    localStorage.removeItem(KEY_STORAGE);
    localStorage.removeItem(ME_STORAGE);
    snapshot = { key: "", me: null };
    emit();
  },
};
