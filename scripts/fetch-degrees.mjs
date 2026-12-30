import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUT_DIR = path.resolve(__dirname, "../web/public/data");

// Keep iconic ranking tiers + all normal & try_clear degrees so JSON stays compact & fast
const KEEP_RANKS = new Set([
  "none",
  "1",
  "10",
  "100",
  "1000",
  "normal",
  "extra",
  "grade_platinum",
  "grade_gold",
  "grade_silver",
]);

function pickText(arr) {
  if (!Array.isArray(arr)) return { zh: "", ja: "", en: "" };
  // Bestdori order: [0]=jp, [1]=en, [2]=tw, [3]=cn, [4]=kr
  const ja = arr[0] || "";
  const en = arr[1] || ja || "";
  const zh = arr[3] || arr[2] || ja || en || "";
  return { zh, ja: ja || zh, en: en || zh };
}

async function main() {
  fs.mkdirSync(OUT_DIR, { recursive: true });
  const res = await fetch("https://bestdori.com/api/degrees/all.3.json");
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const raw = await res.json();

  const degrees = [];
  for (const [idStr, item] of Object.entries(raw)) {
    const id = Number(idStr);
    if (!Number.isFinite(id)) continue;

    const types = Array.isArray(item.degreeType) ? item.degreeType : [];
    const type = types[3] || types[0] || types[2] || types[1] || types[4] || "normal";

    const ranks = Array.isArray(item.rank) ? item.rank : [];
    const rank = ranks[3] || ranks[0] || ranks[2] || ranks[1] || ranks[4] || "none";

    if ((type === "event_point" || type === "score_ranking") && !KEEP_RANKS.has(rank)) {
      continue;
    }

    const bases = Array.isArray(item.baseImageName) ? item.baseImageName : [];
    const cnBase = bases[3] || null;
    const jpBase = bases[0] || null;
    const twBase = bases[2] || null;
    const enBase = bases[1] || null;
    if (!cnBase && !jpBase && !twBase && !enBase) continue;

    const icons = Array.isArray(item.iconImageName) ? item.iconImageName : [];
    const icon = icons[3] || icons[0] || icons[2] || icons[1] || null;
    const cleanIcon = icon && icon !== "none" ? icon : null;

    const name = pickText(item.degreeName);
    if (!name.zh && !name.ja && !name.en) continue;

    degrees.push({
      id,
      type,
      rank,
      name,
      cn: cnBase,
      jp: jpBase,
      tw: twBase,
      en: enBase,
      ...(cleanIcon ? { icon: cleanIcon } : {}),
    });
  }

  degrees.sort((a, b) => b.id - a.id);

  const outPath = path.join(OUT_DIR, "degrees.json");
  fs.writeFileSync(outPath, JSON.stringify(degrees));

  const counts = degrees.reduce((acc, d) => {
    acc[d.type] = (acc[d.type] || 0) + 1;
    return acc;
  }, {});
  console.log(
    `Wrote ${degrees.length} degrees (${(fs.statSync(outPath).size / 1024).toFixed(1)} KB), types=${JSON.stringify(counts)}`
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
