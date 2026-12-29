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

function pickText(arr) {
  if (!Array.isArray(arr)) return { zh: "", ja: "", en: "" };
  // Bestdori server order: [0]=jp, [1]=en, [2]=tw, [3]=cn, [4]=kr
  const ja = arr[0] || "";
  const en = arr[1] || ja || "";
  const zh = arr[3] || arr[2] || ja || en || "";
  return { zh, ja: ja || zh, en: en || zh };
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

  // 1. Build stamps.json
  const stamps = [];
  for (const [idStr, item] of Object.entries(stampsRaw)) {
    const id = Number(idStr);
    const names = Array.isArray(item?.imageName) ? item.imageName : [];
    const jpName = names[0] || null;
    const enName = names[1] || null;
    const twName = names[2] || null;
    const cnName = names[3] || null;
    const krName = names[4] || null;
    const primaryName = cnName || twName || jpName || enName || krName;
    if (!primaryName) continue;

    // Extract character ID from stamp_XXXYYY (first 3 digits after stamp_)
    let characterId = null;
    const m = /^stamp_(\d{3})\d+/.exec(primaryName);
    if (m) {
      const parsed = parseInt(m[1], 10);
      if (parsed >= 1 && parsed <= 45) characterId = parsed;
    }
    const bandSlug = characterId ? charBandMap.get(characterId) || null : null;

    stamps.push({
      id,
      cn: cnName,
      tw: twName,
      jp: jpName,
      en: enName,
      kr: krName,
      characterId,
      bandSlug,
    });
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

  console.log(
    `Wrote ${stamps.length} stamps (${(fs.statSync(stampsPath).size / 1024).toFixed(1)} KB) and ${comics.length} comics (${(fs.statSync(comicsPath).size / 1024).toFixed(1)} KB)`
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
