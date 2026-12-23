// 奶蛙版约会邀请配置：以后改称呼、可约时段、活动、美食推荐、素材，只需要改这里。
window.CONFIG = {
  invitationId: "naiwa-date-20261223",
  recipientName: "【对方名字】",
  // 通知反馈：用 Formspree 邮箱通知（不用自己搭后台，也不用短信）。
  // 用法：去 https://formspree.io 用邮箱注册 → 新建一个 Form → 复制形如 https://formspree.io/f/xxxx 的链接填到下面；
  // 她在网页点「发给我」后，完整问卷结果会自动发到你在 Formspree 绑定的邮箱（免费版每月 50 条）。
  endpoint: "https://formspree.io/f/【待填】",
  emailSubject: "奶蛙约会邀请有回复啦",
  timezone: "Asia/Shanghai",
  event: { title: "奶蛙约会", durationMinutes: 120, location: "【待定地点】" },

  theme: "blush", // 在 style.css 中已改成奶油黄 + 草莓粉 + 奶白
  effect: "hearts", // confetti | hearts | stars | balloons | snow | roses

  // 七个主图位（素材均来自本地 gifs/，不热链；统一用 PNG/GIF/WebP，避免 webm 视频在微信内置浏览器无法播放）
  images: {
    open:    { url: "gifs/naiwa-open-phone.webp" },
    ask:     { url: "gifs/naiwa-ask-stare.gif" },
    sad:     { url: "gifs/naiwa-sad.png" },
    happy:   { url: "gifs/naiwa-happy-wave.gif" },
    note:    { url: "gifs/naiwa-note.gif" },
    success: { url: "gifs/naiwa-success.png" },
    forced:  { url: "gifs/naiwa-mustgo.gif" },
  },

  sadText: "真的不和奶蛙一起出去吗……",
  // 1–3 撒娇挽留，4–7 委屈，8–9 生气，第 10 条后进入「拒绝无效」页
  noMessages: [
    "再想想嘛～",
    "真的不要吗？",
    "就陪奶蛙出去一次嘛",
    "你忍心这样拒绝奶蛙吗……",
    "奶蛙有点委屈，眼眶都红了",
    "是不是奶蛙哪里做得不够好……",
    "呜……奶蛙真的会难过的",
    "哼！奶蛙生气了，哄不好的那种！",
    "再点「不要」奶蛙真的要闹了！",
    "拒绝无效！今天你去也得去！",
  ],

  // 日期问卷：日历自选日期 → 选上午/下午/晚上 → 选具体时刻（30 分钟一档，可按需改 times）。
  dateQuestion: {
    periods: [
      { key: "morning", label: "上午", times: ["09:00", "09:30", "10:00", "10:30", "11:00", "11:30"] },
      { key: "afternoon", label: "下午", times: ["13:00", "13:30", "14:00", "14:30", "15:00", "15:30", "16:00", "16:30", "17:00", "17:30"] },
      { key: "evening", label: "晚上", times: ["18:00", "18:30", "19:00", "19:30", "20:00", "20:30", "21:00", "21:30"] },
    ],
  },

  // TODO：以下活动、饮品、美食推荐都是占位内容，收到城市/商圈后替换成真实的小红书推荐。
  // 活动可多选；只要勾选的活动名里包含 foodTriggerKeywords 的任一关键词，就视为「美食」，下一步出现美食推荐页。
  foodTriggerKeywords: ["吃", "美食", "探店"],

  // 时段菜单：按所选时段（morning | afternoon | evening）给出活动和饮品。
  menus: {
    morning: {
      activities: ["吃早茶", "散步", "逛公园", "逛市集", "你来定"],
      drinks: ["咖啡", "豆浆", "果汁", "不喝啦"],
    },
    afternoon: {
      activities: ["吃好吃的", "看电影", "散步", "逛展", "抓娃娃", "你来定"],
      drinks: ["奶茶", "柠檬茶", "咖啡", "不喝啦"],
    },
    evening: {
      activities: ["吃好吃的", "看电影", "散步", "抓娃娃", "你来定"],
      drinks: ["奶茶", "柠檬茶", "汽水", "小酌一杯", "不喝啦"],
    },
  },

  // 小红书美食推荐（占位）：按所选时段展示、可多选；name 是店名、meta 是标签、dish 是招牌。
  foodPicks: {
    spot: "【待填：城市/商圈】",
    morning: [
      { name: "【待填：早茶店名 1】", meta: "早茶 · 小红书热门", dish: "虾饺、红米肠、蛋挞" },
      { name: "【待填：早茶店名 2】", meta: "老字号 · 排队短", dish: "凤爪、叉烧包" },
      { name: "【待填：咖啡店名】", meta: "咖啡配面包", dish: "拿铁、可颂" },
    ],
    afternoon: [
      { name: "【待填：甜品店名 1】", meta: "下午茶 · 小红书热门", dish: "舒芙蕾、巴斯克" },
      { name: "【待填：小吃店名 2】", meta: "本地小吃 · 人气高", dish: "糖水、炸物拼盘" },
      { name: "【待填：咖啡店名】", meta: "氛围感 · 出片", dish: "特调咖啡、司康" },
    ],
    evening: [
      { name: "【待填：火锅/烤肉店 1】", meta: "火锅 · 小红书热门", dish: "招牌锅底、毛肚" },
      { name: "【待填：本地菜馆 2】", meta: "本地口味 · 口碑好", dish: "招牌小炒、汤品" },
      { name: "【待填：日料/西餐 3】", meta: "约会氛围", dish: "寿司、牛排" },
      { name: "【待填：烧烤店 4】", meta: "夜宵 · 人气高", dish: "烤串、小龙虾" },
    ],
  },
};
