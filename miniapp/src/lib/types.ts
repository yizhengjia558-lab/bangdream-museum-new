export type Band = {
  slug: string;
  id: string;
  name: string;
  nameJp: string;
  tagline: string;
  description: string;
  folder: string;
  group: string;
  primary: string;
  bestdoriLogoId?: string;
};

export type Character = {
  id: number;
  slug: string;
  name_cn: string;
  name_jp: string;
  band: string;
  band_folder: string;
  standing: string;
  portrait: string;
  card_count: number;
  cv_cn: string;
  cv_jp: string;
};

export type Card = {
  id: string;
  card_name: string;
  rarity: string;
  stars: number | null;
  attribute: string;
  card_kind: string;
  release_date: string;
  release_year?: number | null;
  event?: string;
  character_id: number | null;
  character_name_cn: string;
  character_name_jp: string;
  band: string;
  band_folder: string;
  untrained_image: string;
  trained_image: string;
  cover: string;
  sd_resource_name?: string;
  live2d_asset_bundle_name?: string;
  costume_id?: number | null;
};

export type CardLite = {
  id: string;
  card_name: string;
  character_id: number | null;
  character_name_cn: string;
  band: string;
  band_folder: string;
  cover: string;
  release_date: string;
};
