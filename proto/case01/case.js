// CASE 01 · 日落酒吧的空保险柜。真相表、线索、推理题说明见 DESIGN.md。
// 坐标：x/y/w/h 都是场景图宽高的百分比（左上角起），从网格叠图量出。
window.CASE = {
  id: 'case01',
  title: 'CASE 01 · SUNDOWN SAFE',

  // 计时和规则（DESIGN.md 第 4 节）
  rules: {
    stars: [30, 50],      // 找物用时（含罚时）≤30 秒 3 星，≤50 秒 2 星，其余 1 星
    decoyPenalty: 5,      // 点到干扰物 +5 秒
    spamTaps: 3,          // 2 秒内空点 3 次 +3 秒
    spamWindow: 2000,
    spamPenalty: 3,
    hints: 2,             // 每关 2 次提示
    hintCooldown: 10,     // 冷却 10 秒
    hintShow: 2600,       // 高亮持续毫秒
    minHit: 24            // 点中判定的最小半径（CSS 像素）
  },

  // 出题：两个镜头。who=气泡说话人；ax/ay=气泡在原图上的锚点（%）。
  intro: [
    { video: 'vid/intro1.mp4', poster: 'img/intro1.jpg', dur: 8000,
      caption: 'SUNDOWN SHACK · 后屋 · 00:30',
      beats: [
        { t: 600,  who: 'Kira', ax: 35, ay: 64, text: '保险柜开着……今晚的营业款，一分不剩。' },
        { t: 3800, who: 'Kira', ax: 35, ay: 64, text: '柜子 22:50 才锁上。密码只有我和 Theo 知道。' }
      ] },
    { video: 'vid/intro2.mp4', poster: 'img/intro2.jpg', dur: 10500,
      caption: '今晚 22:30 · 员工合影',
      beats: [
        { t: 0,    who: '旁白', ax: 50, ay: 86, text: '00:40，Kira 把今晚当班的三个人叫了回来。' },
        { t: 400,  who: 'Sal',  ax: 25, ay: 13, w: 48, text: '11 点到 12 点我一直在台上打碟。' },
        { t: 2600, who: 'Jade', ax: 50, ay: 64, w: 62, text: '我 11 点下班就走了，之后再没回来。' },
        { t: 4800, who: 'Theo', ax: 75, ay: 13, w: 48, text: '我整晚守前门，没人从前门进过后屋。' },
        { t: 7400, who: 'Kira', ax: 50, ay: 86, text: '有一个人在说谎。去后屋找证据。' }
      ] }
  ],

  // 线索：proves = 证明真相表的哪一格；detail = 找到后卡片上的内容。
  items: [
    { id: 'receipt', name: '保险柜小票', proves: '几点',
      detail: '开柜记录：22:50 锁上，23:40 打开。之后再没锁。', x: 28.5, y: 29.5, w: 7, h: 5 },
    { id: 'clip',    name: '火烈鸟发夹', proves: '谁',
      detail: '躺在空柜子的底板上。粉色火烈鸟，22:30 合影里 Jade 头上就戴着它。', x: 30, y: 42.2, w: 10.5, h: 3 },
    { id: 'note',    name: '黄色便利贴', proves: '怎么开柜',
      detail: '贴在显示器边上，写着保险柜密码。Theo 记不住，就贴在这。', x: 43, y: 49.4, w: 4.5, h: 2.4 },
    { id: 'wedge',   name: '橙色门挡',   proves: '从哪进',
      detail: '后门被门挡卡着没关严，地上有后巷带进来的沙子。', x: 84, y: 63, w: 10, h: 4 },
    { id: 'bag',     name: '空钱袋',     proves: '拿走什么',
      detail: '当晚营业款的钱袋，拉链开着，现金全没了。', x: 65, y: 74, w: 29, h: 9 },
    { id: 'poster',  name: '打碟海报',   proves: 'Sal 在哪',
      detail: '今晚的演出单：SAL LIVE 23:00–00:00，全场都看着他。', x: 46.5, y: 12.3, w: 26, h: 18.4 }
  ],

  // 干扰物：像清单里的东西，但没用。点到罚时。
  decoys: [
    { id: 'stirrer', like: 'clip',    say: '是火烈鸟，但这是搅拌棒。', x: 58.5, y: 51.5, w: 8.3, h: 9 },
    { id: 'napkin',  like: 'receipt', say: '只是一张揉皱的餐巾纸。',   x: 12.8, y: 86.7, w: 14, h: 4.3 },
    { id: 'coaster', like: 'note',    say: '黄色杯垫，上面什么都没写。', x: 3.5, y: 60.2, w: 11, h: 2.3 }
  ],

  // 推理：第 1 步选说谎的人；第 2 步选拆穿 TA 的证据。
  suspects: [
    { id: 'sal',  name: 'Sal',  role: 'DJ',   crop: 0,
      says: '11 点到 12 点我一直在台上打碟。' },
    { id: 'jade', name: 'Jade', role: '服务员', crop: 1,
      says: '我 11 点下班就走了，之后再没回来。' },
    { id: 'theo', name: 'Theo', role: '门卫', crop: 2,
      says: '我整晚守前门，没人从前门进过后屋。' }
  ],
  liar: 'jade',
  proof: ['clip'],           // 能拆穿 Jade 的证据（唯一）
  proofHint: {               // 选错证据时 Kira 的话
    receipt: '这只说明 23:40 有人开柜，没说是谁。',
    note: '这说明谁都能开柜，不说明是她。',
    wedge: '这说明人从后门进来，没说是谁。',
    bag: '这说明钱被拿走了，没说是谁。',
    poster: '这证明的是 Sal 没撒谎。'
  },

  // 揭晓
  revealOk: { video: 'vid/reveal-ok.mp4', poster: 'img/reveal-ok.jpg', dur: 11000,
    caption: '后巷 · 00:34',
    beats: [
      { t: 500,  who: 'Kira', ax: 30, ay: 4, text: '你的发夹掉在空柜子里。柜门 23:40 才开过。' },
      { t: 4000, who: 'Jade', ax: 68, ay: 78, text: '……密码就贴在显示器上，谁看不见啊！' },
      { t: 7400, who: 'Kira', ax: 30, ay: 4, text: '看见了也不该拿。钱袋，放下。' }
    ] },
  revealBad: { video: 'vid/reveal-bad.mp4', poster: 'img/reveal-bad.jpg', dur: 9500,
    caption: '00:41 · 后巷传来引擎声',
    beats: [
      { t: 500,  who: 'Kira', ax: 35, ay: 4, text: '{why}' },
      { t: 4200, who: 'Kira', ax: 35, ay: 4, text: '等等……后门那边是谁？！' },
      { t: 6800, who: '旁白', ax: 50, ay: 84, text: '一辆车冲出后巷。钱跟着它一起走了。' }
    ] },
  badWhy: {
    sal:  'Sal？演出单写着他 23:40 在台上，全场两百人看着他。',
    theo: 'Theo？他守着前门没错，可人是从后门进来的。'
  }
};
