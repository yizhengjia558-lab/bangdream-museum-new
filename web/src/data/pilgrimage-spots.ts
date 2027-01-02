export type PilgrimageArea = "ikebukuro" | "waseda" | "shimokitazawa" | "live-venues";

export interface PilgrimageSpot {
  id: string;
  area: PilgrimageArea;
  image: string;
  photoCaption: { zh: string; ja: string; en: string };
  name: { zh: string; ja: string; en: string };
  address: string;
  station: { zh: string; ja: string; en: string };
  bestTime: { zh: string; ja: string; en: string };
  episodes: string[];
  lat: number;
  lng: number;
  /** Schematic SVG map coordinates (0..760, 0..400) */
  mapX: number;
  mapY: number;
  bands: string[];
  scene: { zh: string; ja: string; en: string };
  tip: { zh: string; ja: string; en: string };
}

export interface PilgrimageRoute {
  id: string;
  color: string;
  duration: { zh: string; ja: string; en: string };
  title: { zh: string; ja: string; en: string };
  desc: { zh: string; ja: string; en: string };
  spotIds: string[];
}

export const PILGRIMAGE_AREAS: Record<
  PilgrimageArea,
  { color: string; label: { zh: string; ja: string; en: string } }
> = {
  ikebukuro: {
    color: "#3388bb",
    label: { zh: "池袋・丰岛 (MyGO!!!!!)", ja: "池袋・豊島区", en: "Ikebukuro (MyGO!!!!!)" },
  },
  waseda: {
    color: "#ff5522",
    label: { zh: "早稻田・户山 (Popipa)", ja: "早稲田・戸山", en: "Waseda & Toyama" },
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

export const PILGRIMAGE_ROUTES: PilgrimageRoute[] = [
  {
    id: "mygo-toden",
    color: "#3388bb",
    duration: { zh: "约 5–6 小时（一日游）", ja: "約5〜6時間（1日コース）", en: "5–6 hrs (Full Day)" },
    title: {
      zh: "路线 A：MyGO!!!!! × 都电荒川线经典串联",
      ja: "コースA：MyGO!!!!! × 都電荒川線 定番巡礼",
      en: "Route A: MyGO!!!!! & Toden Arakawa Full Loop",
    },
    desc: {
      zh: "买一张都电荒川线一日券（400日元），从池袋水族馆出发一路逛完 Sunshine 60、大冢、飞鸟山、千登世桥与早稻田。",
      ja: "都電一日乗車券を使い、池袋〜大塚〜飛鳥山〜千登世橋〜早稲田を一気に巡る王道ルート。",
      en: "Grab a ¥400 Toden One-Day Pass to link Ikebukuro, Otsuka, Asukayama, Chitose Bridge, and Waseda.",
    },
    spotIds: [
      "sunshine-aquarium",
      "ikebukuro-sunshine",
      "otsuka-station",
      "asukayama-park",
      "chitose-bridge",
      "toden-waseda",
    ],
  },
  {
    id: "popipa-waseda",
    color: "#ff5522",
    duration: { zh: "约 2.5–3 小时（半日漫步）", ja: "約2.5〜3時間（半日散策）", en: "2.5–3 hrs (Half Day)" },
    title: {
      zh: "路线 B：Poppin'Party 早稻田青春河畔线",
      ja: "コースB：ポピパ 早稲田・神田川 散策",
      en: "Route B: Poppin'Party Waseda & Kanda River Walk",
    },
    desc: {
      zh: "沿着神田川与路面电车轨道漫步，从高田马场一路走到早稻田与面影桥，重温第一季香澄与伙伴们的闪耀日常。",
      ja: "高田馬場〜早稲田〜神田川沿いを辿り、アニメ1期のキラキラドキドキな日常を追体験。",
      en: "Stroll from Takadanobaba along the Kanda River and tram tracks to relive Poppin'Party's iconic Season 1 moments.",
    },
    spotIds: ["takadanobaba", "toden-waseda", "edogawa-park", "chitose-bridge"],
  },
  {
    id: "rock-live-tour",
    color: "#e63946",
    duration: { zh: "约 4.5–5 小时（午后至夜晚）", ja: "約4.5〜5時間（午後〜夜）", en: "4.5–5 hrs (Afternoon–Night)" },
    title: {
      zh: "路线 C：下北沢摇滚 × 涩谷乐器 × 武道馆 × 秋叶原",
      ja: "コースC：下北沢・渋谷・武道館・秋葉原",
      en: "Route C: Shimokitazawa, Shibuya, Budokan & Akihabara",
    },
    desc: {
      zh: "午后逛下北沢 Live House 与涩谷 ESP 乐器馆，打卡日本武道馆后顺路到秋叶原收邦邦官方周边与联名店。",
      ja: "下北沢でライブハウス文化を体感し、渋谷・武道館・秋葉原のグッズ聖地まで巡る充実コース。",
      en: "Explore Shimokitazawa live houses, Shibuya guitar shops, Nippon Budokan, and finish with goods shopping in Akihabara.",
    },
    spotIds: ["shimokitazawa-shelter", "shibuya-scramble", "nippon-budokan", "akihabara"],
  },
];

export function haversineKm(a: { lat: number; lng: number }, b: { lat: number; lng: number }): number {
  const R = 6371;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const x =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(x), Math.sqrt(1 - x));
}

export const PILGRIMAGE_SPOTS: PilgrimageSpot[] = [
  {
    id: "sunshine-aquarium",
    area: "ikebukuro",
    image: "/images/pilgrimage/sunshine-aquarium.jpg",
    photoCaption: {
      zh: "东京都丰岛区・阳光水族馆实景",
      ja: "サンシャイン水族館（東池袋）",
      en: "Sunshine Aquarium, Higashi-Ikebukuro",
    },
    name: { zh: "阳光水族馆（Sunshine Aquarium）", ja: "サンシャイン水族館", en: "Sunshine Aquarium" },
    address: "東京都豊島区東池袋3-1 サンシャインシティ ワールドインポートマートビル屋上",
    station: {
      zh: "JR 池袋站东口 步行 8 分钟 / 东池袋站 步行 3 分钟",
      ja: "池袋駅東口 徒歩8分 / 東池袋駅 徒歩3分",
      en: "Ikebukuro Sta. East Exit (8 min walk)",
    },
    bestTime: { zh: "傍晚 16:30–18:00（蓝调时刻天空企鹅池最出片）", ja: "夕方16:30〜18:00", en: "16:30–18:00 Golden Hour" },
    episodes: ["It's MyGO!!!!! EP.1", "EP.3", "EP.7"],
    lat: 35.7289,
    lng: 139.7195,
    mapX: 405,
    mapY: 112,
    bands: ["mygo"],
    scene: {
      zh: "《BanG Dream! It's MyGO!!!!!》灵魂圣地：高松灯最喜欢的屋顶露天「天空企鹅」水槽，也是灯与爱音互换创可贴、倾诉心事的治愈起点。",
      ja: "アニメ『It's MyGO!!!!!』で燈が通う水族館。「天空のペンギン」水槽や愛音との語らいの名シーンの舞台。",
      en: "Tomori's beloved rooftop penguin sanctuary in It's MyGO!!!!!, where she and Anon open up to each other.",
    },
    tip: {
      zh: "周末与节假日需提前在官网预约入场时段；出口纪念品店还能买到同款企鹅周边。",
      ja: "土日祝は事前Web予約がおすすめ。ショップでペンギングッズも人気。",
      en: "Book timed tickets online on weekends; don't miss the penguin souvenirs at the exit shop.",
    },
  },
  {
    id: "ikebukuro-sunshine",
    area: "ikebukuro",
    image: "/images/pilgrimage/ikebukuro-sunshine.jpg",
    photoCaption: {
      zh: "池袋东口・Sunshine 60 通商店街实景",
      ja: "池袋サンシャイン60通り",
      en: "Sunshine 60 Street, Ikebukuro",
    },
    name: { zh: "池袋 Sunshine 60 通商圈", ja: "池袋サンシャイン60通り", en: "Ikebukuro Sunshine 60 Street" },
    address: "東京都豊島区東池袋1丁目",
    station: {
      zh: "JR 池袋站 35 号出口 步行 2 分钟",
      ja: "JR池袋駅 35番出口 徒歩2分",
      en: "JR Ikebukuro Sta. Exit 35 (2 min walk)",
    },
    bestTime: { zh: "下午或入夜亮灯后（霓虹招牌最具动画感）", ja: "夕方〜夜（ネオン点灯後）", en: "Late afternoon or evening" },
    episodes: ["It's MyGO!!!!! EP.2", "EP.5", "EP.10"],
    lat: 35.7295,
    lng: 139.7156,
    mapX: 350,
    mapY: 120,
    bands: ["mygo"],
    scene: {
      zh: "MyGO!!!!! 成员放学后逛街、买乐器、喝咖啡与偶遇的高频街景主干道，也是前往阳光水族馆的必经之路。",
      ja: "MyGO!!!!!メンバーが放課後に歩く池袋の中心ストリート。サンシャイン水族館への通り道。",
      en: "Bustling Ikebukuro avenue featured throughout MyGO!!!!!'s after-school hangouts and walks to the aquarium.",
    },
    tip: {
      zh: "沿途顺路可以逛 Animate 池袋总店（世界最大级动漫周边店），邦邦与 MyGO 专区非常齐全。",
      ja: "近くのアニメイト池袋本店はバンドリ！グッズの品揃えも抜群。",
      en: "Stop by Animate Ikebukuro Flagship nearby for an extensive BanG Dream! & MyGO!!!!! goods section.",
    },
  },
  {
    id: "otsuka-station",
    area: "ikebukuro",
    image: "/images/pilgrimage/otsuka-station.jpg",
    photoCaption: {
      zh: "JR 大冢站 & 都电荒川线大冢站前实景",
      ja: "大塚駅・都電大塚駅前停留場",
      en: "Otsuka Station & Toden Tram Stop",
    },
    name: { zh: "大冢站周边（Live House RiNG 原型区）", ja: "大塚駅周辺（RiNGエリア）", en: "Otsuka Station & RiNG Area" },
    address: "東京都豊島区南大塚3-33",
    station: {
      zh: "JR 山手线大冢站 / 都电荒川线大冢站前 直达",
      ja: "JR山手線 大塚駅 / 都電 大塚駅前 すぐ",
      en: "JR Yamanote Otsuka Sta. / Toden Otsuka-ekimae",
    },
    bestTime: { zh: "白天至黄昏（可拍山手线与都电立体交汇）", ja: "日中〜夕暮れ", en: "Daytime to dusk" },
    episodes: ["It's MyGO!!!!! EP.1–13", "Ave Mujica"],
    lat: 35.7318,
    lng: 139.7285,
    mapX: 460,
    mapY: 112,
    bands: ["mygo", "afterglow"],
    scene: {
      zh: "MyGO!!!!! 日常排练、椎名立希与宇田川巴打工的 Live House「RiNG」即以大冢站周边商圈为地理原型。",
      ja: "MyGO!!!!!の活動拠点・ライブハウス「RiNG」のモデルとなった大塚駅周辺エリア。",
      en: "Real-world neighborhood inspiring Live House RiNG, MyGO!!!!!'s rehearsal hub where Taki and Tomoe work.",
    },
    tip: {
      zh: "从大冢站南口广场可以拍到红色复古都电穿行高架下的标志性构图，往北坐电车 10 分钟即达飞鸟山。",
      ja: "南口広場の都電高架下は撮影スポット。ここから飛鳥山へ都電で10分。",
      en: "Great photo angle of the vintage tram passing under the JR overpass; 10 min by tram to Asukayama.",
    },
  },
  {
    id: "asukayama-park",
    area: "ikebukuro",
    image: "/images/pilgrimage/asukayama-park.jpg",
    photoCaption: {
      zh: "北区王子・飞鸟山公园实景",
      ja: "飛鳥山公園（北区王子）",
      en: "Asukayama Park, Kita-ku",
    },
    name: { zh: "飞鸟山公园 & 免费单轨电车", ja: "飛鳥山公園・アスカルゴ", en: "Asukayama Park & Monorail" },
    address: "東京都北区王子1-1-3",
    station: {
      zh: "JR 王子站中央口 / 都电荒川线飞鸟山站 步行 1 分钟",
      ja: "JR王子駅・都電 飛鳥山停留場 徒歩1分",
      en: "JR Oji Sta. / Toden Asukayama Stop (1 min)",
    },
    bestTime: { zh: "上午或 3–4 月樱花季（单轨电车 10:00–16:00 运行）", ja: "10:00〜16:00（アスカルゴ運行時間）", en: "10:00–16:00 (Monorail hours)" },
    episodes: ["It's MyGO!!!!! EP.3", "Poppin'Party S1"],
    lat: 35.7503,
    lng: 139.7377,
    mapX: 525,
    mapY: 66,
    bands: ["mygo", "poppin-party"],
    scene: {
      zh: "MyGO!!!!! 与 Poppin'Party 跨世代动画共同取景的经典山丘公园，拥有可爱的小型免费单轨电车「Asukargo」与俯瞰铁道的步天桥。",
      ja: "MyGO!!!!!とポピパ双方のアニメに登場する公園。無料モノレール「アスカルゴ」と歩道橋が定番カット。",
      en: "Featured in both Poppin'Party and MyGO!!!!!, famous for its free hillside monorail and rail-view footbridge.",
    },
    tip: {
      zh: "山脚免费单轨电车「アスカルゴ」运行时间约 10:00–16:00，只需 2 分钟就能轻松登顶。",
      ja: "モノレールは約2分で山頂へ到着。山頂のベンチや桜並木も必見。",
      en: "Ride the free Asukargo monorail (10:00–16:00) for a 2-minute trip to the hilltop benches.",
    },
  },
  {
    id: "chitose-bridge",
    area: "ikebukuro",
    image: "/images/pilgrimage/chitose-bridge.jpg",
    photoCaption: {
      zh: "丰岛区目白・千登世桥实景",
      ja: "千登世橋（豊島区目白）",
      en: "Chitose Bridge, Mejiro",
    },
    name: { zh: "千登世桥 & 鬼子母神前站", ja: "千登世橋・鬼子母神前停留場", en: "Chitose Bridge & Kishibojinmae" },
    address: "東京都豊島区目白1丁目 / 雑司が谷",
    station: {
      zh: "副都心线杂司谷站 / 都电鬼子母神前站 步行 3 分钟",
      ja: "副都心線 雑司が谷駅・都電 鬼子母神前 徒歩3分",
      en: "Zoshigaya / Toden Kishibojinmae (3 min walk)",
    },
    bestTime: { zh: "晴朗午后（俯拍明治通与都电穿桥的经典视角）", ja: "晴れた午後", en: "Sunny afternoon" },
    episodes: ["It's MyGO!!!!! OP", "EP.3", "EP.9"],
    lat: 35.7204,
    lng: 139.7131,
    mapX: 385,
    mapY: 162,
    bands: ["mygo", "poppin-party"],
    scene: {
      zh: "MyGO!!!!! 动画中反复出现的标志性拱桥与下方穿行的都电荒川线，也是连接池袋（MyGO）与早稻田（Popipa）的地理枢纽。",
      ja: "MyGO!!!!!作中で何度も描かれる印象的な橋と都電荒川線の風景。池袋と早稲田を繋ぐ要所。",
      en: "Recurring arched bridge in It's MyGO!!!!! overlooking the Toden tram, bridging Ikebukuro and Waseda.",
    },
    tip: {
      zh: "站在桥上栏杆处即可拍到与动画高度一致的纵深构图，从这里步行 12 分钟就能直达都电早稻田站。",
      ja: "橋の上から明治通りを見下ろす構図が定番。早稲田駅まで徒歩約12分。",
      en: "Shoot along Meiji-dori from the bridge railing; Waseda Tram Station is an easy 12-minute walk south.",
    },
  },
  {
    id: "toden-waseda",
    area: "waseda",
    image: "/images/pilgrimage/toden-waseda.jpg",
    photoCaption: {
      zh: "新宿区・都电荒川线早稻田站实景",
      ja: "都電荒川線 早稲田停留場",
      en: "Toden Arakawa Waseda Terminal",
    },
    name: { zh: "都电荒川线・早稻田站", ja: "都電荒川線 早稲田停留場", en: "Toden Waseda Station" },
    address: "東京都新宿区西早稲田1-19",
    station: {
      zh: "都电荒川线终点 早稻田站 / 东西线早稻田站 步行 7 分钟",
      ja: "都電荒川線 早稲田停留場 すぐ",
      en: "Toden Arakawa Waseda Terminal",
    },
    bestTime: { zh: "清晨或傍晚（复古路面电车进站光影极美）", ja: "朝または夕方", en: "Morning or golden hour" },
    episodes: ["BanG Dream! S1 OP/ED", "S2", "Film Live"],
    lat: 35.7115,
    lng: 139.7186,
    mapX: 398,
    mapY: 210,
    bands: ["poppin-party", "afterglow"],
    scene: {
      zh: "《BanG Dream!》第一季 OP/ED 与香澄日常通勤最高频出现的复古路面电车终点站，整个邦邦企划的青春起点。",
      ja: "アニメ1期から幾度となく登場する都電の終点。香澄たちのキラキラドキドキな日常の象徴。",
      en: "Nostalgic streetcar terminal seen across BanG Dream! Season 1 OP/ED — the birthplace of Kasumi's story.",
    },
    tip: {
      zh: "在站台可以直接向司机购买 400 日元「都电一日乘车券」，一整天无限次上下车巡礼最划算。",
      ja: "車内で買える「都電一日乗車券（400円）」が巡礼の強い味方。",
      en: "Buy the ¥400 Toden One-Day Pass directly from the tram driver for unlimited hops along the line.",
    },
  },
  {
    id: "edogawa-park",
    area: "waseda",
    image: "/images/pilgrimage/edogawa-park.jpg",
    photoCaption: {
      zh: "文京区・神田川与面影桥沿岸实景",
      ja: "神田川・面影橋（文京区）",
      en: "Kanda River & Omokagebashi",
    },
    name: { zh: "神田川・江户川公园 & 面影桥", ja: "江戸川公園・面影橋", en: "Edogawa Park & Omokagebashi" },
    address: "東京都文京区関口2-1",
    station: {
      zh: "都电荒川线面影桥站 步行 2 分钟 / 有乐町线江户川桥站 步行 4 分钟",
      ja: "都電 面影橋 徒歩2分 / 江戸川橋駅 徒歩4分",
      en: "Toden Omokagebashi (2 min) / Edogawabashi (4 min)",
    },
    bestTime: { zh: "春季樱花盛开时或午后河畔漫步", ja: "春の桜シーズン・穏やかな午後", en: "Spring cherry blossoms or quiet afternoon" },
    episodes: ["BanG Dream! S1 EP.1–4", "S3"],
    lat: 35.7128,
    lng: 139.7267,
    mapX: 454,
    mapY: 214,
    bands: ["poppin-party"],
    scene: {
      zh: "户山香澄与市谷有咲放学散步、成员们排练后谈心的神田川河畔与面影桥，春日两旁樱花垂入河面宛如画卷。",
      ja: "香澄や有咲が歩く神田川沿いの公園と面影橋。春は桜並木が川面を彩る絶景スポット。",
      en: "Peaceful Kanda River walkway and Omokagebashi bridge where Kasumi and Arisa talk after practice.",
    },
    tip: {
      zh: "从都电早稻田站沿神田川向东散步约 8 分钟即可串游面影桥与江户川公园，非常安静惬意。",
      ja: "早稲田電停から神田川沿いを東へ徒歩約8分の心地よい散策コース。",
      en: "An easy 8-minute riverside stroll east from Waseda Station links Omokagebashi and Edogawa Park.",
    },
  },
  {
    id: "shimokitazawa-shelter",
    area: "shimokitazawa",
    image: "/images/pilgrimage/shimokitazawa-shelter.jpg",
    photoCaption: {
      zh: "世田谷区・下北沢复古商店街实景",
      ja: "下北沢 商店街（世田谷区）",
      en: "Shimokitazawa Shopping Street",
    },
    name: { zh: "下北沢南口商店街 & Live House 街区", ja: "下北沢南口商店街・ライブハウス街", en: "Shimokitazawa Live House District" },
    address: "東京都世田谷区北沢2丁目",
    station: {
      zh: "小田急线 / 京王井之头线下北沢站 东口/西南口 步行 2 分钟",
      ja: "小田急線・京王井の頭線 下北沢駅 徒歩2分",
      en: "Shimokitazawa Sta. (Odakyu / Keio Inokashira)",
    },
    bestTime: { zh: "16:00–19:00（傍晚夕阳 + 街头乐队氛围最浓）", ja: "16:00〜19:00（夕焼けの時間帯）", en: "16:00–19:00 Sunset Rock Vibe" },
    episodes: ["Afterglow 乐队剧情", "Live House 文化原型"],
    lat: 35.6616,
    lng: 139.6677,
    mapX: 195,
    mapY: 326,
    bands: ["afterglow", "poppin-party", "mygo"],
    scene: {
      zh: "东京独立乐队圣地与 Afterglow「夕阳下的放学后摇滚」灵感街区，聚集大量历史悠久的地下 Live House、中古吉他行与黑胶唱片店。",
      ja: "Afterglowの街並みやバンドリ！のライブハウス文化の聖地。楽器店・レコード屋・古着屋が並ぶ。",
      en: "Heart of Tokyo's indie band scene inspiring Afterglow's sunset streets, filled with live houses and guitar shops.",
    },
    tip: {
      zh: "沿着南口商店街与茶沢通漫步，顺便打卡地下 Live House 入口与独立咖啡馆，坐京王井之头线 4 分钟直达涩谷。",
      ja: "京王井の頭線で渋谷まで急行4分。渋谷楽器街とのセット巡礼が鉄板。",
      en: "Only 4 minutes to Shibuya on the Keio Inokashira Express — pairs seamlessly with Shibuya music shops.",
    },
  },
  {
    id: "shibuya-scramble",
    area: "live-venues",
    image: "/images/pilgrimage/shibuya-scramble.jpg",
    photoCaption: {
      zh: "东京都涩谷区・涩谷全向十字路口实景",
      ja: "渋谷スクランブル交差点",
      en: "Shibuya Scramble Crossing",
    },
    name: { zh: "涩谷十字路口 & ESP 乐器馆", ja: "渋谷スクランブル交差点・ESP楽器街", en: "Shibuya Crossing & ESP Guitars" },
    address: "東京都渋谷区道玄坂2-2 / 神南1丁目",
    station: {
      zh: "JR / 东京地铁 涩谷站八公口 出站即达",
      ja: "渋谷駅 ハチ公口 すぐ",
      en: "Shibuya Sta. Hachiko Exit",
    },
    bestTime: { zh: "夜晚亮灯后（巨型屏幕与都市夜景）", ja: "夜間（大型ビジョン点灯時）", en: "Nighttime neon atmosphere" },
    episodes: ["手游都市剧情", "官方大屏联动", "ESP 联名吉他"],
    lat: 35.6595,
    lng: 139.7005,
    mapX: 318,
    mapY: 318,
    bands: ["pastel-palettes", "raise-a-suilen", "roselia"],
    scene: {
      zh: "邦邦动画与手游中频繁出现的都市舞台与大屏广告地标；附近的 ESP Craft House（涩谷/御茶之水）常年展出各乐队成员同款定制吉他与贝斯。",
      ja: "作中のショッピングや大型広告の舞台。ESP渋谷・お茶の水では各メンバーモデルのコラボ楽器を展示。",
      en: "Iconic Tokyo backdrop for city episodes and promos; nearby ESP shops display official BanG Dream! signature guitars.",
    },
    tip: {
      zh: "可以去涩谷 ESP Craft House 或御茶之水 ESP Museum 近距离欣赏香澄的 Random Star、纱夜的 M-II 等实琴展示。",
      ja: "ESP渋谷・お茶の水で実物のランダムスターやRoseliaモデルを間近で見られます。",
      en: "Visit ESP Craft House Shibuya or ESP Museum Ochanomizu to see Kasumi's Random Star and Roselia guitars in person.",
    },
  },
  {
    id: "nippon-budokan",
    area: "live-venues",
    image: "/images/pilgrimage/nippon-budokan.jpg",
    photoCaption: {
      zh: "千代田区北之丸公园・日本武道馆实景",
      ja: "日本武道館（北の丸公園）",
      en: "Nippon Budokan, Chiyoda-ku",
    },
    name: { zh: "日本武道馆（Nippon Budokan）", ja: "日本武道館", en: "Nippon Budokan" },
    address: "東京都千代田区北の丸公園2-3",
    station: {
      zh: "东西线 / 半藏门线 / 新宿线 九段下站 2 号口 步行 5 分钟",
      ja: "九段下駅 2番出口 徒歩5分",
      en: "Kudanshita Sta. Exit 2 (5 min walk)",
    },
    bestTime: { zh: "晴天下午或演出日傍晚", ja: "晴れた午後またはライブ当日", en: "Sunny afternoon or concert evening" },
    episodes: ["4th☆LIVE", "7th☆LIVE 三日连演", "梦想舞台"],
    lat: 35.6933,
    lng: 139.7499,
    mapX: 568,
    mapY: 258,
    bands: ["poppin-party", "roselia", "raise-a-suilen", "mygo"],
    scene: {
      zh: "BanG Dream! 现实乐队与动画共同的最高梦想殿堂：Poppin'Party 4th☆LIVE、7th☆LIVE 三天连演（Roselia / RAS / Popipa）等无数传说现场均在此诞生。",
      ja: "ポピパ・Roselia・RAS など数々の伝説的リアルライブが開催された、バンドリ！ファン憧れの夢の聖地。",
      en: "The legendary dream stage of BanG Dream!, hosting Poppin'Party 4th☆LIVE and the historic 3-day 7th☆LIVE.",
    },
    tip: {
      zh: "从九段下站穿过田安门进入北之丸公园，招牌金色「洋葱头」屋顶与武道馆正门铭牌是所有邦邦人必拍机位。",
      ja: "田安門を抜けて正面の看板と大屋根（擬宝珠）を収めるのが定番ショット。",
      en: "Walk through Tayasu-mon Gate for the classic front-plaque and golden onion-spire photo.",
    },
  },
  {
    id: "takadanobaba",
    area: "waseda",
    image: "/images/pilgrimage/takadanobaba.jpg",
    photoCaption: {
      zh: "新宿区・JR 高田马场站早稻田口实景",
      ja: "JR高田馬場駅 早稲田口",
      en: "JR Takadanobaba Station Waseda Exit",
    },
    name: { zh: "高田马场站 & 早稻田通商圈", ja: "高田馬場駅・早稲田通り", en: "Takadanobaba Sta. & Waseda-dori" },
    address: "東京都新宿区高田馬場1-35",
    station: {
      zh: "JR 山手线 / 西武新宿线 / 东西线 高田马场站 直达",
      ja: "JR山手線・東西線 高田馬場駅 すぐ",
      en: "JR Yamanote / Tozai Takadanobaba Sta.",
    },
    bestTime: { zh: "白天或放学傍晚（沿早稻田通一路漫步至早稻田站）", ja: "日中〜夕方", en: "Daytime to afternoon" },
    episodes: ["BanG Dream! S1", "MyGO!!!!! 通勤线"],
    lat: 35.7123,
    lng: 139.7038,
    mapX: 342,
    mapY: 205,
    bands: ["poppin-party", "mygo"],
    scene: {
      zh: "连接山手线与早稻田区域的核心换乘门户，站前 BigBox 与早稻田通沿线聚集了排练室、乐器店与学生街景，是 Poppin'Party 巡礼最顺路的起点。",
      ja: "早稲田エリアへの玄関口。駅前のBIGBOXや早稲田通り沿いはバンドリ！1期巡礼のスタート地点に最適。",
      en: "Gateway connecting the Yamanote Line to Waseda — lined with rehearsal studios and student streets from Season 1.",
    },
    tip: {
      zh: "从高田马场早稻田口出发，沿着早稻田通向东步行约 15 分钟即可无缝接上都电早稻田站与神田川。",
      ja: "早稲田口から早稲田通りを東へ徒歩約15分で都電早稲田駅・神田川へ繋がります。",
      en: "Walk 15 minutes east down Waseda-dori to connect seamlessly with Toden Waseda Station and the Kanda River.",
    },
  },
  {
    id: "akihabara",
    area: "live-venues",
    image: "/images/pilgrimage/akihabara.jpg",
    photoCaption: {
      zh: "千代田区・秋叶原电器街实景",
      ja: "秋葉原 電気街（千代田区）",
      en: "Akihabara Electric Town, Tokyo",
    },
    name: { zh: "秋叶原（Bushiroad 官方周边 & 联名圣地）", ja: "秋葉原（ブシロード・グッズ聖地）", en: "Akihabara (Bushiroad & Goods Hub)" },
    address: "東京都千代田区外神田1丁目〜4丁目",
    station: {
      zh: "JR 山手线 / 总武线 秋叶原站 电器街口 出站即达",
      ja: "JR秋葉原駅 電気街口 すぐ",
      en: "JR Akihabara Sta. Electric Town Exit",
    },
    bestTime: { zh: "11:00–20:00（各大周边店与联名快闪营业时段）", ja: "11:00〜20:00", en: "11:00–20:00 Shop hours" },
    episodes: ["Bushiroad Store", "Gamers 总店", "联名快闪"],
    lat: 35.6984,
    lng: 139.7731,
    mapX: 615,
    mapY: 238,
    bands: ["poppin-party", "roselia", "pastel-palettes", "mygo", "raise-a-suilen"],
    scene: {
      zh: "邦邦企划官方周边、CD 发售应援墙与限定联动咖啡馆最密集的圣地：秋叶原 Gamers 总店、Animate、无线电会馆与周边中古店一站买齐。",
      ja: "ゲーマーズ本店・ラジオ会館など、バンドリ！公式グッズやCD発売記念展示が最も充実する聖地。",
      en: "Tokyo's ultimate BanG Dream! goods & CD release hub: Akihabara Gamers Flagship, Radio Kaikan, and collab cafes.",
    },
    tip: {
      zh: "从日本武道馆（九段下站）坐地铁到秋叶原仅需 10 分钟，非常适合作为圣地巡礼最后一站顺路采购周边。",
      ja: "日本武道館から電車で約10分。巡礼の締めくくりにグッズ巡りがおすすめ。",
      en: "Only 10 minutes by train from Nippon Budokan — the ideal final stop to pick up BanG Dream! CDs and merch.",
    },
  },
];
