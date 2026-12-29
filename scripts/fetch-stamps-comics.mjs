import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUT_DIR = path.resolve(__dirname, "../web/public/data");

const BAND_ID_TO_SLUG = {
  1: "poppin-party",
  2: "afterglow",
  3: "hello-happy-world",
  4: "pastel-palettes",
  5: "roselia",
  18: "raise-a-suilen",
  21: "morfonica",
  45: "mygo",
};

const CHANGED_STAMP_DIRS = [
  { dir: "10001", category: "cn_ranking" },
  { dir: "10002", category: "cn_ranking" },
  { dir: "10003", category: "cn_ranking" },
  { dir: "001", category: "special" },
  { dir: "055", category: "special" },
  { dir: "070", category: "special" },
];

function pickText(arr) {
  if (!Array.isArray(arr)) return { zh: "", ja: "", en: "" };
  // Bestdori server order: [0]=jp, [1]=en, [2]=tw, [3]=cn, [4]=kr
  const ja = arr[0] || "";
  const en = arr[1] || ja || "";
  const zh = arr[3] || arr[2] || ja || en || "";
  return { zh, ja: ja || zh, en: en || zh };
}

function extractCharacterIdFromName(name) {
  if (!name) return null;
  // Michelle (奥泽美咲) mascot stamps
  if (/^stamp_201\d+/.test(name)) return 15;
  // Standard, special S-series (stamp_026S02), stage/satan (stamp_016007_stage)
  const m = /^stamp_(\d{3})/.exec(name);
  if (m) {
    const parsed = parseInt(m[1], 10);
    if (parsed >= 1 && parsed <= 45) return parsed;
  }
  return null;
}

async function fetchJson(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
  return res.json();
}

async function fetchVoiceSet(server) {
  try {
    const list = await fetchJson(
      `https://bestdori.com/api/explorer/${server}/assets/sound/voice_stamp.json`
    );
    if (!Array.isArray(list)) return new Set();
    return new Set(
      list
        .filter((f) => typeof f === "string" && f.endsWith(".mp3"))
        .map((f) => f.replace(/\.mp3$/, ""))
    );
  } catch {
    return new Set();
  }
}

