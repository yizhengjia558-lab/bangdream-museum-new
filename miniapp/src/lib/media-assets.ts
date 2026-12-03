export type Song = {
  id: number;
  band_id: number | null;
  band_slug: string;
  tag: string;
  title_jp: string;
  title_en: string;
  title_cn: string;
  composer_jp: string;
  composer_cn: string;
  jacket_name: string;
  jacket_region: string;
  bgm_id: string;
  audio_region: string;
  length: number | null;
  bpm: number | null;
  published_at: string;
  expert: number | null;
};

export type Costume = {
  id: string;
  costume_id: number;
  live2d_asset_bundle_name: string;
  character_id: number | null;
  character_name_cn: string;
  character_name_jp: string;
  band: string;
  band_folder: string;
  card_name: string;
  cover: string;
  stars: number | null;
  attribute: string;
  event: string;
  release_date: string;
};

function songJacketPackageId(songId: number) {
  if (songId === 13 || songId === 40) return 30;
  return Math.ceil(songId / 10) * 10;
}

function songBgmId(songId: number, explicit?: string | null) {
  if (explicit) return explicit;
  return `bgm${String(songId).padStart(3, "0")}`;
}

function preferredRegion(song: Song): "jp" | "cn" {
  const region = (song.audio_region || song.jacket_region || "").toLowerCase();
  if (region === "cn") return "cn";
  if (song.id >= 10000 || song.id === 273) return "cn";
  return "jp";
}

export function songTitle(song: Song, locale: "zh" | "en" | "ja"): string {
  if (locale === "ja") return song.title_jp || song.title_en || song.title_cn;
  if (locale === "en") return song.title_en || song.title_jp || song.title_cn;
  return song.title_cn || song.title_jp || song.title_en;
}

export function songJacketUrl(song: Song): string {
  if (!song.jacket_name) return "";
  const region = preferredRegion(song);
  const pkg = songJacketPackageId(song.id);
  const name = song.jacket_name.toLowerCase();
  return `https://bestdori.com/assets/${region}/musicjacket/musicjacket${pkg}_rip/assets-star-forassetbundle-startapp-musicjacket-musicjacket${pkg}-${name}-jacket.png`;
}

export function songAudioUrl(song: Song): string {
  const region = preferredRegion(song);
  const bgmId = songBgmId(song.id, song.bgm_id).toLowerCase();
  return `https://bestdori.com/assets/${region}/sound/${bgmId}_rip/${bgmId}.mp3`;
}

export function formatSongTime(seconds: number | null): string {
  if (seconds == null || !Number.isFinite(seconds) || seconds < 0) return "—";
  const total = Math.floor(seconds);
  const m = Math.floor(total / 60);
  const s = String(total % 60).padStart(2, "0");
  return `${m}:${s}`;
}

export type SongSort = "newest" | "oldest" | "title" | "bpm" | "length" | "composer";
export type ExpertFilter = "all" | "le20" | "21to25" | "ge26";

export function songYear(song: Song): number | null {
  if (!song.published_at) return null;
  const y = Number(String(song.published_at).slice(0, 4));
  return Number.isFinite(y) ? y : null;
}

export function collectSongYears(list: Song[]): number[] {
  const set = new Set<number>();
  for (const song of list) {
    const y = songYear(song);
    if (y != null) set.add(y);
  }
  return Array.from(set).sort((a, b) => b - a);
}

export function filterSongsByExpert(list: Song[], expert: ExpertFilter): Song[] {
  if (expert === "all") return list;
  return list.filter((s) => {
    if (s.expert == null) return false;
    if (expert === "le20") return s.expert <= 20;
    if (expert === "21to25") return s.expert >= 21 && s.expert <= 25;
    return s.expert >= 26;
  });
}

export function sortSongs(list: Song[], sort: SongSort, locale: "zh" | "en" | "ja"): Song[] {
  const out = [...list];
  const titleOf = (s: Song) => songTitle(s, locale).toLowerCase();
  out.sort((a, b) => {
    switch (sort) {
      case "oldest":
        return (a.published_at || "").localeCompare(b.published_at || "");
      case "title":
        return titleOf(a).localeCompare(titleOf(b), undefined, { sensitivity: "base" });
      case "bpm":
        return (b.bpm || 0) - (a.bpm || 0);
      case "length":
        return (b.length || 0) - (a.length || 0);
      case "composer": {
        const ca = (a.composer_cn || a.composer_jp || "").toLowerCase();
        const cb = (b.composer_cn || b.composer_jp || "").toLowerCase();
        return ca.localeCompare(cb);
      }
      case "newest":
      default:
        return (b.published_at || "").localeCompare(a.published_at || "");
    }
  });
  return out;
}

export function costumeThumbUrl(costume: Costume): string {
  const bundle = costume.live2d_asset_bundle_name;
  if (!bundle || !costume.costume_id) return costume.cover || "";
  const region = /^bili_/i.test(bundle) ? "cn" : "jp";
  const group = Math.floor(costume.costume_id / 50);
  return `https://bestdori.com/assets/${region}/thumb/costume/group${group}_rip/${bundle}.png`;
}

export function costumeCover(costume: Costume): string {
  return costume.cover || costumeThumbUrl(costume);
}
