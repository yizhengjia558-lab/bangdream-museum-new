import type { BandSlug } from "@/lib/themes";

export interface DiscographyRelease {
  id: string;
  type: "Single" | "Album" | "Mini Album";
  ordinal: string;
  title: string;
  releaseDate: string;
  tracks: string[];
}

export interface LiveSetlistRecord {
  id: string;
  title: string;
  date: string;
  venue: string;
  setlist: string[];
}

export interface BandArchiveData {
  discography: DiscographyRelease[];
  lives: LiveSetlistRecord[];
}

export const BAND_DISCOGRAPHY_ARCHIVE: Record<BandSlug, BandArchiveData> = {
  "poppin-party": {
    discography: [
      { id: "ppp-1st", type: "Single", ordinal: "1st Single", title: "Yes! BanG_Dream!", releaseDate: "2016-02-24", tracks: ["Yes! BanG_Dream!", "ぽっぴん’しゃっふる"] },
      { id: "ppp-4th", type: "Single", ordinal: "4th Single", title: "ときめきエクスペリエンス！", releaseDate: "2017-02-01", tracks: ["ときめきエクスペリエンス！", "1000回潤んだ空"] },
      { id: "ppp-12th", type: "Single", ordinal: "12th Single", title: "キズナミュージック♪", releaseDate: "2018-12-12", tracks: ["キズナミュージック♪", "Home Street"] },
      { id: "ppp-1st-alb", type: "Album", ordinal: "1st Album", title: "Poppin'on!", releaseDate: "2019-01-30", tracks: ["STAR BEAT!〜ホシノコドウ〜", "前へススメ！", "ティアドロップス", "二重の虹(ダブル レインボウ)"] },
      { id: "ppp-2nd-alb", type: "Album", ordinal: "2nd Album", title: "Breakthrough!", releaseDate: "2020-06-24", tracks: ["Breakthrough!", "イニシャル", "夢を撃ち抜く瞬間に！", "Returns"] },
    ],
    lives: [
      {
        id: "ppp-4th-live",
        title: "BanG Dream! 4th☆LIVE Miracle PARTY 2017! at 日本武道館",
        date: "2017-08-21",
        venue: "日本武道馆 (Nippon Budokan)",
        setlist: ["ときめきエクスペリエンス！", "夏空 SUN! SUN! SEVEN!", "ティアドロップス", "STAR BEAT!〜ホシノコドウ〜", "Time Lapse", "Yes! BanG_Dream!"],
      },
      {
        id: "ppp-7th-live",
        title: "BanG Dream! 7th☆LIVE DAY3: Jumpin' Music♪",
        date: "2019-02-23",
        venue: "日本武道馆 (Nippon Budokan)",
        setlist: ["二重の虹", "Happy Happy Party!", "キズナミュージック♪", "CiRCLING", "Jumpin'", "STAR BEAT!〜ホシノコドウ〜"],
      },
    ],
  },
  afterglow: {
    discography: [
      { id: "ag-1st", type: "Single", ordinal: "1st Single", title: "That Is How I Roll!", releaseDate: "2017-09-06", tracks: ["That Is How I Roll!", "True color"] },
      { id: "ag-2nd", type: "Single", ordinal: "2nd Single", title: "Hey-day狂騒曲(カプリチオ)", releaseDate: "2018-01-31", tracks: ["Hey-day狂騒曲", "Scarlet Sky"] },
      { id: "ag-3rd", type: "Single", ordinal: "3rd Single", title: "ツナグ、ソラモヨウ", releaseDate: "2018-10-31", tracks: ["ツナグ、ソラモヨウ", "Jamboree! Journey!"] },
      { id: "ag-1st-alb", type: "Album", ordinal: "1st Album", title: "ONE OF US", releaseDate: "2021-03-24", tracks: ["ONE OF US", "Y.O.L.O！！！！！", "Sasanqua", "I knew it!"] },
    ],
    lives: [
      {
        id: "ag-special",
        title: "Afterglow Special Event 「いつも通りの放課後デイズ」",
        date: "2020-02-02",
        venue: "武蔵野の森総合スポーツプラザ",
        setlist: ["That Is How I Roll!", "Scarlet Sky", "Y.O.L.O！！！！！", "ツナグ、ソラモヨウ", "ON YOUR MARK"],
      },
    ],
  },
  "pastel-palettes": {
    discography: [
      { id: "pp-1st", type: "Single", ordinal: "1st Single", title: "しゅわりん☆どり〜みん", releaseDate: "2017-07-12", tracks: ["しゅわりん☆どり〜みん", "パスパレボリューションず☆"] },
      { id: "pp-2nd", type: "Single", ordinal: "2nd Single", title: "ゆら・ゆらRing-Dong-Dance", releaseDate: "2018-01-17", tracks: ["ゆら・ゆらRing-Dong-Dance", "はなまる◎アンダンテ"] },
      { id: "pp-4th", type: "Single", ordinal: "4th Single", title: "天下トーイツ A to Z☆", releaseDate: "2019-02-20", tracks: ["天下トーイツ A to Z☆", "ワクワクmeetsトリップ"] },
      { id: "pp-1st-alb", type: "Album", ordinal: "1st Album", title: "TITLE IDOL", releaseDate: "2021-05-19", tracks: ["TITLE IDOL", "もういちど ルミナス", "きゅ〜まい＊flower", "ゆめゆめグラデーション"] },
    ],
    lives: [
      {
        id: "pp-special",
        title: "Pastel＊Palettes Special Live 「TITLE DREAM」",
        date: "2021-07-08",
        venue: "Zepp Haneda (TOKYO)",
        setlist: ["しゅわりん☆どり〜みん", "もういちど ルミナス", "天下トーイツ A to Z☆", "きゅ〜まい＊flower", "TITLE IDOL"],
      },
    ],
  },
  roselia: {
    discography: [
      { id: "ros-1st", type: "Single", ordinal: "1st Single", title: "BLACK SHOUT", releaseDate: "2017-04-19", tracks: ["BLACK SHOUT", "LOUDER"] },
      { id: "ros-3rd", type: "Single", ordinal: "3rd Single", title: "熱色スターマイン", releaseDate: "2017-08-30", tracks: ["熱色スターマイン", "－HEROIC ADVENT－"] },
      { id: "ros-1st-alb", type: "Album", ordinal: "1st Album", title: "Anfang", releaseDate: "2018-05-02", tracks: ["Neo-Aspect", "BLACK SHOUT", "LOUDER", "陽だまりロードナイト", "Determination Symphony"] },
      { id: "ros-2nd-alb", type: "Album", ordinal: "2nd Album", title: "Wahl", releaseDate: "2020-07-15", tracks: ["R", "BRAVE JEWEL", "FIRE BIRD", "約束", "Song I am."] },
      { id: "ros-3rd-alb", type: "Album", ordinal: "3rd Album", title: "Für immer", releaseDate: "2024-06-26", tracks: ["ROZEN HORIZON", "THRONE OF ROSE", "VIOLET LINE", "Floral Haven"] },
    ],
    lives: [
      {
        id: "ros-hitze",
        title: "BanG Dream! 7th☆LIVE DAY1: Roselia 「Hitze」",
        date: "2019-02-21",
        venue: "日本武道馆 (Nippon Budokan)",
        setlist: ["BRAVE JEWEL", "R", "Neo-Aspect", "LOUDER", "BLACK SHOUT", "熱色スターマイン"],
      },
      {
        id: "ros-flamme",
        title: "Roselia 単独ライブ 「Flamme」 / 「Wasser」",
        date: "2019-08-03",
        venue: "富士急ハイランド・コニファーフォレスト",
        setlist: ["ONENESS", "FIRE BIRD", "PASSIONATE ANTHEM", "陽だまりロードナイト", "Determination Symphony", "熱色スターマイン"],
      },
    ],
  },
  "hello-happy-world": {
    discography: [
      { id: "hhw-1st", type: "Single", ordinal: "1st Single", title: "えがおのオーケストラっ！", releaseDate: "2017-08-02", tracks: ["えがおのオーケストラっ！", "ハピネスっ！ハピィーマジカルっ♪"] },
      { id: "hhw-2nd", type: "Single", ordinal: "2nd Single", title: "ゴーカ！ごーかい！？ファントムシーフ！", releaseDate: "2018-02-14", tracks: ["ゴーカ！ごーかい！？ファントムシーフ！", "YAPPY！SCHOOL CARNIVAL☆彡"] },
      { id: "hhw-1st-alb", type: "Album", ordinal: "1st Album", title: "にこにこねくと！", releaseDate: "2021-07-14", tracks: ["にこ×にこ=ハイパースマイルパワー！", "キミがいなくちゃっ！", "えがお・シング・あ・ソング", "せかいのっびのびトレジャー！"] },
    ],
    lives: [
      {
        id: "hhw-smile",
        title: "ハロー、ハッピーワールド！ Special Live 「スマイルパーティー！」",
        date: "2021-07-14",
        venue: "Zepp Tokyo / 配信スペシャル",
        setlist: ["えがおのオーケストラっ！", "ゴーカ！ごーかい！？ファントムシーフ！", "えがお・シング・あ・ソング", "にこ×にこ=ハイパースマイルパワー！"],
      },
    ],
  },
  morfonica: {
    discography: [
      { id: "mfn-1st", type: "Single", ordinal: "1st Single", title: "Daylight -デイライト-", releaseDate: "2020-05-27", tracks: ["Daylight -デイライト-", "金色へのプレリュード"] },
      { id: "mfn-2nd", type: "Single", ordinal: "2nd Single", title: "ブルームブルーム", releaseDate: "2021-01-13", tracks: ["ブルームブルーム", "flame of hope"] },
      { id: "mfn-1st-alb", type: "Album", ordinal: "1st Album", title: "QUINTET", releaseDate: "2023-03-15", tracks: ["Daylight", "ハーモニー・デイ", "寄る辺のSunny, Sunny", "誓いのWingbeat"] },
    ],
    lives: [
      {
        id: "mfn-cantabile",
        title: "Morfonica 1st Live 「Cantabile」",
        date: "2020-10-07",
        venue: "東京ガーデンシアター (Tokyo Garden Theater)",
        setlist: ["Daylight -デイライト-", "ブルームブルーム", "flame of hope", "金色へのプレリュード", "chAngE (Cover)"],
      },
    ],
  },
  "raise-a-suilen": {
    discography: [
      { id: "ras-1st", type: "Single", ordinal: "1st Single", title: "R・I・O・T", releaseDate: "2018-12-12", tracks: ["R・I・O・T", "UNSTOPPABLE"] },
      { id: "ras-2nd", type: "Single", ordinal: "2nd Single", title: "A DECLARATION OF ×××", releaseDate: "2019-02-20", tracks: ["A DECLARATION OF ×××", "EXPOSE 'Burn out!!!'"] },
      { id: "ras-1st-alb", type: "Album", ordinal: "1st Album", title: "ERA", releaseDate: "2020-08-19", tracks: ["Invincible Fighter", "HELL! or HELL?", "DRIVE US CRAZY", "SOUL SOLDIER", "Sacred world"] },
      { id: "ras-2nd-alb", type: "Album", ordinal: "2nd Album", title: "SAVAGE", releaseDate: "2024-06-12", tracks: ["!NVADE SHOW!", "CORUSCATE -DNA-", "POLARIS", "V.I.P MONSTER"] },
    ],
    lives: [
      {
        id: "ras-genesis",
        title: "BanG Dream! 7th☆LIVE DAY2: RAISE A SUILEN 「Genesis」",
        date: "2019-02-22",
        venue: "日本武道馆 (Nippon Budokan)",
        setlist: ["A DECLARATION OF ×××", "R・I・O・T", "UNSTOPPABLE", "EXPOSE 'Burn out!!!'", "Takin' my Heart"],
      },
    ],
  },
  mygo: {
    discography: [
      { id: "mygo-1st", type: "Single", ordinal: "1st Single", title: "迷星叫", releaseDate: "2022-11-09", tracks: ["迷星叫", "名無声"] },
      { id: "mygo-2nd", type: "Single", ordinal: "2nd Single", title: "音一会", releaseDate: "2023-04-12", tracks: ["音一会", "潜在表明", "影色舞"] },
      { id: "mygo-3rd", type: "Single", ordinal: "3rd Single", title: "壱雫空", releaseDate: "2023-08-09", tracks: ["壱雫空", "栞", "碧天伴走"] },
      { id: "mygo-1st-alb", type: "Album", ordinal: "1st Album", title: "迷跡波", releaseDate: "2023-11-01", tracks: ["迷星叫", "壱雫空", "碧天伴走", "春日影 (MyGO!!!!! ver.)", "詩超絆", "迷路日々"] },
      { id: "mygo-2nd-alb", type: "Album", ordinal: "2nd Album", title: "跡暖空", releaseDate: "2024-12-18", tracks: ["砂寸奏", "回層浮", "端程山", "孤壊牢", "歩拾道"] },
    ],
    lives: [
      {
        id: "mygo-5th",
        title: "MyGO!!!!! 5th LIVE 「迷うことに迷わない」",
        date: "2023-08-12",
        venue: "KT Zepp Yokohama",
        setlist: ["壱雫空", "迷星叫", "無路矢", "碧天伴走", "春日影 (MyGO!!!!! ver.)", "詩超絆", "焚音打"],
      },
      {
        id: "mygo-6th",
        title: "MyGO!!!!! 6th LIVE 「見つけた景色、たずさえて」",
        date: "2024-07-27",
        venue: "武蔵野の森総合スポーツプラザ",
        setlist: ["迷星叫", "影色舞", "砂寸奏", "回層浮", "詩超絆", "迷路日々", "音一会"],
      },
    ],
  },
};
