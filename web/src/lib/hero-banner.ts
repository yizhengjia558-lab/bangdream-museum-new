import type { BandTheme } from "@/lib/themes";

export type HeroBannerSlide = {
  band: BandTheme;
  coverImage: string;
  coverCandidates?: string[];
  href: string;
};
