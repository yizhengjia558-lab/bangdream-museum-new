/**
 * Export slim catalog JSON for the WeChat mini program.
 * Heavy card table goes only into packageDetail (one file, HTTPS image URLs).
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const webRoot = path.resolve(__dirname, "..");
const repoRoot = path.resolve(webRoot, "..");
const outDir = path.join(repoRoot, "miniapp", "src", "data");
const detailDataDir = path.join(repoRoot, "miniapp", "src", "packageDetail", "data");

const siteIndexPath = path.join(webRoot, "src", "data", "site-index.json");
const cardsPath = path.join(webRoot, "public", "data", "cards-catalog.json");
const eventsPath = path.join(webRoot, "src", "data", "events-catalog.json");
const songsPath = path.join(webRoot, "public", "data", "songs-catalog.json");
const themesPath = path.join(webRoot, "src", "lib", "themes.ts");
const ASSET_BASE = "https://yizhengjia558-lab.github.io/bangdream-museum-new";
const mediaDataDir = path.join(repoRoot, "miniapp", "src", "packageMedia", "data");

function stripQuery(url) {
  if (!url || typeof url !== "string") return "";
  return url.split("?")[0];
}

function readBandThemesFromTs(tsSource) {
  const bands = [];
  const blockRe =
    /\{\s*slug:\s*"([^"]+)"[\s\S]*?id:\s*"([^"]+)"[\s\S]*?name:\s*"([^"]+)"[\s\S]*?nameJp:\s*"([^"]+)"[\s\S]*?tagline:\s*"([^"]*)"[\s\S]*?description:\s*"([^"]*)"[\s\S]*?folder:\s*"([^"]+)"[\s\S]*?group:\s*"([^"]+)"[\s\S]*?bestdoriLogoId:\s*"([^"]+)"[\s\S]*?primary:\s*"(#[0-9A-Fa-f]+)"/g;
  let match;
  while ((match = blockRe.exec(tsSource))) {
    bands.push({
      slug: match[1],
      id: match[2],
      name: match[3],
      nameJp: match[4],
      tagline: match[5],
      description: match[6],
      folder: match[7],
      group: match[8],
      bestdoriLogoId: match[9],
      primary: match[10],
    });
  }
  return bands;
}

function main() {
  if (!fs.existsSync(siteIndexPath) || !fs.existsSync(cardsPath)) {
    console.error("Missing site-index or cards-catalog. Run web data build first.");
    process.exit(1);
  }

  const siteIndex = JSON.parse(fs.readFileSync(siteIndexPath, "utf8"));
  const cardsCatalog = JSON.parse(fs.readFileSync(cardsPath, "utf8"));
  const themesTs = fs.readFileSync(themesPath, "utf8");
  const bands = readBandThemesFromTs(themesTs);

  if (bands.length === 0) {
    console.error("Failed to parse BAND_THEMES from themes.ts");
    process.exit(1);
  }

  const characters = (siteIndex.characters || []).map((c) => ({
    id: c.id,
    slug: String(c.slug ?? c.id),
    name_cn: c.name_cn,
    name_jp: c.name_jp,
    band: c.band,
    band_folder: c.band_folder,
    standing: stripQuery(c.standing || ""),
    portrait: stripQuery(c.portrait || ""),
    card_count: c.card_count ?? 0,
    cv_cn: c.voice_actor?.cv_cn || "",
    cv_jp: c.voice_actor?.cv_jp || "",
  }));

  // Single card table for subpackage: detail-ready, no local /assets paths.
  const cards = (cardsCatalog.cards || []).map((card) => {
    const untrained_image = card.untrained_image || "";
    const trained_image = card.trained_image || "";
    const cover =
      trained_image ||
      untrained_image ||
      stripQuery(card.trained_file || "") ||
      stripQuery(card.untrained_file || "") ||
      "";
    return {
      id: String(card.id),
      card_name: card.card_name || "",
      rarity: card.rarity || "",
      stars: card.stars ?? null,
      attribute: card.attribute || "",
      card_kind: card.card_kind || "normal",
      release_date: card.release_date || "",
      release_year: card.release_year ?? (card.release_date ? Number(String(card.release_date).slice(0, 4)) : null),
      event: card.event || "",
      character_id: card.character_id ?? null,
      character_name_cn: card.character_name_cn || "",
      character_name_jp: card.character_name_jp || "",
      band: card.band || "",
      band_folder: card.band_folder || "",
      untrained_image,
      trained_image,
      cover,
      sd_resource_name: card.sd_resource_name || "",
      live2d_asset_bundle_name: card.live2d_asset_bundle_name || "",
      costume_id: card.costume_id ?? null,
    };
  });

  const byChar = new Map();
  for (const card of cards) {
    const cid = card.character_id;
    if (cid == null) continue;
    if (!byChar.has(cid)) byChar.set(cid, []);
    byChar.get(cid).push(card.id);
  }

  const now = Date.now();
  const recent = [...cards]
    .filter((c) => {
      if (!c.release_date) return false;
      const t = Date.parse(c.release_date);
      if (Number.isNaN(t)) return false;
      // Drop placeholder / far-future cup cards (e.g. GBP盃 @ 2100).
      if (t > now + 1000 * 60 * 60 * 24 * 60) return false;
      return true;
    })
    .sort((a, b) => String(b.release_date).localeCompare(String(a.release_date)))
    .slice(0, 24);

  const hot = [...characters]
    .sort((a, b) => (b.card_count || 0) - (a.card_count || 0))
    .slice(0, 12)
    .map((c) => c.id);

  fs.mkdirSync(outDir, { recursive: true });
  fs.mkdirSync(detailDataDir, { recursive: true });

  const meta = {
    generated_at: new Date().toISOString(),
    character_count: characters.length,
    card_count: cards.length,
    band_count: bands.length,
    asset_base_hint: "https://yizhengjia558-lab.github.io/bangdream-museum-new",
    image_strategy:
      "Card images use Bestdori HTTPS. Character standing/portrait need ASSET_BASE + downloadFile domain.",
  };

  fs.writeFileSync(path.join(outDir, "meta.json"), JSON.stringify(meta));
  fs.writeFileSync(path.join(outDir, "bands.json"), JSON.stringify({ bands }));
  fs.writeFileSync(path.join(outDir, "characters.json"), JSON.stringify({ characters }));
  fs.writeFileSync(
    path.join(outDir, "home.json"),
    JSON.stringify({
      recentCardIds: recent.map((c) => c.id),
      recentCards: recent.map((c) => ({
        id: c.id,
        card_name: c.card_name,
        character_id: c.character_id,
        character_name_cn: c.character_name_cn,
        band: c.band,
        band_folder: c.band_folder,
        cover: c.cover,
        release_date: c.release_date,
      })),
      hotCharacterIds: hot,
    })
  );
  fs.writeFileSync(
    path.join(outDir, "character-cards.json"),
    JSON.stringify({ byCharacter: Object.fromEntries(byChar) })
  );

  // Events catalog (slim, main package).
  let eventsOut = [];
  if (fs.existsSync(eventsPath)) {
    const raw = JSON.parse(fs.readFileSync(eventsPath, "utf8"));
    const list = raw.events || raw || [];
    eventsOut = list.map((ev) => {
      let banner = "";
      if (ev.banner && /^https?:\/\//i.test(ev.banner)) banner = ev.banner;
      else if (ev.banner) banner = `${ASSET_BASE}${ev.banner.startsWith("/") ? "" : "/"}${ev.banner}`;
      else if (ev.bannerRemote) banner = `https://bestdori.com/assets/${ev.bannerRemote}`;
      return {
        id: ev.id,
        name: ev.name || { zh: "", ja: "", en: "" },
        eventType: ev.eventType || "other",
        banner,
        schedules: ev.schedules || {},
        attributes: (ev.attributes || []).map((a) => ({
          attribute: a.attribute,
          percent: a.percent,
        })),
        characters: (ev.characters || []).map((c) => ({
          characterId: c.characterId,
          percent: c.percent,
        })),
        rewardCards: ev.rewardCards || [],
        storyCount: ev.storyCount ?? 0,
        musicCount: ev.musicCount ?? 0,
      };
    });
    fs.writeFileSync(path.join(outDir, "events.json"), JSON.stringify({ events: eventsOut }));
  }

  // Only ONE heavy file in card subpackage.
  fs.writeFileSync(path.join(detailDataDir, "cards.json"), JSON.stringify({ cards }));

  // Costumes + songs live in packageMedia (keep main package light).
  fs.mkdirSync(mediaDataDir, { recursive: true });
  const PLACEHOLDER_ID_MIN = 90000;
  const costumeSeen = new Set();
  const costumes = [...cards]
    .filter((c) => {
      const id = Number(c.id);
      return (
        Number.isFinite(id) &&
        id > 0 &&
        id < PLACEHOLDER_ID_MIN &&
        c.costume_id &&
        c.live2d_asset_bundle_name
      );
    })
    .sort(
      (a, b) =>
        (b.costume_id || 0) - (a.costume_id || 0) || Number(b.id) - Number(a.id)
    )
    .filter((c) => {
      if (costumeSeen.has(c.costume_id)) return false;
      costumeSeen.add(c.costume_id);
      return true;
    })
    .map((c) => ({
      id: c.id,
      costume_id: c.costume_id,
      live2d_asset_bundle_name: c.live2d_asset_bundle_name,
      character_id: c.character_id,
      character_name_cn: c.character_name_cn,
      character_name_jp: c.character_name_jp,
      band: c.band,
      band_folder: c.band_folder,
      card_name: c.card_name,
      cover: c.cover,
      stars: c.stars,
      attribute: c.attribute,
      event: c.event || "",
      release_date: c.release_date || "",
    }));
  fs.writeFileSync(path.join(mediaDataDir, "costumes.json"), JSON.stringify({ costumes }));

  let songsOut = [];
  if (fs.existsSync(songsPath)) {
    const raw = JSON.parse(fs.readFileSync(songsPath, "utf8"));
    songsOut = (raw.songs || []).map((s) => ({
      id: s.id,
      band_id: s.band_id ?? null,
      band_slug: s.band_slug || "",
      tag: s.tag || "normal",
      title_jp: s.title_jp || "",
      title_en: s.title_en || "",
      title_cn: s.title_cn || "",
      composer_jp: s.composer_jp || "",
      composer_cn: s.composer_cn || "",
      jacket_name: s.jacket_name || "",
      jacket_region: s.jacket_region || "",
      bgm_id: s.bgm_id || "",
      audio_region: s.audio_region || "",
      length: s.length ?? null,
      bpm: s.bpm ?? null,
      published_at: s.published_at || "",
      expert: s.difficulty?.expert ?? null,
    }));
    fs.writeFileSync(path.join(mediaDataDir, "songs.json"), JSON.stringify({ songs: songsOut }));
  }

  // Remove obsolete heavy / lite files if present (must not land in main package).
  for (const obsolete of [
    path.join(detailDataDir, "cards-lite.json"),
    path.join(outDir, "cards-lite.json"),
    path.join(outDir, "cards.json"),
    path.join(outDir, "songs.json"),
    path.join(outDir, "costumes.json"),
  ]) {
    if (fs.existsSync(obsolete)) fs.unlinkSync(obsolete);
  }

  const lightNames = ["meta", "bands", "characters", "character-cards", "home", "events"];
  const light = lightNames
    .filter((name) => fs.existsSync(path.join(outDir, `${name}.json`)))
    .map((name) => {
      const file = path.join(outDir, `${name}.json`);
      return `${name}.json ${(fs.statSync(file).size / 1024).toFixed(1)} KB`;
    });
  const cardsKb = (fs.statSync(path.join(detailDataDir, "cards.json")).size / 1024).toFixed(1);
  const costumesKb = (fs.statSync(path.join(mediaDataDir, "costumes.json")).size / 1024).toFixed(1);
  const songsKb = fs.existsSync(path.join(mediaDataDir, "songs.json"))
    ? (fs.statSync(path.join(mediaDataDir, "songs.json")).size / 1024).toFixed(1)
    : "0";
  console.log(`[export-miniapp] Wrote ${outDir}`);
  console.log(light.join("\n"));
  console.log(`packageDetail/data/cards.json ${cardsKb} KB`);
  console.log(`packageMedia/data/costumes.json ${costumesKb} KB (${costumes.length})`);
  console.log(`packageMedia/data/songs.json ${songsKb} KB (${songsOut.length})`);
  console.log(`events ${eventsOut.length}`);
}

main();