async function main() {
  fs.mkdirSync(OUT_DIR, { recursive: true });

  const [charsRaw, stampsRaw, comicsRaw, cnVoiceSet, jpVoiceSet, twVoiceSet, enVoiceSet] = await Promise.all([
    fetchJson("https://bestdori.com/api/characters/all.2.json"),
    fetchJson("https://bestdori.com/api/stamps/all.2.json"),
    fetchJson("https://bestdori.com/api/comics/all.5.json"),
    fetchVoiceSet("cn"),
    fetchVoiceSet("jp"),
    fetchVoiceSet("tw"),
    fetchVoiceSet("en"),
  ]);

  const charBandMap = new Map();
  for (const [idStr, ch] of Object.entries(charsRaw)) {
    const id = Number(idStr);
    if (!Number.isFinite(id)) continue;
    const slug = BAND_ID_TO_SLUG[ch.bandId] || null;
    if (slug) charBandMap.set(id, slug);
  }

  // 1. Build stamps.json with 100% accurate character/band, category & voice audio mapping
  const stamps = [];

  for (const [idStr, item] of Object.entries(stampsRaw)) {
    const id = Number(idStr);
    const names = Array.isArray(item?.imageName) ? item.imageName : [];
    const jpName = names[0] || null;
    const enName = names[1] || null;
    const twName = names[2] || null;
    const cnName = names[3] || null;
    const krName = names[4] || null;
    const allNames = [jpName, cnName, enName, twName, krName].filter(Boolean);
    if (allNames.length === 0) continue;

    // IMPORTANT: On Bestdori, IDs 10000+ have CN=stamp_bilibiliXX while EN=stamp_001500
    // (two completely different server-exclusive stamps!). Never borrow EN's characterId for CN bilibili stamps.
    const isBilibili = Boolean(cnName && cnName.startsWith("stamp_bilibili"));

    let characterId = null;
    if (!isBilibili) {
      // Check CN & JP first (never let TW-remapped IDs 501-510 override CN/JP)
      for (const candidate of [cnName, jpName, enName, twName, krName]) {
        const cid = extractCharacterIdFromName(candidate);
        if (cid !== null) {
          characterId = cid;
          break;
        }
      }
    }
    const bandSlug = characterId ? charBandMap.get(characterId) || null : null;

    // Classify stamp category cleanly
    const isSpecialSeries =
      !isBilibili &&
      ((id >= 5000 && id < 10000) ||
        (id >= 994 && id <= 1015) ||
        allNames.some(
          (n) =>
            /^stamp_\d{3}S\d+/.test(n) ||
            /^stamp_(100|202|700|999)\d+/.test(n)
        ));
    const category = isBilibili
      ? "cn_ranking"
      : isSpecialSeries
        ? "special"
        : "standard";

    // Attach playable voice audio across CN / JP / TW / EN voice_stamp_rip
    const cnVoice = cnName && cnVoiceSet.has(cnName) ? `${cnName}.mp3` : undefined;
    const jpVoice = jpName && jpVoiceSet.has(jpName) ? `${jpName}.mp3` : undefined;
    const twVoice = !isBilibili && twName && twVoiceSet.has(twName) ? `${twName}.mp3` : undefined;
    const enVoice = !isBilibili && enName && enVoiceSet.has(enName) ? `${enName}.mp3` : undefined;
    const voice =
      cnVoice || jpVoice || twVoice || enVoice
        ? {
            ...(cnVoice ? { cn: cnVoice } : {}),
            ...(jpVoice ? { jp: jpVoice } : {}),
            ...(twVoice ? { tw: twVoice } : {}),
            ...(enVoice ? { en: enVoice } : {}),
          }
        : undefined;

    stamps.push({
      id,
      cn: cnName,
      tw: isBilibili ? null : twName,
      jp: isBilibili ? null : jpName,
      en: isBilibili ? null : enName,
      kr: isBilibili ? null : krName,
      characterId,
      bandSlug,
      category,
      ...(voice ? { voice } : {}),
    });
  }

  // 1b. Add missing CN Bilibili stamp_bilibili34.png
  if (!stamps.some((s) => s.cn === "stamp_bilibili34")) {
    const cnVoice = cnVoiceSet.has("stamp_bilibili34") ? "stamp_bilibili34.mp3" : undefined;
    stamps.push({
      id: 10033,
      cn: "stamp_bilibili34",
      tw: null,
      jp: null,
      en: null,
      kr: null,
      characterId: null,
      bandSlug: null,
      category: "cn_ranking",
      ...(cnVoice ? { voice: { cn: cnVoice } } : {}),
    });
  }

  // 1c. Fetch extra CN changedstamp assets (CN ranking/special Q-version changed stamps + stage/collab/aprilfool)
  const seenChangedFiles = new Set();
  let extraId = 200001;
  for (const { dir, category } of CHANGED_STAMP_DIRS) {
    try {
      const files = await fetchJson(
        `https://bestdori.com/api/explorer/cn/assets/changedstamp/${dir}.json`
      );
      if (!Array.isArray(files)) continue;
      for (const file of files) {
        if (!file.endsWith(".png") || file.includes("atlas")) continue;
        if (seenChangedFiles.has(file)) continue;
        seenChangedFiles.add(file);

        const baseName = file.replace(/\.png$/, "");
        const characterId = extractCharacterIdFromName(baseName);
        const bandSlug = characterId ? charBandMap.get(characterId) || null : null;

        // Attach known changedstamp sound effects/voices (Siamese cat Q-stamps, Roselia CN Q-stamps & Stage collab)
        const CHANGED_VOICE_MAP = {
          stamp_bilibili39_change: "cn/changedstamp/10001sound_rip/SE_SIAMESE_VOICE1.mp3",
          stamp_bilibili40_change: "cn/changedstamp/10001sound_rip/SE_SIAMESE_VOICE2.mp3",
          stamp_bilibili41_change: "cn/changedstamp/10001sound_rip/SE_SIAMESE_VOICE3.mp3",
          stamp_bilibili42_change: "cn/changedstamp/10001sound_rip/SE_SIAMESE_VOICE4.mp3",
          stamp_bilibili51_change: "cn/changedstamp/10002sound_rip/SE_FIRE_BIRD_SABI.mp3",
          stamp_bilibili52_change: "cn/changedstamp/10002sound_rip/SE_ZEAL_OF_PROUD_OUTRO.mp3",
          stamp_bilibili53_change: "cn/changedstamp/10002sound_rip/SE_FIRE_BIRD_SABI.mp3",
          stamp_bilibili54_change: "cn/changedstamp/10002sound_rip/SE_ZEAL_OF_PROUD_OUTRO.mp3",
          stamp_bilibili55_change: "cn/changedstamp/10002sound_rip/SE_PIANO_SINGLENOTE.mp3",
          stamp_016007_stage: "cn/changedstamp/002sound_rip/stage_collabo.mp3",
          stamp_017007_stage: "cn/changedstamp/003sound_rip/stage_collabo.mp3",
          stamp_018009_stage: "cn/changedstamp/004sound_rip/stage_collabo.mp3",
          stamp_019008_stage: "cn/changedstamp/005sound_rip/stage_collabo.mp3",
          stamp_020007_stage: "cn/changedstamp/006sound_rip/stage_collabo.mp3",
        };
        const customVoice = CHANGED_VOICE_MAP[baseName];

        stamps.push({
          id: extraId++,
          cn: baseName,
          tw: null,
          jp: null,
          en: null,
          kr: null,
          customPath: `cn/changedstamp/${dir}_rip/${file}`,
          characterId,
          bandSlug,
          category,
          ...(customVoice ? { voice: { custom: customVoice } } : {}),
        });
      }
    } catch {
      /* ignore optional folder error */
    }
  }

  stamps.sort((a, b) => b.id - a.id);

  // 2. Build comics.json
  const comics = [];
  for (const [idStr, item] of Object.entries(comicsRaw)) {
    const id = Number(idStr);
    const bundle = item?.assetBundleName;
    if (!bundle) continue;
    const isFourFrame = bundle.startsWith("comic_fourframe_");
    const pub = Array.isArray(item.publicStartAt) ? item.publicStartAt : [];
    const hasJp = Boolean(pub[0]);
    const hasEn = Boolean(pub[1]);
    const hasTw = Boolean(pub[2]);
    const hasCn = Boolean(pub[3]);
    const hasKr = Boolean(pub[4]);
    if (!hasJp && !hasCn && !hasEn && !hasTw && !hasKr) continue;

    const characterIds = Array.isArray(item.characterId)
      ? item.characterId.filter((x) => Number.isFinite(x))
      : [];
    const bandSlugs = Array.from(
      new Set(characterIds.map((cid) => charBandMap.get(cid)).filter(Boolean))
    );

    comics.push({
      id,
      bundle,
      type: isFourFrame ? "4koma" : "1koma",
      title: pickText(item.title),
      subTitle: pickText(item.subTitle),
      characterIds,
      bandSlugs,
      servers: {
        cn: hasCn,
        tw: hasTw,
        jp: hasJp,
        en: hasEn,
        kr: hasKr,
      },
    });
  }
  comics.sort((a, b) => b.id - a.id);

  const stampsPath = path.join(OUT_DIR, "stamps.json");
  const comicsPath = path.join(OUT_DIR, "comics.json");
  fs.writeFileSync(stampsPath, JSON.stringify(stamps));
  fs.writeFileSync(comicsPath, JSON.stringify(comics));

  const catCounts = stamps.reduce((acc, s) => {
    acc[s.category] = (acc[s.category] || 0) + 1;
    return acc;
  }, {});
  const taggedCount = stamps.filter((s) => s.characterId !== null).length;
  const voiceCount = stamps.filter((s) => Boolean(s.voice)).length;

  console.log(
    `Wrote ${stamps.length} stamps (${taggedCount} character-tagged, ${voiceCount} with voice audio, categories=${JSON.stringify(catCounts)}, ${(fs.statSync(stampsPath).size / 1024).toFixed(1)} KB) and ${comics.length} comics (${(fs.statSync(comicsPath).size / 1024).toFixed(1)} KB)`
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
