export default defineAppConfig({
  pages: [
    "pages/index/index",
    "pages/bands/index",
    "pages/events/index",
    "pages/favorites/index",
  ],
  subPackages: [
    {
      root: "packageDetail",
      name: "detail",
      pages: [
        "pages/character/index",
        "pages/card/index",
        "pages/search/index",
        "pages/band-detail/index",
        "pages/event-detail/index",
        "pages/live2d/index",
      ],
    },
    {
      root: "packageMedia",
      name: "media",
      pages: ["pages/music/index", "pages/costumes/index"],
    },
  ],
  preloadRule: {
    "pages/index/index": {
      network: "all",
      packages: ["media"],
    },
  },
  window: {
    backgroundTextStyle: "dark",
    navigationBarBackgroundColor: "#fff7fb",
    navigationBarTitleText: "邦邦图鉴馆",
    navigationBarTextStyle: "black",
    backgroundColor: "#fff7fb",
  },
  tabBar: {
    color: "#9a7a88",
    selectedColor: "#ff5a7a",
    backgroundColor: "#fffafc",
    borderStyle: "white",
    list: [
      {
        pagePath: "pages/index/index",
        text: "首页",
        iconPath: "assets/tab-home.png",
        selectedIconPath: "assets/tab-home-active.png",
      },
      {
        pagePath: "pages/bands/index",
        text: "乐队",
        iconPath: "assets/tab-bands.png",
        selectedIconPath: "assets/tab-bands-active.png",
      },
      {
        pagePath: "pages/events/index",
        text: "活动",
        iconPath: "assets/tab-events.png",
        selectedIconPath: "assets/tab-events-active.png",
      },
      {
        pagePath: "pages/favorites/index",
        text: "收藏",
        iconPath: "assets/tab-fav.png",
        selectedIconPath: "assets/tab-fav-active.png",
      },
    ],
  },
});
