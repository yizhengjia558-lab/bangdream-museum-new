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
  // Standard, special S-series (stamp_026S02), EN bilibili mirror (stamp_001500), stage/satan (stamp_016007_stage)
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

async function main() {
  fs.mkdirSync(OUT_DIR, { recursive: true });

  const [charsRaw, stampsRaw, comicsRaw] = await Promise.all([
    fetchJson("https://bestdori.com/api/characters/all.2.json"),
    fetchJson("https://bestdori.com/api/stamps/all.2.json"),
    fetchJson("https://bestdori.com/api/comics/all.5.json"),
  ]);

  const charBandMap = new Map();
  for (const [idStr, ch] of Object.entries(charsRaw)) {
    const id = Number(idStr);
    if (!Number.isFinite(id)) continue;
    const slug = BAND_ID_TO_SLUG[ch.bandId] || null;
    if (slug) charBandMap.set(id, slug);
  }

  // 1. Build stamps.json with accurate character/band & category classification
  const stamps = [];
  const bilibiliCharLookup = new Map();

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

    // Prioritize JP/CN/EN before TW so TW-remapped IDs (501-510) don't pollute main characterId
    let characterId = null;
    for (const candidate of [jpName, cnName, enName, twName, krName]) {
      const cid = extractCharacterIdFromName(candidate);
      if (cid !== null) {
        characterId = cid;
        break;
      }
    }
    const bandSlug = characterId ? charBandMap.get(characterId) || null : null;

    // Classify stamp category cleanly
    const isBilibili = Boolean(cnName && cnName.startsWith("stamp_bilibili"));
    const isSpecialSeries =
      id >= 5000 && id < 10000
        ? true
        : (id >= 994 && id <= 1015) ||
          allNames.some(
            (n) =>
              /^stamp_\d{3}S\d+/.test(n) ||
              /^stamp_(100|202|700|999)\d+/.test(n)
          );
    const category = isBilibili
      ? "cn_ranking"
      : isSpecialSeries
        ? "special"
        : "standard";

    if (cnName && cnName.startsWith("stamp_bilibili") && characterId) {
      bilibiliCharLookup.set(cnName, { characterId, bandSlug });
    }

    stamps.push({
      id,
      cn: cnName,
      tw: twName,
      jp: jpName,
      en: enName,
      kr: krName,
      characterId,
      bandSlug,
      category,
    });
  }

  // 1b. Add missing CN Bilibili stamp_bilibili34.png (exists in Bestdori CN stamp/01_rip but omitted from all.2.json)
  if (!stamps.some((s) => s.cn === "stamp_bilibili34")) {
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
        let characterId = extractCharacterIdFromName(baseName);
        let bandSlug = characterId ? charBandMap.get(characterId) || null : null;

        // Inherit characterId from base bilibili stamp if available (e.g., stamp_bilibili39_change -> stamp_bilibili39)
        if (!characterId && baseName.endsWith("_change")) {
          const orig = baseName.replace(/_change$/, "");
          const inherited = bilibiliCharLookup.get(orig);
          if (inherited) {
            characterId = inherited.characterId;
            bandSlug = inherited.bandSlug;
          }
        }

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

  console.log(
    `Wrote ${stamps.length} stamps (${taggedCount} character-tagged, categories=${JSON.stringify(catCounts)}, ${(fs.statSync(stampsPath).size / 1024).toFixed(1)} KB) and ${comics.length} comics (${(fs.statSync(comicsPath).size / 1024).toFixed(1)} KB)`
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
