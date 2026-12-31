export type PilgrimageArea = "waseda" | "ikebukuro" | "shimokitazawa" | "live-venues";

export interface PilgrimageSpot {
  id: string;
  area: PilgrimageArea;
  name: { zh: string; ja: string; en: string };
  address: string;
  lat: number;
  lng: number;
  /** Schematic SVG map coordinates (0..800, 0..420) */
  mapX: number;
  mapY: number;
  bands: string[];
  scene: { zh: string; ja: string; en: string };
  tip: { zh: string; ja: string; en: string };
}

export const PILGRIMAGE_AREAS: Record<
  PilgrimageArea,
  { color: string; label: { zh: string; ja: string; en: string } }
> = {
  waseda: {
    color: "#ff5522",
    label: { zh: "早稻田・户山 (Popipa)", ja: "早稲田・戸山", en: "Waseda & Toyama" },
  },
  ikebukuro: {
    color: "#3388bb",
    label: { zh: "池袋・丰岛 (MyGO!!!!!)", ja: "池袋・豊島区", en: "Ikebukuro (MyGO!!!!!)" },
  },
  shimokitazawa: {
    color: "#e63946",
    label: { zh: "下北沢・世田谷 (Afterglow)", ja: "下北沢・世田谷", en: "Shimokitazawa" },
  },
  "live-venues": {
    color: "#8b5cf6",
    label: { zh: "武道馆・涩谷・Live 圣地", ja: "武道館・ライブ聖地", en: "Budokan & Live Venues" },
  },
};

