"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import {
  COLLECTION_STORAGE_KEY,
  EMPTY_COLLECTION,
  loadCollectionPayload,
  saveCollectionPayload,
  type CollectionPayload,
} from "@/lib/collection";

export interface CollectionStats {
  owned: number;
  wishlist: number;
  total: number;
  percent: number;
}

interface CollectionContextValue {
  owned: string[];
  wishlist: string[];
  ownedCount: number;
  wishlistCount: number;
  ready: boolean;
  isOwned: (cardId: string) => boolean;
  isWishlisted: (cardId: string) => boolean;
  toggleOwned: (cardId: string) => void;
  toggleWishlist: (cardId: string) => void;
  importCollection: (incoming: { owned?: string[]; wishlist?: string[] }) => { ownedAdded: number; wishlistAdded: number };
  getStats: (cards: ReadonlyArray<{ id: string }>) => CollectionStats;
}

const CollectionContext = createContext<CollectionContextValue | null>(null);

export function CollectionProvider({ children }: { children: React.ReactNode }) {
  const [payload, setPayload] = useState<CollectionPayload>(EMPTY_COLLECTION);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const raf = window.requestAnimationFrame(() => {
      setPayload(loadCollectionPayload());
      setReady(true);
    });
    const onStorage = (e: StorageEvent) => {
      if (e.key === COLLECTION_STORAGE_KEY) {
        setPayload(loadCollectionPayload());
      }
    };
    window.addEventListener("storage", onStorage);
    return () => {
      window.cancelAnimationFrame(raf);
      window.removeEventListener("storage", onStorage);
    };
  }, []);

  const ownedSet = useMemo(() => new Set(payload.owned), [payload.owned]);
  const wishlistSet = useMemo(() => new Set(payload.wishlist), [payload.wishlist]);

  const isOwned = useCallback((cardId: string) => ownedSet.has(cardId), [ownedSet]);
  const isWishlisted = useCallback((cardId: string) => wishlistSet.has(cardId), [wishlistSet]);

  const toggleOwned = useCallback((cardId: string) => {
    setPayload((prev) => {
      const exists = prev.owned.includes(cardId);
      const nextOwned = exists
        ? prev.owned.filter((id) => id !== cardId)
        : [cardId, ...prev.owned];
      // Marking a card as owned automatically clears it from wishlist if present
      const nextWishlist = !exists
        ? prev.wishlist.filter((id) => id !== cardId)
        : prev.wishlist;
      const next: CollectionPayload = {
        v: 1,
        owned: nextOwned,
        wishlist: nextWishlist,
        updatedAt: Date.now(),
      };
      saveCollectionPayload(next);
      return next;
    });
  }, []);

  const toggleWishlist = useCallback((cardId: string) => {
    setPayload((prev) => {
      const exists = prev.wishlist.includes(cardId);
      const nextWishlist = exists
        ? prev.wishlist.filter((id) => id !== cardId)
        : [cardId, ...prev.wishlist];
      const next: CollectionPayload = {
        v: 1,
        owned: prev.owned,
        wishlist: nextWishlist,
        updatedAt: Date.now(),
      };
      saveCollectionPayload(next);
      return next;
    });
  }, []);

  const importCollection = useCallback(
    (incoming: { owned?: string[]; wishlist?: string[] }) => {
      let ownedAdded = 0;
      let wishlistAdded = 0;
      setPayload((prev) => {
        const nextOwnedSet = new Set(prev.owned);
        const nextOwned = [...prev.owned];
        for (const id of incoming.owned || []) {
          if (typeof id === "string" && id && !nextOwnedSet.has(id)) {
            nextOwnedSet.add(id);
            nextOwned.push(id);
            ownedAdded += 1;
          }
        }
        const nextWishSet = new Set(prev.wishlist);
        const nextWishlist = prev.wishlist.filter((id) => !nextOwnedSet.has(id));
        for (const id of incoming.wishlist || []) {
          if (typeof id === "string" && id && !nextOwnedSet.has(id) && !nextWishSet.has(id)) {
            nextWishSet.add(id);
            nextWishlist.push(id);
            wishlistAdded += 1;
          }
        }
        const next: CollectionPayload = {
          v: 1,
          owned: nextOwned,
          wishlist: nextWishlist,
          updatedAt: Date.now(),
        };
        saveCollectionPayload(next);
        return next;
      });
      return { ownedAdded, wishlistAdded };
    },
    []
  );

  const getStats = useCallback(
    (cards: ReadonlyArray<{ id: string }>): CollectionStats => {
      const total = cards.length;
      if (total === 0) return { owned: 0, wishlist: 0, total: 0, percent: 0 };
      let owned = 0;
      let wishlist = 0;
      for (const c of cards) {
        if (ownedSet.has(c.id)) owned += 1;
        if (wishlistSet.has(c.id)) wishlist += 1;
      }
      return {
        owned,
        wishlist,
        total,
        percent: Math.round((owned / total) * 100),
      };
    },
    [ownedSet, wishlistSet]
  );

  const value = useMemo<CollectionContextValue>(
    () => ({
      owned: payload.owned,
      wishlist: payload.wishlist,
      ownedCount: payload.owned.length,
      wishlistCount: payload.wishlist.length,
      ready,
      isOwned,
      isWishlisted,
      toggleOwned,
      toggleWishlist,
      importCollection,
      getStats,
    }),
    [payload, ready, isOwned, isWishlisted, toggleOwned, toggleWishlist, importCollection, getStats]
  );

  return <CollectionContext.Provider value={value}>{children}</CollectionContext.Provider>;
}

export function useCollection() {
  const ctx = useContext(CollectionContext);
  if (!ctx) {
    throw new Error("useCollection must be used within CollectionProvider");
  }
  return ctx;
}
