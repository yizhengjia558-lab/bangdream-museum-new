export const COLLECTION_STORAGE_KEY = "bd-collection-v1";

export interface CollectionPayload {
  v: 1;
  owned: string[];
  wishlist: string[];
  updatedAt: number;
}

export const EMPTY_COLLECTION: CollectionPayload = {
  v: 1,
  owned: [],
  wishlist: [],
  updatedAt: 0,
};

function dedupeStrings(list: unknown): string[] {
  if (!Array.isArray(list)) return [];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const item of list) {
    if (typeof item !== "string" || !item.trim()) continue;
    if (!seen.has(item)) {
      seen.add(item);
      out.push(item);
    }
  }
  return out;
}

export function loadCollectionPayload(): CollectionPayload {
  if (typeof window === "undefined") return EMPTY_COLLECTION;
  try {
    const raw = window.localStorage.getItem(COLLECTION_STORAGE_KEY);
    if (!raw) return EMPTY_COLLECTION;
    const parsed = JSON.parse(raw) as Partial<CollectionPayload>;
    return {
      v: 1,
      owned: dedupeStrings(parsed.owned),
      wishlist: dedupeStrings(parsed.wishlist),
      updatedAt: typeof parsed.updatedAt === "number" ? parsed.updatedAt : Date.now(),
    };
  } catch {
    return EMPTY_COLLECTION;
  }
}

export function saveCollectionPayload(payload: CollectionPayload): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(COLLECTION_STORAGE_KEY, JSON.stringify(payload));
  } catch {
    /* quota or private mode */
  }
}
