import characterCardsJson from "../data/character-cards.json";
import { bands, characters } from "./catalog-light";
import type { Band, Card, CardLite, Character } from "./types";

export type { CardLite };

export const cardsByCharacter = (characterCardsJson as { byCharacter: Record<string, string[]> })
  .byCharacter;

let cardsCache: Card[] | null = null;
let cardsById: Map<string, Card> | null = null;

export async function loadCards(): Promise<Card[]> {
  if (cardsCache) return cardsCache;
  const mod = await import("../packageDetail/data/cards.json");
  const data = (mod.default || mod) as { cards: Card[] };
  cardsCache = data.cards || [];
  cardsById = new Map(cardsCache.map((c) => [c.id, c]));
  return cardsCache;
}

export async function getCardById(id: string): Promise<Card | undefined> {
  await loadCards();
  return cardsById?.get(String(id));
}

export async function getCardsForCharacter(characterId: number): Promise<Card[]> {
  const all = await loadCards();
  const ids = cardsByCharacter[String(characterId)] || [];
  if (ids.length === 0) {
    return all.filter((c) => c.character_id === characterId);
  }
  const map = cardsById!;
  return ids.map((id) => map.get(id)).filter(Boolean) as Card[];
}

export async function searchLite(query: string): Promise<{
  characters: Character[];
  cards: CardLite[];
  bands: Band[];
}> {
  const q = query.trim().toLowerCase();
  if (!q) return { characters: [], cards: [], bands: [] };
  const matchedBands = bands.filter(
    (b) =>
      b.name.toLowerCase().includes(q) ||
      b.nameJp.toLowerCase().includes(q) ||
      b.slug.includes(q)
  );
  const matchedChars = characters.filter(
    (c) =>
      c.name_cn.toLowerCase().includes(q) ||
      c.name_jp.toLowerCase().includes(q) ||
      c.band.toLowerCase().includes(q)
  );
  const all = await loadCards();
  const matchedCards = all
    .filter(
      (c) =>
        c.card_name.toLowerCase().includes(q) ||
        c.character_name_cn.toLowerCase().includes(q) ||
        c.band.toLowerCase().includes(q)
    )
    .slice(0, 60)
    .map((c) => ({
      id: c.id,
      card_name: c.card_name,
      character_id: c.character_id,
      character_name_cn: c.character_name_cn,
      band: c.band,
      band_folder: c.band_folder,
      cover: c.cover,
      release_date: c.release_date,
    }));
  return { characters: matchedChars, cards: matchedCards, bands: matchedBands };
}