export const PILGRIMAGE_SPOTS: PilgrimageSpot[] = [
  {
    id: "sunshine-aquarium",
    area: "ikebukuro",
    name: { zh: "阳光水族馆（Sunshine Aquarium）", ja: "サンシャイン水族館", en: "Sunshine Aquarium" },
    address: "東京都豊島区東池袋3-1 サンシャインシティ ワールドインポートマートビル屋上",
    lat: 35.7289,
    lng: 139.7195,
    mapX: 430,
    mapY: 110,
    bands: ["mygo"],
    scene: {
      zh: "《BanG Dream! It's MyGO!!!!!》名场面：高松灯最爱的企鹅水槽、灯与爱音互相倾诉心事的治愈圣地。",
      ja: "アニメ『It's MyGO!!!!!』で燈が通う水族館。ペンギン水槽や愛音との語らいの名シーン。",
      en: "Tomori's beloved penguin sanctuary in It's MyGO!!!!!, where she and Anon share heartfelt moments.",
    },
    tip: {
      zh: "建议提前在官网预约入场时段，屋顶露天企鹅池在傍晚拍照最有动画氛围。",
      ja: "事前Web予約がおすすめ。夕方の「天空のペンギン」水槽は雰囲気抜群。",
      en: "Book timed tickets online in advance; golden hour at the rooftop penguin tank matches the anime mood.",
    },
  },
  {
    id: "chitose-bridge",
    area: "ikebukuro",
    name: { zh: "千登世桥 & 鬼子母神前站", ja: "千登世橋・鬼子母神前停留場", en: "Chitose Bridge & Kishibojinmae" },
    address: "東京都豊島区目白1丁目 / 雑司が谷",
    lat: 35.7204,
    lng: 139.7131,
    mapX: 385,
    mapY: 155,
    bands: ["mygo", "poppin-party"],
    scene: {
      zh: "MyGO!!!!! 动画中多次出现的经典铁桥与下方穿行的都电荒川线，也是联系池袋与早稻田的视觉纽带。",
      ja: "MyGO!!!!!作中で何度も描かれる印象的な橋と都電荒川線の風景。",
      en: "Recurring iconic bridge in It's MyGO!!!!! overlooking the Toden Arakawa tram line.",
    },
    tip: {
      zh: "从副都心线杂司谷站或都电鬼子母神前站步行 3 分钟即可抵达，可顺路连游早稻田。",
      ja: "都電鬼子母神前駅から徒歩3分。早稲田方面への徒歩巡礼ルートに最適。",
      en: "3-minute walk from Kishibojinmae Station; pairs effortlessly with a Waseda walking loop.",
    },
  },
  {
    id: "asukayama-park",
    area: "ikebukuro",
    name: { zh: "飞鸟山公园 & 单轨电车", ja: "飛鳥山公園・アスカルゴ", en: "Asukayama Park & Monorail" },
    address: "東京都北区王子1-1-3",
    lat: 35.7503,
    lng: 139.7377,
    mapX: 505,
    mapY: 74,
    bands: ["mygo", "poppin-party"],
    scene: {
      zh: "MyGO!!!!! 与 Poppin'Party 动画均有登场的经典公园与免费小单轨电车（Asukargo），春季樱花极美。",
      ja: "MyGO!!!!!・ポピパ双方のアニメに登場する公園と無料モノレール「アスカルゴ」。",
      en: "Featured in both Poppin'Party and MyGO!!!!! anime, famous for its free hillside monorail.",
    },
    tip: {
      zh: "搭乘都电荒川线至飞鸟山站下车即达，山顶长椅与步天桥皆是打卡机位。",
      ja: "都電「飛鳥山」電停すぐ。山頂のベンチや歩道橋からの眺めが定番カット。",
      en: "Take the Toden Arakawa tram to Asukayama Stop; the hilltop benches and footbridge are key photo spots.",
    },
  },
  {
    id: "toden-waseda",
    area: "waseda",
    name: { zh: "都电荒川线・早稻田站", ja: "都電荒川線 早稲田停留場", en: "Toden Waseda Station" },
    address: "東京都新宿区西早稲田1-19",
    lat: 35.7115,
    lng: 139.7186,
    mapX: 395,
    mapY: 205,
    bands: ["poppin-party", "afterglow"],
    scene: {
      zh: "《BanG Dream!》第一季 OP/ED 与日常通勤最高频出现的复古路面电车终点站，香澄等人的青春起点。",
      ja: "アニメ1期から幾度となく登場する都電の終点。香澄たちの日常の象徴。",
      en: "The nostalgic streetcar terminal seen across BanG Dream! Season 1 OP/ED and daily scenes.",
    },
    tip: {
      zh: "可以买一张都电一日券（400日元），沿线一口气打卡早稻田、面影桥、鬼子母神前和飞鸟山。",
      ja: "都電一日乗車券を使うと早稲田〜面影橋〜飛鳥山を効率よく巡れます。",
      en: "Grab a ¥400 Toden One-Day Pass to hop smoothly between Waseda, Omokagebashi, and Asukayama.",
    },
  },
  {
    id: "edogawa-park",
    area: "waseda",
    name: { zh: "神田川・江户川公园 & 面影桥", ja: "江戸川公園・面影橋", en: "Edogawa Park & Omokagebashi" },
    address: "東京都文京区関口2-1",
    lat: 35.7128,
    lng: 139.7267,
    mapX: 445,
    mapY: 215,
    bands: ["poppin-party"],
    scene: {
      zh: "香澄与有咲散步、成员们排练后谈心的神田川河畔与樱花步桥。",
      ja: "香澄や有咲が歩く神田川沿いの公園。春は桜並木が圧巻。",
      en: "Peaceful Kanda River walkway where Kasumi and Arisa stroll and talk after practice.",
    },
    tip: {
      zh: "从都电早稻田站沿神田川向东步行约 8 分钟即可到达，安静且适合慢游。",
      ja: "早稲田電停から神田川沿いを東へ徒歩約8分。",
      en: "An easy 8-minute riverside walk east from Toden Waseda Station.",
    },
  },
  {
    id: "shimokitazawa-shelter",
    area: "shimokitazawa",
    name: { zh: "下北沢南口商店街 & Live House 街区", ja: "下北沢南口商店街・ライブハウス街", en: "Shimokitazawa Live House District" },
    address: "東京都世田谷区北沢2丁目",
    lat: 35.6616,
    lng: 139.6677,
    mapX: 205,
    mapY: 325,
    bands: ["afterglow", "poppin-party", "mygo"],
    scene: {
      zh: "邦邦 Live House 文化与 Afterglow 放学后夕阳街道的灵感来源地，聚集大量独立乐队 Live House 与中古乐器店。",
      ja: "Afterglowの街並みやバンドリ！のライブハウス文化の聖地。楽器店や古着屋が並ぶ。",
      en: "Heart of Tokyo's indie band scene inspiring Afterglow's sunset streets and iconic Live Houses.",
    },
    tip: {
      zh: "傍晚时分逛逛中古唱片店和乐器店，在茶沢通感受最纯正的“夕阳下的摇滚”氛围。",
      ja: "夕暮れの茶沢通り散策とライブハウス巡りがおすすめ。",
      en: "Visit around sunset to browse vintage guitar shops and feel Afterglow's signature atmosphere.",
    },
  },
  {
    id: "nippon-budokan",
    area: "live-venues",
    name: { zh: "日本武道馆（Nippon Budokan）", ja: "日本武道館", en: "Nippon Budokan" },
    address: "東京都千代田区北の丸公園2-3",
    lat: 35.6933,
    lng: 139.7499,
    mapX: 565,
    mapY: 255,
    bands: ["poppin-party", "roselia", "raise-a-suilen", "mygo"],
    scene: {
      zh: "BanG Dream! 现实乐队与动画共同的梦想舞台：Poppin'Party 4th Live、7th Live 三日连演、MyGO!!!!! 等传说现场均在此诞生。",
      ja: "ポピパ・Roselia・RAS・MyGO!!!!! など数々の伝説的リアルライブが開催された夢の聖地。",
      en: "The legendary dream stage for Poppin'Party, Roselia, RAS, and MyGO!!!!! real-world concerts.",
    },
    tip: {
      zh: "九段下站 2 号口出站步行 5 分钟，金色洋葱头屋顶与北之丸公园大门必拍。",
      ja: "九段下駅2番出口から徒歩5分。象徴的な大屋根はファン必撮。",
      en: "5 minutes from Kudanshita Station Exit 2; capture the iconic golden onion spire at the main gate.",
    },
  },
  {
    id: "shibuya-scramble",
    area: "live-venues",
    name: { zh: "涩谷全向十字路口 & 乐器街", ja: "渋谷スクランブル交差点・楽器街", en: "Shibuya Scramble & Music District" },
    address: "東京都渋谷区道玄坂2-2",
    lat: 35.6595,
    lng: 139.7005,
    mapX: 330,
    mapY: 315,
    bands: ["pastel-palettes", "raise-a-suilen", "roselia"],
    scene: {
      zh: "动画与手游剧情中频繁出现的都市舞台、大屏联动广告与乐器行圣地（ESP 乐器馆等）。",
      ja: "コラボ広告やメンバーの買い物・楽器選びの舞台として定番の渋谷エリア。",
      en: "Frequent backdrop for city episodes, giant promo screens, and ESP signature instrument shops.",
    },
    tip: {
      zh: "顺路可打卡御茶之水或涩谷的 ESP 乐器店，常年展出邦邦各乐队成员同款定制吉他与贝斯。",
      ja: "ESP渋谷・お茶の水のバンドリ！コラボギター展示も必見。",
      en: "Stop by ESP's Shibuya or Ochanomizu showroom to see official BanG Dream! signature guitars up close.",
    },
  },
];
