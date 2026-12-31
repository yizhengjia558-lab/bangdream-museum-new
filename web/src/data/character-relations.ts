export type RelationCategory = "family" | "crychic" | "school" | "work" | "bond";

export interface CharacterRelationEdge {
  id: string;
  from: number;
  to: number;
  category: RelationCategory;
  label: { zh: string; ja: string; en: string };
  note: { zh: string; ja: string; en: string };
}

export const RELATION_CATEGORY_META: Record<
  RelationCategory,
  { color: string; label: { zh: string; ja: string; en: string } }
> = {
  family: {
    color: "#f43f5e",
    label: { zh: "姐妹与幼驯染", ja: "姉妹・幼馴染", en: "Sisters & Childhood" },
  },
  crychic: {
    color: "#3388bb",
    label: { zh: "CRYCHIC 与 MyGO", ja: "CRYCHIC・MyGO", en: "CRYCHIC & MyGO" },
  },
  school: {
    color: "#8b5cf6",
    label: { zh: "同校学园", ja: "同じ学校", en: "Schoolmates" },
  },
  work: {
    color: "#f59e0b",
    label: { zh: "打工与前辈", ja: "バイト・先輩", en: "Part-time & Senpai" },
  },
  bond: {
    color: "#10b981",
    label: { zh: "跨团羁绊", ja: "バンドを超えた絆", en: "Cross-band Bonds" },
  },
};

