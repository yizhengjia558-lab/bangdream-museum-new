import type { BandSlug } from "@/lib/themes";
import type { Locale } from "@/lib/i18n/types";

export type OshiBandId = "default" | BandSlug | "ave-mujica";

export interface OshiBandOption {
  id: OshiBandId;
  labelZh: string;
  labelEn: string;
  labelJa: string;
  shortLabel: string;
  color: string;
  lightColor: string;
  peachColor: string;
}

export const OSHI_BAND_OPTIONS: OshiBandOption[] = [
  {
    id: "default",
    labelZh: "CiRCLE 经典粉",
    labelEn: "CiRCLE Pink",
    labelJa: "CiRCLE ピンク",
    shortLabel: "CiRCLE",
    color: "#ff5a7a",
    lightColor: "#ff8fab",
    peachColor: "#ffb4a2",
  },
  {
    id: "poppin-party",
    labelZh: "Poppin'Party",
    labelEn: "Poppin'Party",
    labelJa: "Poppin'Party",
    shortLabel: "PoPiPa",
    color: "#ff5522",
    lightColor: "#ff8a5c",
    peachColor: "#ffd166",
  },
  {
    id: "afterglow",
    labelZh: "Afterglow",
    labelEn: "Afterglow",
    labelJa: "Afterglow",
    shortLabel: "Afterglow",
    color: "#e63946",
    lightColor: "#ff6b6b",
    peachColor: "#f4a261",
  },
  {
    id: "pastel-palettes",
    labelZh: "Pastel＊Palettes",
    labelEn: "Pastel＊Palettes",
    labelJa: "Pastel＊Palettes",
    shortLabel: "PasuPare",
    color: "#ff69b4",
    lightColor: "#ffa3d1",
    peachColor: "#e0bbff",
  },
  {
    id: "roselia",
    labelZh: "Roselia",
    labelEn: "Roselia",
    labelJa: "Roselia",
    shortLabel: "Roselia",
    color: "#7a46d4",
    lightColor: "#a87ff0",
    peachColor: "#d9b44a",
  },
  {
    id: "hello-happy-world",
    labelZh: "Hello, Happy World!",
    labelEn: "Hello, Happy World!",
    labelJa: "ハロー、ハッピーワールド！",
    shortLabel: "HHW",
    color: "#00b8bd",
    lightColor: "#48dce0",
    peachColor: "#ffd166",
  },
  {
    id: "morfonica",
    labelZh: "Morfonica",
    labelEn: "Morfonica",
    labelJa: "Morfonica",
    shortLabel: "Morfonica",
    color: "#3b9ee8",
    lightColor: "#7cc4fa",
    peachColor: "#8de4cf",
  },
  {
    id: "raise-a-suilen",
    labelZh: "RAISE A SUILEN",
    labelEn: "RAISE A SUILEN",
    labelJa: "RAISE A SUILEN",
    shortLabel: "RAS",
    color: "#00bfd6",
    lightColor: "#57e3f5",
    peachColor: "#9d4edd",
  },
  {
    id: "mygo",
    labelZh: "MyGO!!!!!",
    labelEn: "MyGO!!!!!",
    labelJa: "MyGO!!!!!",
    shortLabel: "MyGO",
    color: "#3d8bff",
    lightColor: "#7eb8ff",
    peachColor: "#a9d1ff",
  },
  {
    id: "ave-mujica",
    labelZh: "Ave Mujica",
    labelEn: "Ave Mujica",
    labelJa: "Ave Mujica",
    shortLabel: "Mujica",
    color: "#b52145",
    lightColor: "#e0486d",
    peachColor: "#d49a6a",
  },
];

const VALID_IDS = new Set<string>(OSHI_BAND_OPTIONS.map((item) => item.id));

export function isValidOshiBand(value: string | null): value is OshiBandId {
  return Boolean(value && VALID_IDS.has(value));
}

export function getOshiBandOption(id: OshiBandId): OshiBandOption {
  return OSHI_BAND_OPTIONS.find((item) => item.id === id) ?? OSHI_BAND_OPTIONS[0];
}

export function getOshiBandLabel(option: OshiBandOption, locale: Locale): string {
  if (locale === "ja") return option.labelJa;
  if (locale === "en") return option.labelEn;
  return option.labelZh;
}
