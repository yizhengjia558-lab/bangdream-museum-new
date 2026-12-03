import bandsJson from "../data/bands.json";
import charactersJson from "../data/characters.json";
import homeJson from "../data/home.json";
import type { Band, CardLite, Character } from "./types";

export const bands = (bandsJson as { bands: Band[] }).bands;
export const characters = (charactersJson as { characters: Character[] }).characters;
export const home = homeJson as {
  recentCardIds: string[];
  recentCards: CardLite[];
  hotCharacterIds: number[];
};

export function getBandByFolder(folder: string): Band | undefined {
  return bands.find((b) => b.folder === folder);
}

export function getBandBySlug(slug: string): Band | undefined {
  return bands.find((b) => b.slug === slug);
}

export function getCharacter(id: number): Character | undefined {
  return characters.find((c) => c.id === id);
}

export function getCharactersByBandFolder(folder: string): Character[] {
  return characters.filter((c) => c.band_folder === folder);
}