export const CHARACTER_RELATIONS: CharacterRelationEdge[] = [
  // Sisters & Childhood Friends
  {
    id: "sayo-hina",
    from: 22,
    to: 17,
    category: "family",
    label: { zh: "双胞胎姐妹", ja: "双子の姉妹", en: "Twin Sisters" },
    note: {
      zh: "冰川纱夜（Roselia）与冰川日菜（Pastel＊Palettes）是双胞胎姐妹，从心结到彼此认可的成长线是邦邦最经典的篇章之一。",
      ja: "氷川紗夜と氷川日菜の双子姉妹。すれ違いを経て互いを認め合う物語はガルパ屈指の名エピソード。",
      en: "Sayo (Roselia) and Hina (Pastel＊Palettes) are twin sisters whose journey from tension to mutual respect is iconic.",
    },
  },
  {
    id: "tomoe-ako",
    from: 8,
    to: 24,
    category: "family",
    label: { zh: "宇田川姐妹", ja: "宇田川姉妹", en: "Udagawa Sisters" },
    note: {
      zh: "宇田川巴（Afterglow）与宇田川亚子（Roselia）是关系极好的鼓手姐妹，亚子非常崇拜帅气的姐姐。",
      ja: "宇田川巴と宇田川あこのドラマー姉妹。あこはかっこいいお姉ちゃんが大好き。",
      en: "Tomoe (Afterglow) and Ako (Roselia) are drummer sisters who deeply admire and support each other.",
    },
  },
  {
    id: "yukina-lisa",
    from: 21,
    to: 23,
    category: "family",
    label: { zh: "青梅竹马", ja: "幼馴染", en: "Childhood Friends" },
    note: {
      zh: "凑友希那与今井莉莎从小相识，莉莎是总能在背后温柔支撑友希那的 Roselia 灵魂粘合剂。",
      ja: "湊友希那と今井リサの幼馴染コンビ。リサはRoseliaと友希那を優しく支える存在。",
      en: "Yukina and Lisa grew up together; Lisa is the warm emotional anchor who keeps Roselia grounded.",
    },
  },
  {
    id: "tae-rei",
    from: 2,
    to: 31,
    category: "family",
    label: { zh: "幼驯染音乐伙伴", ja: "幼馴染", en: "Childhood Music Friends" },
    note: {
      zh: "花园多惠（Poppin'Party）与和奏瑞依 / LAYER（RAS）是童年一起唱歌弹琴的挚友，曾约定站上同一舞台。",
      ja: "花園たえとレイヤ（和奏レイ）は幼少期からの親友。音楽を通して再び交差する。",
      en: "Tae (Poppin'Party) and LAYER (RAS) were childhood friends who reunited through music.",
    },
  },
  {
    id: "kaoru-chisato",
    from: 12,
    to: 18,
    category: "family",
    label: { zh: "幼驯染（小千与小薰）", ja: "幼馴染（ちーちゃん＆かおちゃん）", en: "Childhood Friends" },
    note: {
      zh: "濑田薰（HHW）与白鹭千圣（PasuPare）是从小一起长大的青梅竹马，千圣深知薰华丽台词下的温柔本性。",
      ja: "瀬田薫と白鷺千聖は幼馴染。千聖は薫の素顔を一番よく知っている。",
      en: "Kaoru and Chisato have known each other since childhood; Chisato sees right past Kaoru's theatrical persona.",
    },
  },

  // CRYCHIC & MyGO!!!!!
  {
    id: "tomori-anon",
    from: 36,
    to: 37,
    category: "crychic",
    label: { zh: "重新牵起乐队的手", ja: "MyGO!!!!!の始まり", en: "Spark of MyGO!!!!!" },
    note: {
      zh: "爱音用“一起迷失吧”向灯伸出手，成为高松灯走出 CRYCHIC 阴影、组建 MyGO!!!!! 的重要起点。",
      ja: "「迷子でもいい、迷子でも進め」へと繋がる燈と愛音の出会い。",
      en: "Anon reached out to Tomori at her lowest point, sparking the formation of MyGO!!!!!.",
    },
  },
  {
    id: "tomori-soyo",
    from: 36,
    to: 39,
    category: "crychic",
    label: { zh: "前 CRYCHIC 成员", ja: "元CRYCHIC仲間", en: "Former CRYCHIC" },
    note: {
      zh: "灯与爽世都曾深爱着 CRYCHIC，历经《春日影》风波与坦诚相对后，在 MyGO!!!!! 找到新的归宿。",
      ja: "元CRYCHICのメンバー同士。衝突を経てMyGO!!!!!として新たな一歩を踏み出す。",
      en: "Both carried deep scars from CRYCHIC before forging a new home together in MyGO!!!!!.",
    },
  },
  {
    id: "tomori-taki",
    from: 36,
    to: 40,
    category: "crychic",
    label: { zh: "守护者与主唱", ja: "元CRYCHIC・作曲と作詞", en: "Protector & Vocalist" },
    note: {
      zh: "椎名立希总是第一时间护着高松灯，也是为灯的歌词谱曲的核心创作者。",
      ja: "誰よりも燈を気にかけ、燈の詩に曲を乗せる立希。",
      en: "Taki fiercely protects Tomori and composes music to bring Tomori's heartfelt lyrics to life.",
    },
  },
  {
    id: "anon-soyo",
    from: 37,
    to: 39,
    category: "crychic",
    label: { zh: "欢喜冤家（爱爽）", ja: "愛音とそよ", en: "Rivals to Bandmates" },
    note: {
      zh: "从最初的各怀心思与“你是抱着什么觉悟说出这句话的”，到如今默契吐槽的 MyGO 灵魂搭档。",
      ja: "すれ違いから始まり、今では遠慮なく言い合える絶妙な距離感に。",
      en: "From tense misunderstandings to blunt, inseparable bandmates who balance each other out.",
    },
  },
  {
    id: "rana-tomori",
    from: 38,
    to: 36,
    category: "crychic",
    label: { zh: "「有趣的女人」", ja: "「面白い女」", en: "Interesting Girl" },
    note: {
      zh: "流浪吉他手野猫要乐奈被灯真诚的歌声吸引，称灯为“有趣的女人”，常驻 RiNG 与 MyGO 排练。",
      ja: "燈の真っ直ぐな歌に惹かれ、MyGO!!!!!のギターとして居場所を見つけた楽奈。",
      en: "Stray guitarist Raana was drawn to Tomori's sincere voice and dubbed her an 'interesting girl'.",
    },
  },

  // Schoolmates
  {
    id: "kasumi-arisa",
    from: 1,
    to: 5,
    category: "school",
    label: { zh: "花咲川同班 · 仓库起点", ja: "花咲川・蔵の出会い", en: "Hanasakigawa Classmates" },
    note: {
      zh: "香澄循着星星贴纸闯入有咲家的仓库发现 Random Star 吉他，开启了整个 BanG Dream! 的故事。",
      ja: "星のシールを辿って有咲の蔵でランダムスターを見つけたことから全てが始まった。",
      en: "Kasumi followed star stickers into Arisa's basement, discovering the Random Star and starting BanG Dream!.",
    },
  },
  {
    id: "ran-moca",
    from: 6,
    to: 7,
    category: "school",
    label: { zh: "羽丘同班 · 屋顶搭档", ja: "羽丘の同級生", en: "Haneoka Classmates" },
    note: {
      zh: "美竹兰与青叶摩卡同在羽丘女子学园，摩卡总能用慵懒的节奏精准接住兰的傲娇与心事。",
      ja: "羽丘女子学園の同級生。モカは蘭の本音を誰よりも自然に受け止める。",
      en: "Haneoka classmates whose quiet, effortless understanding anchors Afterglow.",
    },
  },
  {
    id: "mashiro-soyo",
    from: 26,
    to: 39,
    category: "school",
    label: { zh: "月之森同校学姐学妹", ja: "月ノ森女子学園", en: "Tsukinomori Schoolmates" },
    note: {
      zh: "仓田真白（Morfonica）与长崎爽世（MyGO!!!!!）皆就读于名门女校月之森女子学园。",
      ja: "名門・月ノ森女子学園に通う真白とそよ。",
      en: "Both Mashiro (Morfonica) and Soyo (MyGO!!!!!) attend prestigious Tsukinomori Girls' Academy.",
    },
  },
  {
    id: "mashiro-touko",
    from: 26,
    to: 27,
    category: "school",
    label: { zh: "月之森同班", ja: "月ノ森のクラスメイト", en: "Tsukinomori Classmates" },
    note: {
      zh: "开朗时尚的桐谷透子不断鼓励内向的仓田真白，一起撑起 Morfonica 的舞台魅力。",
      ja: "明るい透子が真白の背中を押し、Morfonicaの世界を広げていく。",
      en: "Energetic Touko constantly cheers on shy Mashiro as they grow together in Morfonica.",
    },
  },
  {
    id: "kokoro-misaki",
    from: 11,
    to: 15,
    category: "school",
    label: { zh: "花咲川同班 · 吐槽搭档", ja: "花咲川の同級生", en: "Hanasakigawa Duo" },
    note: {
      zh: "天马行空的弦卷心与冷静吐槽的奥泽美咲（米歇尔），共同守护着“让世界充满笑容”的承诺。",
      ja: "自由奔放なこころと冷静なツッコミ役の美咲。笑顔の連鎖を生み出す名コンビ。",
      en: "Boundless optimist Kokoro and deadpan realist Misaki (Michelle) form HHW's comedic heart.",
    },
  },

  // Part-time & Senpai
  {
    id: "taki-tomoe",
    from: 40,
    to: 8,
    category: "work",
    label: { zh: "RiNG 打工前后辈", ja: "RiNGのバイト先輩後輩", en: "RiNG Coworkers" },
    note: {
      zh: "椎名立希在 Live House「RiNG」打工时，与爽朗可靠的宇田川巴结下深厚的鼓手前后辈情谊。",
      ja: "ライブハウスRiNGで働く立希と、頼れる先輩ドラマーの巴。",
      en: "Taki works alongside reliable drummer senpai Tomoe at Live House RiNG.",
    },
  },
  {
    id: "lisa-moca",
    from: 23,
    to: 7,
    category: "work",
    label: { zh: "便利店打工搭档", ja: "コンビニバイト仲間", en: "Convenience Store Coworkers" },
    note: {
      zh: "今井莉莎与青叶摩卡在同一家便利店打工，是跨越 Roselia 与 Afterglow 的暖心组合。",
      ja: "同じコンビニでバイトするリサとモカ。バンドを超えた癒やしコンビ。",
      en: "Lisa and Moca share shifts at the convenience store, forming a cozy cross-band friendship.",
    },
  },
  {
    id: "aya-kanon",
    from: 16,
    to: 14,
    category: "work",
    label: { zh: "快餐店打工伙伴", ja: "ファストフード店仲間", en: "Fast-Food Coworkers" },
    note: {
      zh: "丸山彩与松原花音同在快餐店打工，两位温柔努力的女孩常常互相打气。",
      ja: "同じファストフード店で働く彩と花音。おっとり優しい励まし合いコンビ。",
      en: "Aya and Kanon work part-time together and always encourage each other with gentle kindness.",
    },
  },

  // Cross-band Bonds
  {
    id: "ran-yukina",
    from: 6,
    to: 21,
    category: "bond",
    label: { zh: "宿敌与互相认可的主唱", ja: "認め合うボーカル同士", en: "Mutual Vocalist Rivals" },
    note: {
      zh: "美竹兰与凑友希那代表两种截然不同的摇滚信念，在数次对邦与冲突中建立了强烈的互相尊重。",
      ja: "異なる音楽観を持つ蘭と友希那。対バンを通して強く認め合う関係へ。",
      en: "Ran and Yukina embody two distinct rock philosophies and forged fierce mutual respect.",
    },
  },
  {
    id: "ako-rinko",
    from: 24,
    to: 25,
    category: "bond",
    label: { zh: "NFO 网游挚友", ja: "ネトゲ（NFO）親友", en: "NFO Gaming Besties" },
    note: {
      zh: "宇田川亚子与白金燐子因网游《NFO》结缘，亚子把内向的燐子拉进 Roselia，成就彼此最闪耀的舞台。",
      ja: "オンラインゲームNFOで出会ったあこと燐子。あこが燐子をRoseliaへ導いた。",
      en: "Ako and Rinko met in the MMO NFO, and Ako's enthusiasm brought Rinko into Roselia.",
    },
  },
  {
    id: "lock-kasumi",
    from: 32,
    to: 1,
    category: "bond",
    label: { zh: "头号粉丝与憧憬", ja: "憧れの先輩", en: "Superfan & Inspiration" },
    note: {
      zh: "朝日六花（LOCK）因 Poppin'Party 的演出爱上吉他，始终把香澄当作最憧憬的音乐引路人。",
      ja: "Poppin'Partyのライブに感動してギターを始めた六花にとって、香澄は永遠の憧れ。",
      en: "Rokka (LOCK) fell in love with guitar after watching Poppin'Party and idolizes Kasumi.",
    },
  },
  {
    id: "chuchu-pareo",
    from: 34,
    to: 33,
    category: "bond",
    label: { zh: "制作人与忠实守护", ja: "プロデューサーと相棒", en: "Producer & Devoted Partner" },
    note: {
      zh: "CHU² 与 PAREO 共同缔造了 RAISE A SUILEN 的最强音墙，彼此是不可替代的灵魂伙伴。",
      ja: "RASの音楽を支え合うチュチュとパレオ。強い信頼で結ばれたパートナー。",
      en: "CHU² and PAREO built RAS's powerhouse sound together through unwavering loyalty.",
    },
  },
];
