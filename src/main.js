/*
 * 交互、动画和渲染。规则判定全部交给 RRCore。
 */
(function () {
  'use strict';
  const C = RRCore, LEVELS = RRLevels, SFX = RRAudio, HAP = RRHaptics, I18N = RRI18n, t = RRI18n.t, TAU = C.TAU, DEG = C.DEG;
  const TUBE = C.TUBE, STEM = C.STEM, CLAMP_LEN = C.CLAMP_LEN, KNOB = C.KNOB, BAR = C.BAR;
  const SILVER = '#cfcbe3';
  const PROGRESS_KEY = 'neonloops-progress-v2';
  // 换皮：?skin=heist 或 <html data-skin="heist">（撬锁劫案风格测试）。<html data-test-level="N">：只玩第 N 关，不显示主页和女生
  const SKIN = (location.search.match(/[?&]skin=(\w+)/) || [])[1] || document.documentElement.dataset.skin || 'classic';
  const HEIST = SKIN === 'heist' && !!window.RRHeistAudio, HA = window.RRHeistAudio;
  const TEST_LEVEL = +((location.search.match(/[?&]test=(\d+)/) || [])[1] || document.documentElement.dataset.testLevel || 0);
  // 测试页连续玩一段关卡（例如第 1-5 关的剧情小样）：<html data-test-level="1" data-test-to="5">，打完最后一关回到第一关
  const TEST_TO = +((location.search.match(/[?&]testto=(\d+)/) || [])[1] || document.documentElement.dataset.testTo || 0);
  document.documentElement.classList.toggle('skin-heist', HEIST);
  document.documentElement.classList.toggle('test-solo', !!TEST_LEVEL);
  // 11-29 用户要求测试期默认全解锁；11-30 改回：新存档只开第 1 关，不玩就不能看插画/视频
  const UNLOCK_ALL = !!TEST_LEVEL;
  // 劫案皮肤的两种画法：A 'paint' 烤漆管（默认）；B 'cine' 电影感（高清金属 + 夕阳调色 + 胶片颗粒），?look=cine 或测试页上的切换按钮
  // 优先级：URL 的 ?look= > <html data-look>（正式外观写死，手机换了新版本不会被以前存下的画法拉回去）> localStorage（测试页的 A-G 切换）> 默认 paint
  let LOOK = (location.search.match(/[?&]look=([\w-]+)/) || [])[1] || document.documentElement.dataset.look || (() => { try { return localStorage.getItem('neonheist-look'); } catch (e) { return null; } })() || 'paint';
  // C 'cine-clean'：电影感，但消除零件时不撒钞票（用户 11-28：消除时画面太乱）
  // D 'real'：写实高清（用户 11-28：在 C 的基础上，更接近写实大作的美术、更清晰、锁扣小 15%、正式的按钮）
  // E 'e'：按 docs/art-bible.md 统一（场景层写实 + 界面层海报风，7 色色板，一个光源，背景虚化，没有保险柜门板）
  // F 'f'：界面同 E；圆环回到第一版的霓虹灯管，按“真实霓虹玻璃管”精修到极致，是全屏饱和度最高的东西；背景去饱和、虚化；黄昏 / 白天可切换
  // G 'g'：F 的精细度 + GTA 海报漫画风（墨线、硬边赛璐珞两三阶、硬投影、阴影侧网点），亮度和饱和度跟界面层一致（用户 11-28）
  const GLOOK = HEIST && LOOK === 'g';
  const FLOOK = HEIST && (LOOK === 'f' || GLOOK);
  const ELOOK = HEIST && (LOOK === 'e' || FLOOK);
  const DAY = FLOOK && (() => { try { return localStorage.getItem('neonheist-time') === 'day'; } catch (e) { return false; } })();
  const REAL = HEIST && (LOOK === 'real' || ELOOK);
  const CINE = HEIST && (LOOK === 'cine' || LOOK === 'cine-clean' || REAL);
  const NOBILLS = HEIST && (LOOK === 'cine-clean' || REAL);
  document.documentElement.classList.toggle('look-e', ELOOK);
  if (ELOOK && document.fonts && document.fonts.load) document.fonts.load('40px Anton');
  document.documentElement.classList.toggle('look-cine', CINE);
  document.documentElement.classList.toggle('look-real', REAL);
  // 测试页上的 A/B 切换按钮
  // 连续关卡的剧情小样（data-test-to）画法是定好的，不显示切换按钮，免得挡住提示条
  if (HEIST && ((TEST_LEVEL && !TEST_TO) || /[?&]looks/.test(location.search))) window.addEventListener('DOMContentLoaded', () => {
    const box = document.createElement('div'); box.id = 'lookSwitch';
    box.innerHTML = '<button data-l="paint">A</button><button data-l="cine">B</button><button data-l="cine-clean">C</button><button data-l="real">D</button><button data-l="e">E</button><button data-l="f">F</button><button data-l="g">G 漫画</button>';
    box.querySelectorAll('button').forEach((b) => {
      b.classList.toggle('on', b.dataset.l === (GLOOK ? 'g' : FLOOK ? 'f' : ELOOK ? 'e' : REAL ? 'real' : NOBILLS ? 'cine-clean' : CINE ? 'cine' : 'paint'));
      b.addEventListener('click', () => { try { localStorage.setItem('neonheist-look', b.dataset.l); } catch (e) { /* 隐私模式 */ } location.href = location.pathname + location.search.replace(/[?&]look=[\w-]+/, ''); });
    });
    document.body.appendChild(box);
    if (FLOOK) {
      // 黄昏 / 白天切换
      const tb = document.createElement('div'); tb.id = 'timeSwitch';
      tb.innerHTML = '<button data-t="dusk">黄昏</button><button data-t="day">白天</button>';
      tb.querySelectorAll('button').forEach((b) => {
        b.classList.toggle('on', (b.dataset.t === 'day') === DAY);
        b.addEventListener('click', () => { try { localStorage.setItem('neonheist-time', b.dataset.t); } catch (e) { /* 隐私模式 */ } location.reload(); });
      });
      document.body.appendChild(tb);
    }
    if (REAL) {
      // 正式按钮：图标换成 SVG
      const ico = {
        btnReset: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" d="M4.5 12a7.5 7.5 0 1 0 2.3-5.4"/><path fill="currentColor" d="M3.2 3.6v6h6z"/></svg>',
        btnHint: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M9 21h6v-1.6H9zm3-19a7 7 0 0 0-4 12.7V17a1 1 0 0 0 1 1h6a1 1 0 0 0 1-1v-2.3A7 7 0 0 0 12 2z"/></svg>',
      };
      for (const id in ico) { const b = document.querySelector('#' + id + ' b'); if (b) b.outerHTML = '<i class="bi">' + ico[id] + '</i>'; }
      if (ELOOK) { $('btnReset').setAttribute('aria-label', 'Restart'); $('btnHint').setAttribute('aria-label', 'Hint'); } // 只有图标时给读屏用
    }
  });
  const money = (n) => (HEIST ? '$' + Number(n).toLocaleString('en-US') : String(n));
  // 背景跟着章节走；?bg=N 只用于测试时强制指定
  const qBg = (location.search.match(/[?&]bg=(\d+)/) || [])[1];
  let bgIndex = 0;
  const CH = RRChapters, PER = CH.PER_CHAPTER, SETN = CH.SET;
  const chapterIndex = (n) => Math.min(CH.list.length - 1, Math.floor(n / PER));
  const chapterOf = (n) => CH.list[chapterIndex(n)];
  // 奖励：每关 1 张照片；每 5 关的第 5 关是困难关，解锁视频
  const levelOfPhoto = (ci, k) => ci * PER + Math.floor(k / (SETN - 1)) * SETN + (k % (SETN - 1));
  const levelOfVideo = (ci, k) => ci * PER + k * SETN + SETN - 1;
  const cleared = (n) => progress[n] != null;
  const chapterDone = (ci) => { for (let n = ci * PER; n < (ci + 1) * PER; n++) if (!cleared(n)) return false; return true; };
  const chapterCount = (ci) => { let c = 0; for (let n = ci * PER; n < (ci + 1) * PER; n++) if (cleared(n)) c++; return c; };
  // 背景（和章节）解锁标准：上一章 20 关全部通关
  const bgUnlocked = (ci) => ci === 0 || chapterDone(ci - 1);
  

  const $ = (id) => document.getElementById(id);
  const cv = $('game'), ctx = cv.getContext('2d');
  const bg = document.createElement('canvas');
  let W = 0, H = 0, DPR = 1, scale = 1, ox = 0, oy = 0;

  // ---------- 存档：每关最高分 ----------
  let progress = {};
  try { progress = JSON.parse(localStorage.getItem(PROGRESS_KEY)) || {}; } catch (e) { progress = {}; }
  const unlocked = (n) => UNLOCK_ALL || n === 0 || progress[n - 1] != null;
  // 12-02 用户：每关积分固定，重玩也不多给。金额只看关卡号，困难关翻倍；旧存档里的分数统一改成固定值
  const payout = (n) => (1000 + 100 * n) * (CH.isHard(n) ? 2 : 1);
  Object.keys(progress).forEach((k) => { progress[k] = payout(+k); });
  function saveScore(n) {
    progress[n] = payout(n);
    try { localStorage.setItem(PROGRESS_KEY, JSON.stringify(progress)); } catch (e) { /* 隐私模式 */ }
  }
  // 12-04 钱包（docs/reel-unlock.md）：每关第一次通关的进账累计，减去提前买剧情视频花掉的。
  // 下一段视频的价格 = 那一关（困难关）进账的 3 倍
  const BOUGHT_KEY = 'neonheist-bought';
  let bought = {};
  try { bought = JSON.parse(localStorage.getItem(BOUGHT_KEY)) || {}; } catch (e) { bought = {}; }
  const sumOf = (o) => Object.values(o).reduce((a, b) => a + (+b || 0), 0);
  const wallet = () => sumOf(progress) - sumOf(bought);
  const videoPrice = (n) => 3 * payout(n);
  // 12-04 引导道具 + HEIST PASS 订阅（数据在 src/store.js，规则见 docs/subscription.md）。
  // 第一次启动：新玩家 3 个；老玩家 3 个 + 已通关的每章 1 个
  const Store = RRStore;
  Store.hints.init(CH.list.map((c, ci) => ci).filter(chapterDone));

  // ---------- 关卡状态 ----------
  let levelIndex = 0, G = null, S = null, bounds = null;
  let moves = 0, score = 0, shownScore = 0, won = false, everDragged = false;
  let lastProgress = performance.now(), lastStuck = 0, blockedTaps = [];
  let firstFly = false, hintUsed = false, blockedTotal = 0; // 反应规则用：这一关是否第一次消除、是否用过提示、碰壁了几次
  let drag = null, hint = null, combo = { n: 0, t: 0 };
  let demo = null; // 新手引导的示范手指：{ x, y, press, alpha }
  let fx = [];            // 各种一次性动画
  let stampAt = 0;        // 劫案皮肤：过关时盖“VAULT OPEN”章的时刻（真实时间）
  let shakes = {}, lift = {}, flashLinks = {}, tapGuideT = 0;
  // 特效时钟：结尾慢镜头时只让特效变慢（输入和界面照常）
  let timeScale = 1, fxClock = 0, fxReal = performance.now(), slowmo = null, probeHold = null;
  const fxTime = () => fxClock + (performance.now() - fxReal) * timeScale;

  // 零件占地（含转动时扫过的凸钉和空夹套杆），排版和特效方向都用它
  let footprint = null;

  // 12-02 用户：开始一关时就把这一关（过关后要看的）和下一关的剧情图先下载好，过关时不用等
  const preloaded = {};
  function preloadStory(n) {
    const ch = chapterOf(n), st = storyOf(n);
    if (!ch || !st) return;
    const urls = (st.pages ? st.pages.map((p) => p.img) : [st.poster]).concat(ch.thumbs && ch.thumbs[n] ? [ch.thumbs[n][0]] : []);
    urls.forEach((u) => { if (!u || preloaded[u]) return; const im = new Image(); im.decoding = 'async'; im.src = u; preloaded[u] = im; });
    // 视频只先拿开头一小段，进剧情时能马上开始播
    if (st.video && !preloaded[st.video]) { const v = document.createElement('video'); v.preload = 'metadata'; v.muted = true; v.src = st.video; preloaded[st.video] = v; }
    // 离线缓存（sw.js）：视频要整段存进手机，断网才能播；图片在上面下载时 sw.js 就顺手存了
    if (st.video) cacheMedia([st.video, st.poster]);
  }
  const pendingCache = [];
  function cacheMedia(urls) {
    const sw = navigator.serviceWorker && navigator.serviceWorker.controller;
    if (sw) sw.postMessage({ type: 'cache', urls }); else pendingCache.push(...urls);
  }
  // 已解锁的剧情（相册、点女生回看都能看到的）全部存进手机：开机 4 秒后在后台存，sw.js 里已经有的会跳过
  function cacheUnlocked() {
    const urls = [];
    for (let n = 0; n < LEVELS.length; n++) {
      const st = storyOf(n), ch = chapterOf(n);
      if (!st || !ownUnlocked(n)) continue; // 订阅解锁的视频不预存（太大），看的时候在线放
      if (st.pages) st.pages.forEach((pg) => urls.push(pg.img)); else urls.push(st.video, st.poster);
      if (ch.thumbs && ch.thumbs[n]) urls.push(ch.thumbs[n][0]);
    }
    if (urls.length) cacheMedia(urls);
  }
  setTimeout(cacheUnlocked, 4000);
  // 12-02 用户：断网也能看。注册 sw.js；第一次打开时 sw 还没接管，等它接管后把排队的视频补存
  if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    navigator.serviceWorker.register('sw.js').catch(() => { /* 不支持就当普通网页 */ });
    navigator.serviceWorker.addEventListener('controllerchange', () => { if (pendingCache.length) cacheMedia(pendingCache.splice(0)); else cacheUnlocked(); });
  }
  function loadLevel(n) {
    preloadStory(n); preloadStory(n + 1);
    levelIndex = n;
    const lv = LEVELS[n];
    G = C.build(lv);
    S = C.initState(G);
    if (ELOOK) G.rings.forEach((R) => { R.color = (GLOOK ? PALC : FLOOK ? PALN : PAL7)[R.color.toLowerCase()] || R.color; }); // 只改画面用的颜色
    footprint = RRLayout.footprint(lv);
    bounds = RRLayout.boundsOf(footprint);
    moves = 0; score = 0; shownScore = 0; won = false;
    drag = null; hint = null; combo = { n: 0, t: 0 };
    fx = []; shakes = {}; lift = {}; flashLinks = {}; slowmo = null; timeScale = 1; stampAt = 0; rain = []; counted = -1;
    const chap = chapterOf(n);
    $('lvNameText').textContent = chap.name + ' · ' + ((n % PER) + 1);
    fitLvName();
    $('lvNum').textContent = t('level') + ' ' + (n + 1);
    { const bc = (() => { try { const v = localStorage.getItem('neonheist-bgpick'); return v == null || v === '' ? null : CH.list[+v]; } catch (e) { return null; } })() || chap; // 12-03：选关里「设为背景」选过的章节优先
      bgIndex = qBg != null ? +qBg - 1 : DAY ? 4 : CINE ? (bc.bg >= 5 ? bc.bg : 0) : bc.bg; } // 电影感用日落海岸；第 2 章东京湾黄昏（12-03）
    // E 测试页：章节角色还是占位图时，借第 1 章的 Kira 看效果（12-01 起第 2 章有 Mika，不再借）
    Girl.setChapter(ELOOK && TEST_LEVEL && chap.girl.name === 'Coming soon' ? (Girl.testChap = Girl.testChap || Object.assign({}, chap, { girl: CH.list[0].girl })) : chap);
    lastProgress = performance.now(); blockedTaps = []; firstFly = false; hintUsed = false; blockedTotal = 0;
    try { Reel.badge(); Reel.tip(); } catch (e) { /* 开机时 Reel 还没建好 */ }
    // 有没看过的剧情：这一关开始后第 10 秒，手指在角色身上点 3 下引导去点她，然后淡出。每关一次
    clearTimeout(tapGuideT); $('girlTap').classList.remove('on');
    tapGuideT = setTimeout(() => {
      if (won || levelIndex !== n || document.querySelector('.overlay.show')) return;
      try { if (!Reel.countNew() || Guide.any()) return; } catch (e) { return; }
      const el = $('girlTap'); el.classList.remove('on'); void el.offsetWidth; el.classList.add('on');
      setTimeout(() => el.classList.remove('on'), 2600);
    }, 10000);
    if (Guide.on(n)) { /* 引导关：开场白由 Guide 负责 */ }
    else if (n % PER === 0 && progress[n] == null) setTimeout(() => Girl.react('greet'), 600);
    else if (ELOOK && TEST_LEVEL && !Girl.testGreeted) { Girl.testGreeted = true; setTimeout(() => Girl.react('greet'), 600); }
    $('score').textContent = money(0);
    $('win').classList.remove('show');
    layout();
    if (!Guide.on(n)) showTip(t('tips')[n] || '');
    if (CH.isHard(n)) showBanner();
    if (n === 0 && !everDragged && !Guide.on(0)) setTimeout(() => { if (levelIndex === 0 && !everDragged) showHint(true); }, 700);
    Guide.enter(n);
  }

  let tipTimer = 0;
  // 12-02 用户：顶部黑色提示条只在第 1-5 关出现；玩家一碰屏幕就立刻收起，不等时间到
  function showTip(text, ms, always) {
    const el = $('tip');
    if (levelIndex >= 5 && !always) text = '';
    el.textContent = text;
    if (!text) { el.classList.remove('show'); return; } // 没有提示的关卡不显示空条
    el.classList.add('show');
    clearTimeout(tipTimer);
    tipTimer = setTimeout(() => el.classList.remove('show'), ms || 4200);
  }
  function showBanner() {
    const el = $('banner');
    $('bannerText').textContent = t('hard');
    el.classList.remove('show');
    void el.offsetWidth;
    el.classList.add('show');
    if (HEIST) HA.alarm(); else SFX.banner();
  }

  // ---------- 坐标 ----------
  function layout() {
    if (!bounds) return;
    // 棋盘区域：HUD 下方留出提示条的位置，底部让出按钮栏（自动包含 iPhone 刘海和底部横条的安全区）
    const area = { x0: 12, x1: W - 12, y0: $('hud').getBoundingClientRect().bottom + 44, y1: $('tools').getBoundingClientRect().top - 8 };
    if (area.y1 - area.y0 < 200) area.y1 = area.y0 + 200;
    // 不压到右下角的陪玩角色：按立绘的实际轮廓避让，躲不开时整体缩小
    const f = RRLayout.fit(footprint, area, Girl.rects());
    Girl.syncHit();
    scale = f.scale; ox = f.ox; oy = f.oy;
    const cx = ox + bounds.cx * scale, cy = oy + bounds.cy * scale;
    RRBg.tone = (location.search.match(/[?&]tone=(a|b|old)\b/) || [])[1] || 'b'; // 12-03 日落海岸默认粉橙晚霞（b），?tone=a / old 预览别的
    RRBg.paint(bg, W, H, DPR, GLOOK ? null : { x: cx, y: cy, r: Math.max(bounds.w, bounds.h) * scale * 0.62 }, bgIndex); // G：海报要亮，棋盘后面不压暗
    if (REAL) bakeGrade();
  }
  // D 写实：调色和暗角只烤进背景层，零件画在上面保持清晰
  function bakeGrade() {
    const x = bg.getContext('2d'), w = bg.width, h = bg.height;
    x.save(); x.setTransform(1, 0, 0, 1, 0, 0);
    if (GLOOK) {
      // G：海报漫画的背景是亮的。轻微虚化（远景），稍降一点饱和度让圆环最突出，再整体提亮、加暖
      // 12-03：漫画画法的背景（墨线、网点）不虚化，否则线条糊掉就没有漫画感了
      if (!RRBg.crisp(bgIndex)) {
        // 虚化强的场景分两次缩放（一次缩太狠，Safari 放大回来会出像素块）
        const k = RRBg.soft(bgIndex);
        for (const f of k > 2.5 ? [k, k / 2] : [k]) {
          const tmp = document.createElement('canvas'); tmp.width = Math.round(w / f); tmp.height = Math.round(h / f);
          const tc = tmp.getContext('2d'); tc.imageSmoothingQuality = 'high'; tc.drawImage(bg, 0, 0, tmp.width, tmp.height);
          x.imageSmoothingQuality = 'high'; x.clearRect(0, 0, w, h); x.drawImage(tmp, 0, 0, w, h);
        }
      }
      x.globalCompositeOperation = 'saturation'; x.fillStyle = 'rgba(128,128,128,0.18)'; x.fillRect(0, 0, w, h);
      x.globalCompositeOperation = 'screen'; x.fillStyle = DAY ? 'rgba(255,240,220,0.12)' : 'rgba(255,170,140,0.22)'; x.fillRect(0, 0, w, h);
      x.restore();
      return;
    }
    if (FLOOK) {
      // F：背景只当布景。虚化 → 去掉一半饱和度（圆环才是全屏最饱和的）→ 黄昏压暗中间调让灯管更亮 / 白天加一层薄雾
      for (const k of [6, 3]) {
        const tmp = document.createElement('canvas'); tmp.width = Math.max(1, Math.round(w / k)); tmp.height = Math.max(1, Math.round(h / k));
        const tx = tmp.getContext('2d'); tx.imageSmoothingQuality = 'high'; tx.drawImage(bg, 0, 0, tmp.width, tmp.height);
        x.imageSmoothingQuality = 'high'; x.clearRect(0, 0, w, h); x.drawImage(tmp, 0, 0, w, h);
      }
      x.globalCompositeOperation = 'saturation'; x.fillStyle = 'rgba(128,128,128,' + (DAY ? 0.45 : 0.4) + ')'; x.fillRect(0, 0, w, h);
      if (DAY) { x.globalCompositeOperation = 'screen'; x.fillStyle = 'rgba(235,245,255,0.18)'; x.fillRect(0, 0, w, h); }
      else { x.globalCompositeOperation = 'multiply'; x.fillStyle = 'rgba(90,60,100,0.35)'; x.fillRect(0, 0, w, h); }
      x.restore();
      return;
    }
    if (ELOOK) {
      // 景深：缩小再放大两次做模糊（不用 ctx.filter，老 Safari 不支持），像相机对焦在棋盘上
      for (const k of [5, 3]) {
        const tmp = document.createElement('canvas'); tmp.width = Math.max(1, Math.round(w / k)); tmp.height = Math.max(1, Math.round(h / k));
        const tx = tmp.getContext('2d'); tx.imageSmoothingQuality = 'high'; tx.drawImage(bg, 0, 0, tmp.width, tmp.height);
        x.imageSmoothingQuality = 'high'; x.clearRect(0, 0, w, h); x.drawImage(tmp, 0, 0, w, h);
      }
      // 提亮、降对比：一层暖色的 screen
      x.globalCompositeOperation = 'screen'; x.fillStyle = 'rgba(255,150,120,0.16)'; x.fillRect(0, 0, w, h);
      x.globalCompositeOperation = 'source-over';
    }
    x.globalCompositeOperation = 'soft-light';
    let g = x.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, 'rgba(0,170,210,0.4)'); g.addColorStop(0.55, 'rgba(255,170,90,0.15)'); g.addColorStop(1, 'rgba(255,110,20,0.45)');
    x.fillStyle = g; x.fillRect(0, 0, w, h);
    x.globalCompositeOperation = 'source-over';
    g = x.createRadialGradient(w / 2, h * 0.48, Math.min(w, h) * 0.45, w / 2, h * 0.48, Math.max(w, h) * 0.8);
    g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, ELOOK ? 'rgba(10,0,6,0.28)' : 'rgba(10,0,6,0.5)');
    x.fillStyle = g; x.fillRect(0, 0, w, h);
    x.restore();
  }
  function resize() {
    DPR = Math.min(3, window.devicePixelRatio || 1);
    W = window.innerWidth; H = window.innerHeight;
    cv.width = Math.round(W * DPR); cv.height = Math.round(H * DPR);
    cv.style.width = W + 'px'; cv.style.height = H + 'px';
    layout();
  }
  const toLogical = (e) => ({ x: (e.clientX - ox) / scale, y: (e.clientY - oy) / scale });
  const panOf = (x) => (W ? Math.max(-1, Math.min(1, ((ox + x * scale) / W) * 2 - 1)) : 0); // 声像：零件在屏幕上的左右位置

  // 找手指下的环：管子、凸钉、它伸出的杆都算
  // 12-05 iPhone 实测：手指点在环旁边常常判成「没点到」，要点好几下。
  // 现在：管子外 30px 内都算点到；几只环都够得着时，优先能转的那只（被扣住的加 12px 距离）；
  // 都不够近就看手指在哪只环里面；再不行，44px 内最近的那只也算。
  function pickRing(p) {
    const near = TUBE / 2 + 30 / scale, far = TUBE / 2 + 44 / scale, pen = 12 / scale;
    let best = -1, bestS = Infinity, inner = -1, innerS = Infinity, any = -1, anyD = Infinity;
    G.rings.forEach((R, i) => {
      if (!S.ring[i]) return;
      let d, inside = false;
      if (R.kind === 'bar') {
        const sv = S.angles[i], t = Math.max(-R.half, Math.min(R.half, (p.x - R.x) * R.ux + (p.y - R.y) * R.uy - sv));
        d = Math.max(0, Math.hypot(p.x - R.x - R.ux * (sv + t), p.y - R.y - R.uy * (sv + t)) - BAR / 2);
      } else {
        const dc = Math.hypot(p.x - R.x, p.y - R.y);
        d = Math.abs(dc - R.r);
        for (const k of C.knobCircles(G, S, i, S.angles[i])) d = Math.min(d, Math.max(0, Math.hypot(p.x - k.x, p.y - k.y) - k.rad));
        inside = dc < R.r;
      }
      const stuck = C.blockReason(G, S, i) ? pen : 0;
      if (d < near && d + stuck < bestS) { best = i; bestS = d + stuck; }
      if (inside && R.r + stuck * 4 < innerS) { inner = i; innerS = R.r + stuck * 4; }
      if (d < far && d < anyD) { any = i; anyD = d; }
    });
    return best >= 0 ? best : inner >= 0 ? inner : any;
  }

  // ---------- 输入 ----------
  // 兜底：任何图片都不能开始拖动（老的 Safari 不认 -webkit-user-drag）
  document.addEventListener('dragstart', (e) => { if (e.target && e.target.tagName === 'IMG') e.preventDefault(); });
  document.addEventListener('pointerdown', () => { const el = $('tip'); if (el.classList.contains('show')) { clearTimeout(tipTimer); el.style.transition = 'none'; el.classList.remove('show'); void el.offsetWidth; el.style.transition = ''; } }, true);
  cv.addEventListener('pointerdown', (e) => onDown(e));
  function onDown(e) {
    SFX.ensure();
    if (won || !G || drag || Guide.locked()) return won ? 'won' : !G ? 'noG' : drag ? 'busy(drag #' + drag.id + ')' : 'guide lock';
    const p = toLogical(e);
    const i = pickRing(p);
    if (i < 0) return 'no ring';
    const why = C.blockReason(G, S, i);
    if (why) {
      shakes[i] = performance.now();
      if (HEIST) HA.locked(panOf(G.rings[i].x)); else SFX.locked();
      HAP.fire('blocked');
      const tnow = performance.now();
      blockedTaps = blockedTaps.filter((x) => tnow - x < 10000).concat([tnow]); blockedTotal++;
      if (blockedTaps.length >= 3) { blockedTaps = []; stuckReact(); }
      if (why === 'owner') {
        // 把它扣住的环闪一下，告诉玩家要先处理谁
        let held = 0;
        G.links.forEach((L) => { if (S.link[L.k] && L.owner === i) { flashLinks[L.k] = performance.now(); held++; } });
        showTip(t('tipOwner', { n: held }), 2600);
      } else showTip(t('tipClosed'), 2600);
      return 'blocked ring' + i + ' (' + why + ')';
    }
    try { cv.setPointerCapture(e.pointerId); } catch (err) { /* 合成事件 */ }
    const R = G.rings[i];
    drag = { i, id: e.pointerId, last: Math.atan2(p.y - R.y, p.x - R.x), lastP: p, bar: R.kind === 'bar', total: 0, tick: 0, lastHit: 0, moved: false,
      det: Math.floor(S.angles[i] / (R.kind === 'bar' ? BAR_STEP : DIAL_STEP)), detN: 0, v: 0, lastT: performance.now(), lastMoveT: 0 };
    lift[i] = { t0: performance.now(), on: true };
    HAP.fire('grab');
    if (hint && !hint.auto) hint = null;
    if (HEIST) HA.touch(panOf(R.x)); else SFX.grab();
    return 'grab ring' + i;
  }

  function onMove(e) {
    if (!drag || e.pointerId !== drag.id || drag.src === 't') return;
    drag.src = 'p';
    const evs = e.getCoalescedEvents ? e.getCoalescedEvents() : [e];
    moveBy(evs.length ? evs : [e]);
  }
  // 12-05 iPhone 实测：有时按住环拖，Safari 一个 pointermove 都不发（moves 0），要按三四下才拖得动。
  // 对策：canvas 上的 touchstart/touchmove 一律 preventDefault（不让系统手势抢这次触摸），
  // 并且 pointermove 没来时用 touchmove 驱动拖动（同一次拖动只认先到的那一种，不会转两遍）。
  const tFind = (e) => { for (const t of e.changedTouches) if (drag && t.identifier === drag.tid) return t; return null; };
  cv.addEventListener('touchstart', (e) => {
    e.preventDefault();
    if (drag && drag.tid == null && e.changedTouches.length) drag.tid = e.changedTouches[0].identifier; // pointerdown 先到，这里记下是哪根手指
  }, { passive: false });
  cv.addEventListener('touchmove', (e) => {
    e.preventDefault();
    if (!drag || drag.src === 'p') return;
    const t = tFind(e); if (!t) return;
    drag.src = 't';
    moveBy([t]);
  }, { passive: false });
  const tEnd = (e) => { if (drag && drag.src === 't' && tFind(e)) endDrag(null); };
  cv.addEventListener('touchend', tEnd);
  cv.addEventListener('touchcancel', tEnd);
  function moveBy(evs) {
    for (const ev of evs) {
      if (!drag) break;
      const p = toLogical(ev), R = G.rings[drag.i];
      if (drag.bar) {
        // 直杆：手指位移投影到杆的方向上
        const d = (p.x - drag.lastP.x) * R.ux + (p.y - drag.lastP.y) * R.uy;
        drag.lastP = p;
        turn(d);
        continue;
      }
      const rad = Math.hypot(p.x - R.x, p.y - R.y);
      if (rad < 10) continue; // 太靠近圆心时角度不稳定
      const a = Math.atan2(p.y - R.y, p.x - R.x);
      const d = C.angDiff(a, drag.last);
      drag.last = a;
      turn(d);
    }
  }
  cv.addEventListener('pointermove', onMove);

  function turn(d) {
    const i = drag.i;
    const events = [];
    const moved = C.sweep(G, S, i, d, events);
    drag.total += drag.bar ? Math.abs(moved) / 40 : Math.abs(moved);
    if (!drag.moved && drag.total > 2 * DEG) {
      drag.moved = true; moves++; everDragged = true;
      if (hint) hint = null;
    }
    if (HEIST) dialSound(i, moved);
    else {
      drag.tick += drag.bar ? Math.abs(moved) / 60 : Math.abs(moved);
      if (drag.tick > 10 * DEG) { drag.tick = 0; SFX.tick(); HAP.fire('tick'); }
    }
    handleEvents(events);
  }

  // 保险柜密码盘：卡位跟着环的绝对角度走（每 6° 一格，每 36° 一个大格）；直杆每滑 14 像素一格
  const DIAL_STEP = 6 * DEG, BAR_STEP = 14;
  function dialSound(i, moved) {
    const R = G.rings[i], now = performance.now(), dt = Math.max(4, now - drag.lastT) / 1000;
    drag.lastT = now;
    if (!moved) return;
    drag.lastMoveT = now;
    const inst = drag.bar ? Math.abs(moved) / dt : Math.abs(moved) / DEG / dt;
    drag.v = drag.v * 0.7 + Math.min(inst, 3000) * 0.3;
    HA.friction(drag.v, drag.bar);
    const idx = Math.floor(S.angles[i] / (drag.bar ? BAR_STEP : DIAL_STEP));
    if (idx === drag.det) return;
    const b = idx > drag.det ? idx : drag.det; // 刚越过的那条卡位线
    drag.det = idx;
    const pan = panOf(R.kind === 'bar' ? R.x + R.ux * S.angles[i] : R.x);
    if (drag.bar) { HA.slideStep(pan); HAP.fire('tick'); return; }
    const major = ((b % 6) + 6) % 6 === 0;
    // 震动比声音稀一半：每两格一下，大格必震
    if (HA.detent(major, R.r, pan, drag.v) && (major || drag.detN++ % 2 === 0)) HAP.fire('tick');
  }

  function handleEvents(events) {
    const now = performance.now(), ft = fxTime();
    let flew = 0;
    for (const ev of events) {
      if (ev.type === 'hit') {
        if (now - (drag ? drag.lastHit : 0) > 140) {
          if (drag) drag.lastHit = now;
          if (HEIST) { HA.knock(panOf(ev.p.x)); alarmT = now; } else SFX.bump();
          HAP.fire('bump');
          fx.push({ type: 'bump', x: ev.p.x, y: ev.p.y, t0: ft });
          shakes[ev.ring] = now - 200; // 轻微一抖
        }
      } else if (ev.type === 'open') {
        const L = G.links[ev.k];
        // 12-02 用户：张开不要视觉效果，只留声音和震动
        if (HEIST) HA.gate(G.rings[L.held] ? G.rings[L.held].r : 36, panOf(L.cx)); else SFX.slip();
        HAP.fire('open');
      } else if (ev.type === 'close') {
        const L = G.links[ev.k];
        if (HEIST) HA.regate(G.rings[L.held] ? G.rings[L.held].r : 36, panOf(L.cx)); else SFX.tick();
        HAP.fire('close');
      } else if (ev.type === 'fly') {
        // 连击序号从 1 开始（1.4 秒内接着飞走的算连击）
        const base = now - combo.t < 1400 ? combo.n : 0;
        flyAway(ev.i, ft + flew * 70, base + flew + 1);
        flew++;
        if (drag && drag.i === ev.i) endDrag(null, true);
      }
    }
    if (flew) {
      combo.n = now - combo.t < 1400 ? combo.n + flew : flew;
      combo.t = now;
      // 进账按“已经飞走的环占几成”涨到本关固定金额；连击只给 ×N 标签和台词，不加钱
      const nR = S.ring.length, gone = S.ring.filter((a) => !a).length;
      score = Math.round(payout(levelIndex) * gone / nR / 100) * 100;
      if (!HEIST) $('score').textContent = money(score); // 劫案皮肤：在 frame() 里滚动上涨
      bumpScore();
      const R = G.rings[events.find((e) => e.type === 'fly').i];
      const wx = R.kind === 'bar' ? R.x : R.x, wy = R.kind === 'bar' ? R.y - 30 : R.y - R.r - 20;
      if (ELOOK) { /* 12-03 用户：每关金额固定，连击不加钱，金额旁边不再弹 ×N（连击仍有台词和表情） */ }
      else if (combo.n >= 2 || flew >= 2) {
        const words = HEIST ? ['', '', 'Cracked!', 'Jackpot!', 'Big Score!', 'Untouchable!'] : ['', '', 'Great!', 'Excellent!', 'Amazing!', 'Unreal!'];
        fx.push({ type: 'word', text: words[Math.min(combo.n, 5)], x: wx, y: wy, t0: ft });
      } else fx.push({ type: 'word', text: HEIST ? 'Click!' : 'Good!', x: wx, y: wy, t0: ft, small: true });
      lastProgress = now;
      if (!S.ring.every((a) => !a)) {
        if (combo.n >= 4 || flew >= 2) Girl.react('comboBig');
        else if (combo.n === 3) Girl.react('combo');
        else if (combo.n === 2) Girl.react('combo2');
        else if (!firstFly) Girl.glance('happy', 1200);
      }
      firstFly = true;
      if (S.ring.every((a) => !a)) {
        // 最后一个零件：慢镜头收尾
        // 最后一个零件刚起步就进入慢镜头，让它在慢动作里拖着光带冲出去
        slowmo = { t0: now + (flew - 1) * 70 + RECOIL * 1000 + 30 };
        // 劫案皮肤不放原来的慢镜头音效：它是往下扫的，听起来像挑战失败
        if (!HEIST) setTimeout(() => SFX.slowmo(), (flew - 1) * 70 + 60);
        win();
      }
    }
  }

  // 零件飞走（B. 跑车尾灯拖影）：零件往后一缩蓄力，然后猛地加速冲出屏幕，身后留下红白两道光带
  const DASH = 0.34;   // 冲出屏幕的时长（秒）
  const RECOIL = 0.05; // 蓄力的时长（秒）
  function flyAway(i, t0, comboN) {
    const R = G.rings[i], ang = S.angles[i];
    const x0 = R.kind === 'bar' ? R.x + R.ux * ang : R.x, y0 = R.kind === 'bar' ? R.y + R.uy * ang : R.y;
    // 方向：从棋盘中心往外，以水平为主（像公路上的车流），中间的零件随机往左或往右
    let dx = x0 - bounds.cx, dy = (y0 - bounds.cy) * 0.35;
    if (Math.hypot(dx, dy) < 24) { dx = Math.random() < 0.5 ? -1 : 1; dy = -0.12; }
    const len = Math.hypot(dx, dy); dx /= len; dy /= len;
    const far = Math.hypot(W, H) / scale + 160; // 保证冲出屏幕
    // 劫案皮肤：不要尾灯拖影，零件原地轻轻浮起、淡掉，化成一把钞票
    fx.push(HEIST ? { type: 'vanish', R, ang, x0, y0, t0 } : { type: 'dash', R, ang, x0, y0, dx, dy, far, t0, combo: comboN });
    // 劫案皮肤不弹“+$200”：和右上角赃款数字的跳动重复（用户 11-28）
    if (!HEIST) fx.push({ type: 'plus', x: x0, y: y0, t0, text: '+' + money(200 * Math.min(comboN, 5)) });
    if (HEIST && !NOBILLS) cashBurst(x0, y0, t0, comboN);
    const pan = panOf(x0);
    setTimeout(() => {
      if (HEIST) { HA.release(comboN - 1, pan); HA.whoosh(comboN - 1); } else { SFX.dash(comboN - 1); SFX.free(Math.max(0, comboN - 1)); }
    }, Math.max(0, (t0 - fxTime()) / Math.max(timeScale, 0.3)));
    HAP.fire('fly');
  }

  let pendingFx = [];
  // 冲刺时零件走过的距离（先往后缩 6 像素，再匀加速）
  function dashDist(f, t) {
    if (t < RECOIL) return -6 * Math.sin((t / RECOIL) * Math.PI / 2);
    const tt = t - RECOIL, acc = (2 * (f.far + 6)) / Math.pow(DASH - RECOIL, 2);
    return -6 + 0.5 * acc * tt * tt;
  }

  // 短路时的零件本体（已经不在棋盘状态里了，单独画）
  function drawGhost(f, alpha, glow) {
    const R = f.R;
    ctx.save();
    ctx.globalAlpha = alpha;
    if (R.kind === 'bar') {
      const ax = R.x + R.ux * (f.ang - R.half), ay = R.y + R.uy * (f.ang - R.half);
      const bx = R.x + R.ux * (f.ang + R.half), by = R.y + R.uy * (f.ang + R.half);
      if (HEIST) goldBar(ax, ay, bx, by, BAR, glow); else lineTube(ax, ay, bx, by, R.color, BAR, glow);
    } else {
      for (const k of R.knobs) drawKnob(R, R.x, R.y, f.ang, k, glow);
      if (R.gap) { const g = R.gap.at + f.ang; arcTube(R.x, R.y, R.r, g + R.gap.w / 2, g - R.gap.w / 2 + TAU, R.color, TUBE, glow, false, f.ang); }
      else arcTube(R.x, R.y, R.r, 0, TAU, R.color, TUBE, glow, true, f.ang);
    }
    ctx.restore();
  }


  function endDrag(e, forced) {
    if (!drag) return;
    if (e && e.pointerId !== drag.id) return;
    lift[drag.i] = { t0: performance.now(), on: false };
    const Rd = G.rings[drag.i];
    drag = null;
    if (HEIST) { HA.friction(0); if (!forced) HA.drop(panOf(Rd.x)); } else if (!forced) SFX.drop();
  }
  cv.addEventListener('pointerup', (e) => endDrag(e));
  cv.addEventListener('pointercancel', (e) => endDrag(e));



  let scoreTimer = 0, comboTimer = 0;
  // E：金额旁边的连击标签「×N」
  function comboTag(n) {
    let el = $('comboTag');
    if (!el) { el = document.createElement('div'); el.id = 'comboTag'; $('scoreBox').appendChild(el); }
    el.textContent = '×' + n;
    el.classList.remove('show'); void el.offsetWidth; el.classList.add('show');
    clearTimeout(comboTimer); comboTimer = setTimeout(() => el.classList.remove('show'), 1300);
  }
  function bumpScore() {
    const el = $('score');
    el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump');
    clearTimeout(scoreTimer);
    if (HEIST) { const b = $('scoreBox'); b.classList.remove('flash'); void b.offsetWidth; b.classList.add('flash'); }
  }

  function win() {
    won = true;
    if (drag) endDrag(null, true);
    const firstClear = progress[levelIndex] == null;
    score = payout(levelIndex); saveScore(levelIndex);
    const ci = chapterIndex(levelIndex), chap = chapterOf(levelIndex), rw = CH.rewardAt(levelIndex);
    const st = rw.kind === 'story' ? storyOf(levelIndex) : null;
    const rsrc = st ? (st.pages ? st.pages[0].img : st.poster) : rw.kind === 'photo' ? chap.photos[rw.i] : chap.videos[rw.i];
    // 提前买下并看过的视频：通关时不再当新剧情自动播
    const isNew = firstClear && !(bought[levelIndex] != null && storySeen[levelIndex]);
    lastFirstClear = isNew;
    if (isNew) markNew(ci, rw.kind, rw.i);
    // 这一关打完正好凑齐本章 20 关 → 解锁下一章的背景
    const newBg = firstClear && ci + 1 < CH.list.length && chapterDone(ci);
    // 12-04 过完一章送 1 个引导道具（同一章只送一次；订阅中也照样累计，到期后还能用）
    const gift = firstClear && chapterDone(ci) ? Store.hints.grant(ci) : 0;
    $('winGift').classList.toggle('show', !!gift);
    if (gift) { $('winGiftT').textContent = t('giftTitle'); $('winGiftS').textContent = t('giftSub'); }
    // 过关：没用提示、没碰壁算“干净利落”，说夸奖的台词；表情都是 wink
    const cleanRun = !hintUsed && blockedTotal === 0;
    const guideExtra = Guide.onWin(levelIndex); // 引导关：台词由 Guide 说，结算弹窗往后推
    if (!guideExtra) setTimeout(() => Girl.react(isNew ? (st && !st.pages ? 'video' : rw.kind) : cleanRun ? 'clean' : 'clear'), 450);
    // 劫案皮肤：保险柜门转开（和“保险箱打开”的声音对齐：把手 → 门闩 → 密封嘶声时门开始转）
    if (HEIST) { setTimeout(() => HA.vault(), 550); stampAt = performance.now() + 850; }
    // ---- 过关弹窗 v2（12-01）：没有拖动次数、没有“漂亮/厉害”、没有重玩 ----
    // 剧情格三种状态：new（第一次通关解锁）/ replay（重玩，点了能重看）/ soon（这关还没有剧情，制作中）
    const wp = $('winPhoto'), isVid = !!(st && !st.pages);
    const ring = Math.floor((levelIndex % PER) / SETN), ep = ci * (PER / SETN) + ring + 1, part = (levelIndex % SETN) + 1;
    const state = st ? (isNew ? 'new' : 'replay') : 'soon';
    winWatched = false;
    wp.className = 'wstory show ' + state + (isVid ? ' isvideo' : st ? ' ispages' : '');
    const th = (chap.thumbs && chap.thumbs[levelIndex]) || (st ? [rsrc, 38] : [chap.girl && chap.girl.expr.happy, 18]);
    // 先把上一关的图撤掉，新图下载好再显示，不会先闪旧图；下载失败（断网）就用陪玩的脸占位，写明要联网
    const wi = $('winPhotoImg'), face = chap.girl && (chap.girl.expr.wink || chap.girl.expr.happy);
    wp.classList.add('wait'); wp.classList.remove('offline');
    wi.removeAttribute('src');
    wi.onload = () => wp.classList.remove('wait');
    wi.onerror = () => {
      const u = wi.getAttribute('src') || '';
      if (/\.webp$/.test(u)) { wi.src = u.replace(/\.webp$/, '.jpg'); return; }
      if (face && u !== face) { wp.classList.add('offline'); wi.style.objectPosition = '50% 18%'; wi.src = face; return; }
      wp.classList.remove('wait');
    };
    wi.style.objectPosition = '50% ' + th[1] + '%';
    wi.src = th[0] || '';
    $('winTag').textContent = state === 'new' ? (isVid ? t('tagNewVideo') : t('tagNew')) : state === 'replay' ? t('replayStory') : t('comingSoon');
    // 剧情格：点一下就在这里播，播完回到结算画面，按钮变回“下一关”
    wp.onclick = () => {
      if (!st) return;
      markSeen(ci, 'story', levelIndex);
      Story.play(storyItems(levelIndex), () => { winWatched = true; syncWinNext(); });
    };
    $('togStory').classList.toggle('hide', !st);
    syncStoryTog();
    $('winBg').classList.toggle('show', newBg);
    if (newBg) $('winBgName').textContent = CH.list[ci + 1].name;
    setTimeout(() => {
      if (HEIST) HA.win(); else SFX.win();
      $('winChap').textContent = chap.name + ' · ' + ((levelIndex % PER) + 1);
      $('winInfo').textContent = levelIndex === LEVELS.length - 1 ? t('demoDone') : '';
      syncWinNext();
      HAP.fire('win');
      // 标题必须一行：放不下就缩字（最小 18px）。要在弹窗显示「之前」缩好：显示之后再缩，标题变矮会把下面的缩略图顶得跳一下（12-04）
      const wt = $('winTitle'); wt.style.fontSize = '';
      for (let fs = 28; fs > 18 && wt.scrollWidth > wt.clientWidth; fs -= 1) wt.style.fontSize = fs - 1 + 'px';
      $('win').classList.add('show');
      Subs.syncBadge(!!gift);
    }, (HEIST ? 2600 : 1900) + guideExtra);
  }
  // 主按钮：这一关有新剧情、开关开着、还没在弹窗里看过 →「看剧情 ▶」（看完自动进下一关）；否则「下一关 ›」
  let winWatched = false;
  function willPlayStory() { return storyOn() && !!storyOf(levelIndex) && (lastFirstClear || !!TEST_LEVEL) && !winWatched; }
  function syncWinNext() {
    const last = levelIndex === LEVELS.length - 1;
    $('btnNextLabel').textContent = willPlayStory() ? t('watchStory') : last ? t('toLevels') : t('next');
    // 点击引导分两种：插画页 = 翻看（页数图标 + 页数），视频 = 播放（中间播放键）
    const st = storyOf(levelIndex), how = $('winHow');
    // 12-03 用户：不管自动播放开不开，过关弹窗都显示剧情缩略图（12-02 的「开着就隐藏」撤掉）
    if (!st) { how.innerHTML = ''; return; }
    if (winWatched) { how.textContent = '✓ ' + t('watched'); return; }
    how.innerHTML = st.pages
      ? '<svg viewBox="0 0 20 20" aria-hidden="true"><rect x="6" y="2" width="11" height="14" rx="1.5"/><rect x="3" y="4.5" width="11" height="14" rx="1.5"/></svg>' + t('tapToRead') + ' · ' + t('pagesN', { n: st.pages.length })
      : t('tapToPlay');
  }

  // ---------- 提示：求解器算出下一步，用手指动画演示 ----------
  function showHint(auto) {
    if (won || !G) return;
    // 12-04 引导道具：只有玩家手动点手电筒才扣 1 个（自动提示、新手引导里的提示不扣；同一个提示还亮着时再点不重复扣）。
    // 订阅中不扣。一个都没有 → 弹「用完了」条，带订阅键
    const charge = !auto && !Guide.any() && !(hint && !hint.auto);
    if (charge && !Store.hints.canUse()) { Subs.outOfHints(); return; }
    const m = C.hintMove(G, S, C.hintBudget(G));
    if (!m) { showTip(t('tipDead')); return; } // 没解（死局）不扣
    hint = { i: m.ring, delta: m.delta, t0: performance.now(), auto: !!auto };
    if (!auto) {
      hintUsed = true; showTip(t('tipHint'), 2600); Girl.react('hint');
      if (charge && Store.hints.use() === 'spent') Subs.syncBadge(true);
    }
  }

  // ---------- 按钮 ----------
  function btn(id, fn) {
    const el = $(id);
    el.addEventListener('click', () => {
      // 按钮所在的面板没打开时一律不响应（防止误触到隐藏面板里的按钮）
      const panel = el.closest('.overlay');
      if (panel && !panel.classList.contains('show')) return;
      SFX.ensure(); if (HEIST) HA.button(); else SFX.button(); if (!/iP(hone|ad|od)/.test(navigator.userAgent)) HAP.fire('tap'); fn();
    });
  }
  btn('btnReset', () => loadLevel(levelIndex));
  btn('btnHint', () => { if (Guide.locked()) return; showHint(false); });
  // ---------- 设置 ----------
  function syncToggles() {
    $('togMusic').classList.toggle('off', !SFX.music);
    $('togSound').classList.toggle('off', SFX.muted);
    $('togVibe').classList.toggle('off', !HAP.enabled);
    $('langVal').textContent = I18N.name(I18N.lang);
  }
  function openSettings() { syncToggles(); $('langList').classList.remove('open', 'closing'); $('btnLang').classList.remove('open'); $('settings').classList.add('show'); }
  function closeSettings() { $('settings').classList.remove('show'); }
  btn('btnSettings', openSettings);
  btn('btnCloseSettings', closeSettings);
  btn('togMusic', () => { SFX.setMusic(!SFX.music); syncToggles(); showTip(t('musicSoon'), 1800, true); });
  btn('togSound', () => { SFX.toggle(); syncToggles(); });
  btn('togVibe', () => { HAP.set(!HAP.enabled); syncToggles(); });
  // 语言：半透明下拉弹窗，从语言按钮下方展开；选中后短暂高亮再收回
  function langOpen(on) {
    const box = $('langList'), b = $('btnLang');
    if (on) {
      box.style.top = (b.offsetTop + b.offsetHeight + 6) + 'px';
      box.classList.remove('closing'); box.classList.add('open'); b.classList.add('open');
    } else if (box.classList.contains('open')) {
      box.classList.remove('open'); box.classList.add('closing'); b.classList.remove('open');
      setTimeout(() => box.classList.remove('closing'), 260);
    }
  }
  btn('btnLang', () => {
    const box = $('langList');
    if (!box.children.length) {
      I18N.ORDER.forEach((code) => {
        const b = document.createElement('button');
        b.innerHTML = '<span>' + I18N.name(code) + '</span><i>✓</i>';
        b.dataset.code = code;
        b.addEventListener('click', (e) => {
          e.stopPropagation();
          if (!$('settings').classList.contains('show')) return;
          SFX.button(); HAP.fire('tap'); I18N.set(code); refreshTexts(); syncToggles(); markLang();
          b.classList.add('pick'); setTimeout(() => { b.classList.remove('pick'); langOpen(false); }, 140);
        });
        box.appendChild(b);
        HAP.attach(b);
      });
    }
    markLang();
    langOpen(!box.classList.contains('open'));
  });
  // 点弹窗外面收起
  $('settings').addEventListener('pointerdown', (e) => { if (!e.target.closest('#langList') && !e.target.closest('#btnLang')) langOpen(false); });
  function markLang() { [...$('langList').children].forEach((b) => b.classList.toggle('on', b.dataset.code === I18N.lang)); }
  btn('btnAlbum', openAlbum);
  btn('btnCloseAlbum', () => { $('album').classList.remove('show'); $('albumNew').classList.toggle('on', hasNew()); if ($('menu').classList.contains('show')) renderStrip(homeCh); });
  btn('btnCloseViewer', closeViewer);
  $('viewer').addEventListener('click', (e) => { if (e.target.id === 'viewer' || e.target.id === 'viewImg') closeViewer(); });
  btn('btnRestart', () => { closeSettings(); loadLevel(levelIndex); });
  $('settings').addEventListener('click', (e) => { if (e.target.id === 'settings') closeSettings(); });
  // 切换语言后刷新所有文字
  function refreshTexts() {
    I18N.apply();
    $('lvNum').textContent = t('level') + ' ' + (levelIndex + 1);
    Reel.badge();
    if ($('menu').classList.contains('show')) openMenu();
    if ($('album').classList.contains('show')) openAlbum();
  }
  // 下一关：打开了「每关后看剧情」、这一关有剧情、而且是第一次通关（测试页每次都播）→ 先播剧情再进下一关
  btn('btnNext', () => {
    $('win').classList.remove('show');
    const go = () => { if (TEST_LEVEL) loadLevel(TEST_TO && levelIndex + 1 < TEST_TO ? levelIndex + 1 : TEST_TO ? TEST_LEVEL - 1 : levelIndex); else if (levelIndex < LEVELS.length - 1) loadLevel(levelIndex + 1); else openMenu(); };
    if (willPlayStory()) { markSeen(chapterIndex(levelIndex), 'story', levelIndex); Story.play(storyItems(levelIndex), go); } else go();
  });
  btn('togStory', () => { try { localStorage.setItem(STORY_KEY, storyOn() ? '0' : '1'); } catch (e) { /* 隐私模式 */ } syncStoryTog(); });
  function syncStoryTog() { $('togStory').classList.toggle('on', storyOn()); if ($('win').classList.contains('show') || won) syncWinNext(); }
  btn('btnStorySkip', () => Story.skip());
  // iPhone：按钮上盖透明原生开关，直接点按就有震感
  ['btnSettings', 'btnReset', 'btnHint', 'togMusic', 'togSound', 'togVibe', 'btnLang', 'btnRestart', 'btnCloseSettings', 'btnNext', 'togStory']
    .forEach((id) => HAP.attach($(id)));
  I18N.apply();

  // ---------- 剧情（docs/story.md）：插画页 + 视频 ----------
  const STORY_KEY = 'neonheist-story', STORY_SEEN = 'neonheist-story-seen';
  const storyOn = () => { try { return localStorage.getItem(STORY_KEY) !== '0'; } catch (e) { return true; } }; // 默认打开
  let storySeen = {};
  try { storySeen = JSON.parse(localStorage.getItem(STORY_SEEN)) || {}; } catch (e) { storySeen = {}; }
  let lastFirstClear = false;
  function storyOf(n) { const ch = chapterOf(n); return (ch && ch.story && ch.story[n]) || null; }
  // 一关的剧情拆成播放队列：每页一项；困难关是一段视频（还没做时播 poster 占位）
  function storyItems(n) {
    const st = storyOf(n);
    if (!st) return [];
    return st.pages ? st.pages.map((page) => ({ n, page })) : [{ n, video: st.video, poster: st.poster }];
  }
  // 自己赚来的解锁：通关、或花钱买下。订阅只多解锁「视频」，到期后回到这个规则
  const ownUnlocked = (n) => UNLOCK_ALL || cleared(n) || bought[n] != null;
  const storyUnlocked = (n) => ownUnlocked(n) || (Store.sub.active() && (() => { const s = storyOf(n); return !!(s && !s.pages); })());
  const Story = (() => {
    const box = $('story'), img = $('storyImg'), vid = $('storyVid'), zones = { top: box.querySelector('.sz-top'), c: box.querySelector('.sz-c'), bot: box.querySelector('.sz-bot') };
    const spos = box.querySelector('.spos'), stails = box.querySelector('.stails');
    let q = [], k = 0, done = null, shown = 0, total = 0, timers = [], waiting = false, readyAt = 0;
    // 12-05 气泡摆在说话人旁边（src/storylayout.js + src/storypos.js）：cur 记着这一页的气泡，窗口变了重新摆
    let cur = null;
    const SVGNS = 'http://www.w3.org/2000/svg';
    function layoutPage() {
      if (!cur) return;
      const c = cur, r = c.box.getBoundingClientRect();
      if (!r.width || !r.height) return;
      const cs = getComputedStyle(zones.top), cb = getComputedStyle(zones.bot);
      const iw = img.naturalWidth || 1080, ih = img.naturalHeight || 1920, cv = StoryLayout.cover(r.width, r.height, iw, ih);
      // 手摆数据里的 w = 气泡最宽占图片宽度的百分比（窄的地方让字多折几行，不去压脸）
      c.els.forEach((e, i) => { const d = (c.pos.bubbles || []).find((b) => b.i === i); e.style.maxWidth = d && d.w ? Math.round(d.w / 100 * cv.dw) + 'px' : ''; });
      const items = c.els.map((e) => ({ w: e.offsetWidth, h: e.offsetHeight }));
      const res = StoryLayout.place({ W: r.width, H: r.height, iw, ih,
        top: parseFloat(cs.top) || 58, bottom: parseFloat(cb.bottom) || 52, margin: 12, page: c.pos, items });
      stails.textContent = '';
      c.els.forEach((e, i) => {
        const p = res[i]; if (!p) return;
        e.style.left = Math.round(p.x) + 'px'; e.style.top = Math.round(p.y) + 'px';
        if (!p.tail) return;
        const t = p.tail, st = getComputedStyle(e), pt = (a) => a.x.toFixed(1) + ',' + a.y.toFixed(1);
        const g = document.createElementNS(SVGNS, 'g'), f = document.createElementNS(SVGNS, 'polygon'), l = document.createElementNS(SVGNS, 'polyline');
        g.setAttribute('class', 'st' + (e.classList.contains('show') ? ' show' : ''));
        g.dataset.i = i;
        g.style.transformOrigin = Math.round(p.x + p.w / 2) + 'px ' + Math.round(p.y + p.h / 2) + 'px';
        f.setAttribute('points', [t.i1, t.b1, t.tip, t.b2, t.i2].map(pt).join(' ')); f.setAttribute('fill', st.backgroundColor);
        l.setAttribute('points', [t.b1, t.tip, t.b2].map(pt).join(' ')); l.setAttribute('fill', 'none');
        l.setAttribute('stroke', st.borderTopColor); l.setAttribute('stroke-width', '3'); l.setAttribute('stroke-linejoin', 'round');
        g.appendChild(f); g.appendChild(l); stails.appendChild(g);
      });
    }
    function revealBubble(i) {
      const e = cur && cur.els[i]; if (e) e.classList.add('show');
      const g = stails.querySelector('.st[data-i="' + i + '"]'); if (g) g.classList.add('show');
    }
    window.addEventListener('resize', () => { if (cur && box.classList.contains('show')) layoutPage(); });
    // 12-04：从剧情视频条点开的视频，播完不直接关，出一张收尾卡（下一集 / 请订阅或兑换 / 即将更新）
    let endOpt = null, ending = null;
    function reset() {
      timers.forEach(clearTimeout); timers = []; waiting = false; box.classList.remove('loading');
      Object.values(zones).forEach((z) => { z.innerHTML = ''; });
      spos.textContent = ''; stails.textContent = ''; cur = null;
      vid.onended = null; vid.pause();
      ending = null; box.classList.remove('ending', 'end-next', 'end-locked', 'end-soon');
    }
    function show() {
      reset();
      const it = q[k];
      storySeen[it.n] = true;
      try { localStorage.setItem(STORY_SEEN, JSON.stringify(storySeen)); } catch (e) { /* 隐私模式 */ }
      box.classList.toggle('isvid', !!it.video);
      $('storyCount').textContent = q.length > 1 ? (k + 1) + ' / ' + q.length : '';
      shown = 0; total = 0;
      if (it.page) {
        // 12-02 用户：点了「继续」要等下一张插画真正刷新出来，加载完之前的点击一律不算（Skip 除外）
        const bs = it.page.bubbles || [];
        total = bs.length;
        waiting = true; box.classList.add('loading');
        const myK = k, ready = () => {
          if (k !== myK || !waiting) return;
          waiting = false; box.classList.remove('loading'); readyAt = performance.now();
          // 对白一个接一个冒出来（0.35 秒开始，之后每 0.9 秒一个）；点一下立刻全部出来
          const pos = window.StoryLayout && window.RRStoryPos && window.RRStoryPos[it.page.img];
          const usePos = !!(pos && pos.bubbles && pos.bubbles.length === bs.length);
          const els = [];
          bs.forEach((b, i) => {
            const el = document.createElement('div');
            el.className = 'sb at-' + b.at + ' who-' + b.who + (usePos ? ' pos' : '');
            el.textContent = b[I18N.lang] || b.en;
            els.push(el);
            if (usePos) spos.appendChild(el); else (b.at === 'c' ? zones.c : /^t/.test(b.at) ? zones.top : zones.bot).appendChild(el);
            timers.push(setTimeout(() => { if (usePos) revealBubble(i); else el.classList.add('show'); shown = i + 1; }, 350 + i * 900));
          });
          if (usePos) { cur = { els, pos, box: spos }; layoutPage(); }
        };
        vid.style.display = 'none'; img.style.display = '';
        img.onload = ready;
        img.src = it.page.img;
        if (img.complete && img.naturalWidth) ready();
      } else if (it.video) {
        // 先显示封面帧，避免开始播放前黑屏；视频本身没有声音，静音自动播放在 iPhone 上也能直接开始
        img.style.display = 'none'; vid.style.display = ''; vid.muted = true; vid.poster = it.poster || ''; vid.src = it.video; vid.onended = next;
        vid.play().catch(() => { /* iOS 需要再点一下 */ });
      } else {
        vid.style.display = 'none'; img.style.display = ''; img.src = it.poster;
        timers.push(setTimeout(next, 2500));
      }
    }
    function next() { if (k + 1 < q.length) { k++; show(); } else if (endOpt) showEnd(); else finish(); }
    function showEnd() {
      const e = endOpt; endOpt = null;
      reset(); ending = e;
      box.classList.add('ending', 'end-' + e.kind);
      // 下一集：不出卡，只在右下显示箭头（CSS 按 end-next 切换）
      $('storyEndText').textContent = e.kind === 'next' ? '' : e.text;
      const b = $('storyEndBtn'); b.textContent = e.kind === 'next' ? '' : e.btn || ''; b.style.display = e.btn && e.kind !== 'next' ? '' : 'none';
      $('storyNextBtn').setAttribute('aria-label', t('storyNextEp'));
      $('storyCount').textContent = '';
    }
    // 收尾卡上的按钮：下一集接着播（不关播放器）；兑换回到视频条并打开购买提示
    function endGo() {
      const e = ending; if (!e || !e.go) return;
      const r = e.go();
      if (r && r.items && r.items.length) { reset(); q = r.items; k = 0; endOpt = r.end || null; show(); }
    }
    // 12-04 用户：视频条里播的，右上从「跳过」改成「‹ 返回」，点了回到视频条（和右下箭头不再功能重叠）；过关弹窗、相册里照旧是「跳过 ›」
    const skipBtn = $('btnStorySkip');
    function skipLabel(back) {
      skipBtn.innerHTML = back ? '‹ <span data-i18n="storyBack">' + t('storyBack') + '</span>' : '<span data-i18n="skip">' + t('skip') + '</span> ›';
    }
    function skip() { finish(); }
    function tap() {
      // 新图还没出来，或刚出来不到 0.3 秒（防连点跳页）：不翻页
      if (waiting || performance.now() - readyAt < 300) return;
      if (ending) { if (ending.kind === 'soon') finish(); return; } // 收尾卡：点空白处只有「即将更新」会关
      // 视频：点画面不跳过（跳过用右上角 Skip）；iPhone 没自动播放时，点一下开始播
      if (q[k] && q[k].video) { if (vid.paused) vid.play().catch(() => {}); return; }
      if (q[k] && q[k].page && shown < total) {
        timers.forEach(clearTimeout); timers = [];
        box.querySelectorAll('.sb').forEach((e) => e.classList.add('show')); stails.querySelectorAll('.st').forEach((g) => g.classList.add('show')); shown = total;
        return;
      }
      next();
    }
    function finish() {
      if (!box.classList.contains('show')) return;
      reset(); endOpt = null; vid.removeAttribute('src');
      box.classList.remove('show');
      const d = done; done = null;
      if (d) d();
      if ($('album').classList.contains('show')) openAlbum();
    }
    function play(items, cb, end) {
      if (!items.length) { if (cb) cb(); return; }
      q = items; k = 0; done = cb || null; endOpt = end || null; skipLabel(!!end);
      box.classList.add('show');
      show();
    }
    box.addEventListener('click', (e) => { if (!e.target.closest('#btnStorySkip, #storyEndBtn, #storyNextBtn') && box.classList.contains('show')) tap(); });
    btn('storyEndBtn', endGo);
    btn('storyNextBtn', endGo);
    // 有的 iPhone 不加载 WebP（锁定模式）：换成同名 .jpg
    img.addEventListener('error', () => {
      const u = img.getAttribute('src') || '';
      if (/\.webp$/.test(u)) { img.src = u.replace(/\.webp$/, '.jpg'); return; }
      box.classList.add('offline'); // 断网：画面中间写「联网后可以看这段剧情」，对白照常出，点一下继续
      if (img.onload) img.onload();
    });
    img.addEventListener('load', () => { if (img.naturalWidth) box.classList.remove('offline'); });
    return { play, finish, skip };
  })();
  // 相册里的剧情：每 5 关一集，一集点一下就从头连播（插画 + 视频）；「继续看剧情」从第一段没看过的开始
  function episodes() {
    const eps = [];
    CH.list.forEach((chap, ci) => {
      if (!chap.story) return;
      for (let set = 0; set < PER / SETN; set++) {
        const lv = [];
        for (let j = 0; j < SETN; j++) { const n = ci * PER + set * SETN + j; if (chap.story[n]) lv.push(n); }
        if (lv.length) eps.push({ ci, no: ci * (PER / SETN) + set + 1, lv, a: ci * PER + set * SETN + 1, b: ci * PER + set * SETN + SETN });
      }
    });
    return eps;
  }
  const epItems = (ep, from) => ep.lv.filter((n) => storyUnlocked(n) && (from == null || n >= from)).flatMap(storyItems);
  function storySection() {
    const eps = episodes();
    if (!eps.length) return null;
    const sec = document.createElement('div');
    sec.className = 'asec astory';
    const firstNew = eps.flatMap((e) => e.lv).find((n) => storyUnlocked(n) && !storySeen[n]);
    sec.innerHTML = '<div class="ahead"><b>' + t('story') + '</b></div>';
    if (firstNew != null) {
      const cont = document.createElement('button');
      cont.className = 'scont';
      cont.innerHTML = '▶ ' + t('storyContinue');
      cont.addEventListener('click', () => { const ep = eps.find((e) => e.lv.includes(firstNew)); Story.play(epItems(ep, firstNew)); });
      sec.appendChild(cont);
    }
    const row = document.createElement('div');
    row.className = 'eprow';
    for (const ep of eps) {
      const got = ep.lv.filter(storyUnlocked), fresh = got.some((n) => !storySeen[n]);
      const s0 = storyOf(ep.lv[0]), thumb = s0.pages ? s0.pages[0].img : s0.poster;
      const c = document.createElement('button');
      c.className = 'epcard' + (got.length ? '' : ' locked');
      c.innerHTML = '<span class="th" style="background-image:url(' + thumb + ')">' + (fresh ? '<em>' + t('storyNew') + '</em>' : '') + (got.length ? '<i>▶</i>' : '<i>🔒</i>') + '</span>' +
        '<b>' + t('episodeN', { n: ep.no }) + '</b><small>' + (got.length ? t('levelsRange', { a: ep.a, b: ep.b }) + ' · ' + got.length + '/' + ep.lv.length : t('storyLocked', { n: ep.lv[0] + 1 })) + '</small>';
      if (got.length) c.addEventListener('click', () => Story.play(epItems(ep)));
      row.appendChild(c);
    }
    sec.appendChild(row);
    return sec;
  }

  // ---------- 主页：相册 + 章节 + 关卡转盘 ----------
  let homeCh = 0, homeMid = 0;
  const chapterLevels = (ci) => Math.max(0, Math.min(PER, LEVELS.length - ci * PER)); // 这一章已经做好的关卡数
  const chapterOpen = (ci) => chapterLevels(ci) > 0 && (UNLOCK_ALL || bgUnlocked(ci));
  // 新章节第一次开放时，章节按钮上显示 NEW，点过以后消失
  const chSeenKey = (ci) => 'ch:' + ci;

  function openMenu() {
    // 默认显示“下一关要玩的”那一章：通关第 20 关后，自动切到新开放的章节
    let target = levelIndex;
    while (target + 1 < LEVELS.length && cleared(target) && unlocked(target + 1)) target++;
    homeCh = chapterIndex(target);
    renderChips();
    renderChapter(homeCh, target);
    $('albumNew').classList.toggle('on', hasNew());
    $('menu').classList.add('show');
  }

  function renderChips() {
    const box = $('chapters');
    box.innerHTML = '';
    CH.list.forEach((chap, ci) => {
      const open = chapterOpen(ci), b = document.createElement('button');
      if (open && ci > 0 && seen[chSeenKey(ci)] == null) { seen[chSeenKey(ci)] = false; saveSeen(); }
      b.className = 'chip' + (ci === homeCh ? ' on' : '') + (open ? '' : ' locked') + (open && seen[chSeenKey(ci)] === false ? ' new' : '');
      b.innerHTML = (open ? '' : '🔒 ') + chap.name + '<small>' + (open ? chapterCount(ci) + '/' + PER : '') + '</small>';
      b.addEventListener('click', () => {
        SFX.button();
        if (!open) {
          // 锁住的章节：抖一下，写明解锁标准
          b.classList.remove('shake'); void b.offsetWidth; b.classList.add('shake'); HAP.fire('blocked');
          $('chapterNote').textContent = chapterLevels(ci) ? t('bgLocked', { n: PER, c: CH.list[ci - 1].name }) : t('comingSoon');
          return;
        }
        homeCh = ci;
        renderChips();
        renderChapter(ci, levelIndex >= ci * PER && levelIndex < (ci + 1) * PER ? levelIndex : ci * PER);
      });
      box.appendChild(b);
      HAP.attach(b);
    });
    const on = box.children[homeCh];
    if (on) on.scrollIntoView({ block: 'nearest', inline: 'center' });
  }

  function renderChapter(ci, focus) {
    if (seen[chSeenKey(ci)] === false) { seen[chSeenKey(ci)] = true; saveSeen(); }
    $('chapterNote').textContent = '';
    renderStrip(ci);
    const box = $('levels');
    box.innerHTML = '';
    for (let n = ci * PER; n < ci * PER + chapterLevels(ci); n++) {
      const open = unlocked(n), best = progress[n], rw = CH.rewardAt(n), c = document.createElement('button');
      c.className = 'lvcard' + (open ? '' : ' locked') + (n === levelIndex ? ' current' : '');
      c.dataset.n = n;
      c.innerHTML = (CH.isHard(n) ? '<b class="hard">' + t('hard') + '</b>' : '') + '<span class="big">' + (n + 1) + '</span>' + // 首页只显示总关卡号（用户 11-28：去掉章内编号）
        // 第 1-5 关（有剧情的关卡）奖励是剧情，不是照片：卡片上别写成 Photo N
        '<span class="rw">' + (rw.kind === 'video' ? '▶ ' + t('video') : rw.kind === 'story' ? '▶ ' + t('story') : '✦ ' + t('photoN', { n: rw.i + 1 })) + '</span>' +
        '<span class="best">' + (open ? (best != null ? '✓ ' + best : '') : '🔒') + '</span>';
      c.addEventListener('click', () => {
        // 点旁边的卡片先滑到中间；点中间那张直接开始
        if (+c.dataset.n !== homeMid) { centerCard(c, true); return; }
        playMid();
      });
      box.appendChild(c);
    }
    // 立刻居中（不等下一帧，免得玩家先点了卡片又被拉回来）
    const f = box.querySelector('[data-n="' + focus + '"]') || box.firstChild;
    if (f) centerCard(f, false);
  }

  // 代码触发的滑动（点卡片、打开主页）：滑完之前选中的关卡固定为目标，不跟着中途经过的卡片变
  let pinUntil = 0;
  function centerCard(c, smooth) {
    const box = $('levels');
    homeMid = +c.dataset.n; pinUntil = performance.now() + (smooth ? 700 : 150);
    box.scrollTo({ left: c.offsetLeft + c.offsetWidth / 2 - box.clientWidth / 2, behavior: smooth ? 'smooth' : 'auto' });
    updatePlay(); scaleCards();
  }
  // 按离中心的距离缩放：中间最大，两边渐小渐暗
  function scaleCards() {
    const box = $('levels'), mid = box.scrollLeft + box.clientWidth / 2;
    let best = null, bestD = Infinity;
    for (const c of box.children) {
      const d = Math.abs(c.offsetLeft + c.offsetWidth / 2 - mid), k = Math.min(1, d / 150);
      c.style.setProperty('--s', (1 - 0.3 * k).toFixed(3));
      c.style.setProperty('--o', (1 - 0.5 * k).toFixed(3));
      c.style.zIndex = String(100 - Math.round(k * 50));
      if (d < bestD) { bestD = d; best = c; }
    }
    if (performance.now() < pinUntil) { for (const c of box.children) c.classList.toggle('mid', +c.dataset.n === homeMid); return; }
    for (const c of box.children) c.classList.toggle('mid', c === best);
    if (best && +best.dataset.n !== homeMid) { homeMid = +best.dataset.n; updatePlay(); HAP.fire('tick'); }
  }
  $('levels').addEventListener('scroll', () => requestAnimationFrame(scaleCards), { passive: true });
  function updatePlay() {
    const open = unlocked(homeMid), b = $('btnPlay');
    b.classList.toggle('locked', !open);
    $('playLabel').textContent = (open ? t('play') + ' · ' : '🔒 ') + t('level') + ' ' + (homeMid + 1);
  }
  function playMid() {
    if (!unlocked(homeMid)) { HAP.fire('blocked'); $('chapterNote').textContent = t('unlockAt', { n: homeMid }); return; }
    SFX.ensure(); SFX.button(); $('menu').classList.remove('show'); loadLevel(homeMid);
  }
  btn('btnPlay', playMid);

  // 关卡条放不下「章节名 · 关号」时缩字（最小 13px），不出省略号
  function fitLvName() {
    const el = $('lvName'); el.style.fontSize = '';
    for (let fs = parseFloat(getComputedStyle(el).fontSize), k = 0; k < 8 && el.scrollWidth > el.clientWidth + 1 && fs > 13; k++) { fs -= 1; el.style.fontSize = fs + 'px'; }
  }
  window.addEventListener('resize', () => setTimeout(fitLvName, 50));
  // ---------- 选关 v4（12-05）：沙滩排球画面 + 左右滑动的关卡数字（画面母版和合成脚本在 assets-src/beach/）----------
  // 上面：一张球场图（assets/beach/court.webp，1024×1536）+ 每人一张抠好的图，按远近叠放，后面的先画。不显示名字（用户 12-05）。
  //       远景：Vivian 和 Nico 站在球网另一边、夕阳前面，比近景小一圈、稍暗（.far），上半身隔着球网（.bvnet）；点不了（点 Vivian 只提示一句）。
  //       近景：球网到屏幕下边这块沙地，放各章女主；每章解锁一章才出现一位；选中的那位身后的光慢慢闪；点她就换到她那一章。
  // 下面：这一章已解锁的关，一排数字。最新一关大号橙色、靠在最右边；前面的灰色打勾；往左滑看更早的；点数字直接进关。
  //       标题行右边「设为背景」：之后所有关卡都用这一章的场景，再点一次换回跟章节走。
  let pkCh = 0, pkToastT = 0;
  // 站位：球场图里的像素。x 是脚底中点，foot 是图的下边，w/h 是图的大小；sh 是脚下影子的宽，shY 是影子的位置，shX 是影子中心在图里的横向比例（默认 0.5）（Kira 跳在空中，影子在脚下面）。
  // 图的宽高比要和 assets/beach/*.webp 一样（webp 是 布局高 × 1.2 出的，脚本见 assets-src/beach/crop.js）。
  // 第 4 章：还没有人物图，先放剪影。第 5 章画面里还没有位置。
  const BV_W = 1024, BV_H = 1536;
  const BV_POS = [
    { src: 'assets/beach/kira.webp', x: 250, foot: 1475, w: 406, h: 640, sh: 250, shY: 1522 },
    { src: 'assets/beach/mika.webp', x: 800, foot: 1150, w: 302, h: 620, sh: 260, shY: 1143, shX: 0.41 },
    { src: 'assets/beach/margaux.webp', x: 225, foot: 905, w: 420, h: 304 },
    { x: 560, foot: 1470, w: 190, h: 400, sh: 200 },
    null,
  ];
  const BV_VIV = { src: 'assets/beach/vivian.webp', x: 590, foot: 790, w: 147, h: 400, sh: 160 };
  const BV_NICO = { src: 'assets/beach/nico.webp', x: 712, foot: 785, w: 134, h: 400, sh: 150 };
  // 球网前景层：从球场图里抠出的网格和网边（assets-src/beach/netmask.js），盖在 Vivian、Nico 上半身前面
  const BV_NET = { x0: 60, y0: 80, w: 964, h: 480 };
  const bvSil = (fill) => '<svg viewBox="0 0 120 160" preserveAspectRatio="none" aria-hidden="true" style="position:absolute;inset:0;width:100%;height:100%"><path d="M60 10c12 0 21 10 21 23s-9 24-21 24-21-11-21-24 9-23 21-23zM50 56h20v8c18 4 30 30 32 96H18c2-66 14-92 32-96z" fill="' + fill + '" stroke="#1a0b2e" stroke-width="3"/></svg>';
  function pkToast(text) { const el = $('pkNote'); el.textContent = text; el.classList.add('on'); clearTimeout(pkToastT); pkToastT = setTimeout(() => el.classList.remove('on'), 1700); }
  function openPicker() {
    if (won || $('picker').classList.contains('show')) return;
    pkCh = chapterIndex(levelIndex);
    $('picker').classList.add('show');
    renderPicker();
  }
  function closePicker() { $('picker').classList.remove('show'); }
  function bvSlot(cls, p, inner) {
    const d = document.createElement('div');
    d.className = 'bvslot ' + cls;
    const pc = (v, of) => (v / of * 100).toFixed(2) + '%';
    d.style.left = pc(p.x - p.w / 2, BV_W); d.style.top = pc(p.foot - p.h, BV_H); d.style.width = pc(p.w, BV_W); d.style.height = pc(p.h, BV_H);
    const shd = p.sh ? '<div class="shd" style="left:' + ((p.shX || 0.5) * 100).toFixed(1) + '%;top:' + pc((p.shY || p.foot) - (p.foot - p.h), p.h) + ';width:' + pc(p.sh, p.w) + ';height:' + pc(p.sh * 0.2, p.h) + '"></div>' : '';
    d.innerHTML = shd + '<div class="glow"></div>' + inner + '<div class="hit"></div>';
    return d;
  }
  const bvImg = (src) => '<img src="' + src + '" alt="" draggable="false">';
  function renderPicker() {
    const box = $('bvSlots'); box.innerHTML = '';
    const items = []; // [位置, 元素]，最后按 foot 从小到大放进去（后面的先画）
    const viv = bvSlot('far viv', BV_VIV, bvImg(BV_VIV.src));
    viv.querySelector('.hit').addEventListener('click', () => { viv.classList.remove('shake'); void viv.offsetWidth; viv.classList.add('shake'); HAP.fire('blocked'); pkToast(t('vivNo')); });
    items.push([BV_VIV, viv]);
    items.push([BV_NICO, bvSlot('far nico', BV_NICO, bvImg(BV_NICO.src))]);
    const net = document.createElement('img'); net.className = 'bvnet'; net.src = 'assets/beach/net.webp'; net.alt = ''; net.draggable = false;
    Object.assign(net.style, { left: (BV_NET.x0 / BV_W * 100) + '%', top: (BV_NET.y0 / BV_H * 100) + '%', width: (BV_NET.w / BV_W * 100) + '%', height: (BV_NET.h / BV_H * 100) + '%' });
    items.push([{ foot: 815 }, net]);
    const haze = document.createElement('div'); haze.className = 'bvhaze'; // 远景和近景之间一层暖色薄雾
    items.push([{ foot: 816 }, haze]);
    for (let ci = 0; ci < CH.list.length; ci++) {
      const p = BV_POS[ci];
      if (!p || !chapterOpen(ci)) continue; // 没解锁或画面里还没位置：不画
      const d = bvSlot('pick' + (ci === pkCh ? ' sel' : ''), p, p.src ? bvImg(p.src) : bvSil(['#ff8a4c', '#ff4f9a', '#1f9e6e', '#4f9dff', '#a274ff'][ci]));
      const go = () => { if (ci === pkCh) return; SFX.button(); HAP.fire('tap'); pkCh = ci; renderPicker(); };
      d.querySelector('.hit').addEventListener('click', go);
      items.push([p, d]);
    }
    items.sort((a, b) => a[0].foot - b[0].foot).forEach(([, d]) => box.appendChild(d));
    // 底部：章节名 · 设为背景（不显示女主名字）
    $('bvChName').textContent = CH.list[pkCh].name;
    const on = bgPick === pkCh, bb = $('bvBg');
    bb.textContent = on ? '✓ ' + t('bgUsing') : t('bgUse'); bb.classList.toggle('on', on);
    // 数字条：这一章已解锁的关
    const strip = $('pkGrid'); strip.innerHTML = '';
    let last = -1;
    for (let n = pkCh * PER; n < pkCh * PER + chapterLevels(pkCh); n++) if (unlocked(n)) last = n;
    for (let n = pkCh * PER; n <= last; n++) {
      if (!unlocked(n)) continue;
      const c = document.createElement('button');
      c.className = 'pkcell' + (cleared(n) ? ' done' : '') + (n === last ? ' latest' : '') + (CH.isHard(n) ? ' hard' : '');
      c.textContent = n + 1; if (CH.isHard(n)) c.dataset.hard = t('hard');
      c.setAttribute('aria-label', t('level') + ' ' + (n + 1));
      c.addEventListener('click', () => { SFX.ensure(); SFX.button(); HAP.fire('tap'); closePicker(); if (n !== levelIndex) loadLevel(n); });
      strip.appendChild(c);
    }
    requestAnimationFrame(() => { strip.scrollLeft = strip.scrollWidth; });
  }
  // 设为背景：存成章节号，loadLevel 里用它代替当前章节的背景
  let bgPick = (() => { try { const v = localStorage.getItem('neonheist-bgpick'); return v == null || v === '' ? null : +v; } catch (e) { return null; } })();
  btn('bvBg', () => {
    bgPick = bgPick === pkCh ? null : pkCh;
    try { if (bgPick == null) localStorage.removeItem('neonheist-bgpick'); else localStorage.setItem('neonheist-bgpick', String(bgPick)); } catch (e) { /* 隐私模式 */ }
    SFX.button(); HAP.fire('tap');
    pkToast(bgPick == null ? t('bgFollow') : t('bgAll', { c: CH.list[bgPick].name }));
    renderPicker(); applyBgPick();
  });
  function applyBgPick() {
    const chap = bgPick != null && CH.list[bgPick] ? CH.list[bgPick] : chapterOf(levelIndex);
    bgIndex = qBg != null ? +qBg - 1 : DAY ? 4 : CINE ? (chap.bg >= 5 ? chap.bg : 0) : chap.bg;
    layout();
  }
  btn('lvName', openPicker);
  btn('btnClosePicker', closePicker);
  $('picker').addEventListener('click', (e) => { if (e.target.id === 'picker') closePicker(); });

  // ---------- 剧情回放（12-02）：点右下角的陪玩角色打开 ----------
  // 每章 4 集，每集 5 关；每关一格（普通关 = 插画页，第 5 关 = 剧情视频）。
  // 「继续看」= 本章第一段解锁了还没看过的；都看过 = 最新解锁的那段；一段都没解锁 = 空状态（告诉玩家通关第几关解锁）
  const Reel = (() => {
    const box = $('reel');
    let ci = 0;
    const has = (n) => !!storyOf(n);
    const unseen = (n) => has(n) && ownUnlocked(n) && !storySeen[n]; // 订阅解锁的不算「新」，不然每关都弹手指引导
    function countNew() { let k = 0; for (let n = 0; n < LEVELS.length; n++) if (unseen(n)) k++; return k; }
    // 12-03 用户：NEW 角标不再显示，改成每关第 10 秒的手指点击引导（tapGuide）
    function badge() {
      const b = $('girlBadge');
      b.textContent = ''; b.classList.remove('on');
      if (!countNew()) $('girlTap').classList.remove('on');
    }
    function thumbOf(n) {
      const ch = chapterOf(n), th = ch.thumbs && ch.thumbs[n], st = storyOf(n);
      return th || (st ? [st.pages ? st.pages[0].img : st.poster, 38] : null);
    }
    function play(list, back) {
      if (!list.length) return;
      box.classList.remove('show');
      Story.play(list.flatMap(storyItems), () => { badge(); if (back) open(ci, true, list[list.length - 1]); });
    }
    /*
     * 12-04 用户：视频条里点开的视频（过关弹窗里看的不算），播完看右边那一段：
     * 已解锁 → 「下一集」箭头，点了接着播；没解锁 → 「请订阅或兑换」；还是占位、没做好（没有视频文件）→ 「即将更新」。右上 Skip 照旧。
     */
    let lastN = null, redeemN = null;
    function endFor(n) {
      const nx = n + SETN, st = nx < LEVELS.length ? storyOf(nx) : null;
      if (!st || st.pages || !st.video) return { kind: 'soon', text: t('storyComing') };
      const title = 'LV ' + (nx + 1) + (CH.titleOf(nx, I18N.lang) ? ' · ' + CH.titleOf(nx, I18N.lang) : '');
      if (storyUnlocked(nx)) return { kind: 'next', text: title, btn: t('storyNextEp') + ' ›', go: () => { lastN = nx; return { items: storyItems(nx), end: endFor(nx) }; } };
      return { kind: 'locked', text: t('storySubRedeem'), btn: t('storyRedeem'), go: () => { redeemN = nx; Story.finish(); } };
    }
    function playVid(n) {
      box.classList.remove('show'); lastN = n; redeemN = null;
      Story.play(storyItems(n), () => {
        badge(); open(ci, true, redeemN != null ? redeemN : lastN);
        // 12-04 用户：不做兑换码，「请订阅」直接进订阅页（关掉后回到视频条）
        if (redeemN != null) { redeemN = null; Subs.open(); }
      }, endFor(n));
    }
    let lockN = null;
    function open(c, quiet, focus) {
      if (won || document.querySelector('.overlay.show')) return;
      ci = c == null ? chapterIndex(levelIndex) : c;
      lockN = null;
      render(focus);
      box.classList.add('show');
      if (!quiet) { SFX.ensure(); if (HEIST) HA.button(); else SFX.button(); HAP.fire('tap'); Girl.poke(); }
      try { localStorage.setItem('neonheist-reel-tip', '1'); } catch (e) { /* 隐私模式 */ }
    }
    function close() { box.classList.remove('show'); lockN = null; syncLock(); lastProgress = performance.now(); badge(); }
    /*
     * 12-04 用户（效果页 tools/mockup/win-reel.html 右图）：只放剧情视频，样式和选关数字条一样左右滑。
     * 已解锁的按关卡顺序排，默认停在最新一段；最右边多放一段「下一个视频」：黑白、点了不播，
     * 提示「通关第 xx 关解锁，或花 $xx 买下」。玩法见 docs/reel-unlock.md。
     */
    const isVid = (n) => { const s = storyOf(n); return !!(s && !s.pages); };
    function render(focus) {
      const chap = CH.list[ci], g = chap.girl, art = chap.reelArt || {};
      $('rlFace').src = art.avatar || (g && (g.expr.wink || g.expr.happy || g.expr.idle)) || '';
      $('rlFace').classList.toggle('real', !!art.avatar);
      const vids = [];
      for (let n = 0; n < LEVELS.length; n++) if (isVid(n)) vids.push(n);
      const got = vids.filter(storyUnlocked), next = vids.find((n) => !storyUnlocked(n));
      const nm = g && g.name !== 'Coming soon' ? g.name.split(' ')[0] : '';
      const line = Girl.chap === chap ? Girl.line(got.length ? 'reelOpen' : chap.story ? 'reelEmpty' : 'reelSoon') : '';
      $('rlName').textContent = 'STORY REELS';
      $('rlLine').textContent = nm && line ? nm + (/^(zh|ja)$/.test(I18N.lang) ? '：' : ': ') + line : line;
      $('rlCash').textContent = money(wallet());
      $('rlCash').hidden = Store.sub.active(); // 订阅后视频全开，不再显示钱包
      const st = $('rlStrip'); st.innerHTML = '';
      const card = (n, locked) => {
        const th = thumbOf(n), fresh = !locked && !storySeen[n], c = document.createElement('button');
        c.type = 'button'; c.dataset.n = n;
        c.className = 'rlvc' + (locked ? ' locked' : '') + (fresh ? ' new' : '');
        c.innerHTML = '<span class="pv"><img src="' + th[0] + '" alt="" loading="lazy" style="object-position:50% ' + th[1] + '%">' +
          (locked ? '<i class="lk">🔒</i>' : '<i class="play"></i>') + (fresh ? '<i class="nw">NEW</i>' : '') + '</span>' +
          '<b class="lb">LV ' + (n + 1) + '</b><small class="sub">' + (CH.titleOf(n, I18N.lang) || '') + '</small>';
        c.setAttribute('aria-label', t('level') + ' ' + (n + 1));
        c.addEventListener('click', () => {
          if (locked) { center(c, true); askLock(n, c); return; } // 点任何一张都直接响应，不用先滑到中间
          SFX.button(); playVid(n);
        });
        st.appendChild(c);
        return c;
      };
      got.forEach((n) => card(n, false));
      if (next != null) card(next, true);
      $('rlFoot').textContent = vids.length ? t('reelSwipe') : t('storySoon');
      syncLock();
      // 默认停在最新一段（或刚买下的那段）；还一段都没有时停在锁着的那段
      const want = focus != null ? focus : got.length ? got[got.length - 1] : next;
      const el = st.querySelector('.rlvc[data-n="' + want + '"]');
      requestAnimationFrame(() => { if (el) center(el, false); mark(); });
    }
    function center(el, smooth) {
      const st = $('rlStrip'), x = el.offsetLeft + el.offsetWidth / 2 - st.clientWidth / 2;
      if (smooth && st.scrollTo) st.scrollTo({ left: x, behavior: 'smooth' }); else st.scrollLeft = x;
      if (!smooth) mark();
    }
    function mark() {
      const st = $('rlStrip'), mid = st.scrollLeft + st.clientWidth / 2;
      let best = null, bd = 1e9;
      st.querySelectorAll('.rlvc').forEach((b) => { const d = Math.abs(b.offsetLeft + b.offsetWidth / 2 - mid); if (d < bd) { bd = d; best = b; } });
      st.querySelectorAll('.rlvc.c').forEach((b) => { if (b !== best) b.classList.remove('c'); });
      if (best) best.classList.add('c');
    }
    $('rlStrip').addEventListener('scroll', () => requestAnimationFrame(mark), { passive: true });
    // 点锁着的那段：抖一下，下面弹出提示 + 购买键（钱不够时按键灰着，写还差多少）
    function askLock(n, c) {
      HAP.fire('blocked'); if (HEIST) HA.locked(0); else SFX.button();
      c.classList.remove('shake'); void c.offsetWidth; c.classList.add('shake');
      lockN = n; syncLock();
    }
    function syncLock() {
      const box2 = $('rlLock');
      if (lockN == null || storyUnlocked(lockN)) { lockN = null; box2.classList.remove('on'); return; }
      const price = videoPrice(lockN), have = wallet(), ok = have >= price, b = $('rlBuy');
      $('rlLockText').textContent = t('reelLock', { n: lockN + 1, m: money(price) });
      b.disabled = !ok; b.classList.toggle('no', !ok);
      b.textContent = ok ? t('reelBuy', { m: money(price) }) : t('reelNeed', { m: money(price - have) });
      $('rlSub').textContent = t('subCta') + ' ›';
      box2.classList.add('on');
    }
    btn('rlBuy', () => {
      const n = lockN;
      if (n == null || storyUnlocked(n)) return;
      const price = videoPrice(n);
      if (wallet() < price) { syncLock(); return; }
      bought[n] = price;
      try { localStorage.setItem(BOUGHT_KEY, JSON.stringify(bought)); } catch (e) { /* 隐私模式 */ }
      if (HEIST) HA.vault();
      HAP.fire('win');
      lockN = null;
      render(n);
      cacheUnlocked();
      const el = $('rlStrip').querySelector('.rlvc[data-n="' + n + '"]');
      if (el) { el.classList.add('bought'); }
      setTimeout(() => { if (box.classList.contains('show')) playVid(n); }, 700); // 买下后直接播
    });
    btn('rlSub', () => Subs.open());
    $('girlHit').addEventListener('click', () => { if (!drag) open(); });
    btn('btnCloseReel', close);
    box.addEventListener('click', (e) => { if (e.target.id === 'reel') close(); });
    // 第一次有剧情可以重看时，角色提醒一次「点我」（只提醒一次）
    function tip() {
      if (Guide.any()) return; // 新手引导期间不提醒（不记已提醒，引导结束后再说）
      try { if (localStorage.getItem('neonheist-reel-tip')) return; } catch (e) { return; }
      if (!countNew() && !Object.keys(storySeen).length) return;
      try { localStorage.setItem('neonheist-reel-tip', '1'); } catch (e) { /* 隐私模式 */ }
      setTimeout(() => { if (!won && !document.querySelector('.overlay.show')) Girl.say(Girl.line('reelTip')); }, 1600);
    }
    // 订阅状态变了：视频条还开着就按新状态重画（锁、钱包、「下一集」都跟着变）
    function refresh() { if (box.classList.contains('show')) { const c = $('rlStrip').querySelector('.rlvc.c'); render(c ? +c.dataset.n : undefined); } }
    return { open, close, badge, tip, countNew, refresh };
  })();

  /*
   * 12-04 引导道具数字（手电筒右上角）+ HEIST PASS 订阅页。规则见 docs/subscription.md：
   * 月订阅 $9.99：无限提示、解锁全部剧情视频、免广告。订阅结束后提示恢复正常次数，订阅期间赚到的道具照常累计。
   * 没接苹果内购（window.NeonIAP）时，「订阅」是测试购买，不扣钱。
   */
  const Subs = (() => {
    const box = $('sub'), cnt = $('hintCnt'), out = $('hintOut');
    let busy = false, outTimer = 0, toastTimer = 0;
    const INF = '<svg viewBox="0 0 36 18" aria-hidden="true"><use href="#i-inf"/></svg>';
    // 手电筒数字：有数字 = 剩几个；没有数字 = 用完；订阅中 = ∞
    function syncBadge(pop) {
      const inf = Store.sub.active(), n = Store.hints.left(), show = inf || n > 0;
      cnt.hidden = !show; cnt.classList.toggle('inf', inf);
      $('scoreBox').classList.toggle('subbed', inf); // 12-04 用户：订阅后不保留金币条上的「+」
      if (inf) cnt.innerHTML = INF; else cnt.textContent = String(n);
      if (pop && show) { cnt.classList.remove('pop'); void cnt.offsetWidth; cnt.classList.add('pop'); }
    }
    const fmt = (ms) => { try { return new Date(ms).toLocaleDateString(I18N.lang, { year: 'numeric', month: 'short', day: 'numeric' }); } catch (e) { return new Date(ms).toDateString(); } };
    function syncText() {
      const on = Store.sub.active(), P = Store.price();
      box.classList.toggle('paid', on);
      const set = (id, k, v) => { $(id).textContent = t(k, v); };
      set('subSub', on ? 'subSubOn' : 'subSub'); set('subNew', 'subNew'); set('subRestore', 'subRestore');
      set('subP1', 'subP1'); set('subP1s', 'subP1s'); set('subP2', 'subP2'); set('subP2s', 'subP2s'); set('subP3', 'subP3'); set('subP3s', 'subP3s');
      $('subPrice').textContent = P; set('subPer', 'subPer'); set('subFine', 'subFine', { p: P });
      if (!busy) set('subCta', 'subCta');
      $('subCta').disabled = busy;
      set('subDone', 'subActive'); $('subUntil').textContent = on ? t('subUntil', { d: fmt(Store.sub.exp()) }) : ''; set('subManage', 'subManage');
      set('subTerms', 'subTerms'); set('subPrivacy', 'subPrivacy');
      $('subTerms').href = 'terms.html?lang=' + I18N.lang; $('subPrivacy').href = 'privacy.html?lang=' + I18N.lang;
      const sd = $('subSand'); sd.textContent = Store.sandbox() ? t('subSand') : ''; sd.hidden = !Store.sandbox();
    }
    function toast(s) {
      const el = $('subToast'); el.textContent = s; el.classList.add('on');
      clearTimeout(toastTimer); toastTimer = setTimeout(() => el.classList.remove('on'), 2200);
    }
    function open() { syncText(); box.classList.add('show'); Store.sub.refresh(); }
    function close() { box.classList.remove('show'); }
    // 点用完的手电筒：弹一条「用完了」，带订阅键
    function outOfHints() {
      $('hintOutText').textContent = t('hintOut'); $('hintOutGo').textContent = t('hintOutBtn');
      out.classList.add('on'); clearTimeout(outTimer); outTimer = setTimeout(() => out.classList.remove('on'), 4200);
      HAP.fire('blocked');
    }
    btn('scoreBox', open);
    btn('hintOutGo', () => { out.classList.remove('on'); open(); });
    btn('subClose', close);
    box.addEventListener('click', (e) => { if (e.target === box) close(); });
    btn('subCta', async () => {
      if (busy) return;
      busy = true; $('subCta').textContent = t('subBusy'); $('subCta').disabled = true;
      try { await Store.sub.purchase(); toast(t('subWelcome')); HAP.fire('win'); if (HEIST) HA.vault(); }
      catch (e) { if (!/cancel/i.test(String((e && (e.message || e.code)) || e))) toast(t('subFail')); }
      busy = false; syncText();
    });
    btn('subRestore', async () => {
      if (busy) return;
      busy = true;
      try { toast(t((await Store.sub.restore()) ? 'subRestoreOk' : 'subRestoreNone')); } catch (e) { toast(t('subFail')); }
      busy = false; syncText();
    });
    btn('subManage', () => { window.open('https://apps.apple.com/account/subscriptions', '_blank', 'noopener'); });
    // 订阅状态或道具数变了：数字、订阅页、视频条一起刷新；订阅到期提醒一次
    Store.on((what) => {
      syncBadge(false); syncText(); Reel.refresh();
      if (what === 'expired') showTip(t('subEnded'), 4200, true);
    });
    return { open, close, syncBadge, outOfHints };
  })();
  Subs.syncBadge(false);

  // 主页顶部的相册条：这一章的 16 张照片 + 4 段视频，按关卡顺序；滑到最新解锁的那张，下一张模糊预览
  function renderStrip(ci) {
    const box = $('albumStrip'), chap = CH.list[ci];
    box.innerHTML = '';
    let got = 0, total = 0, last = null, teased = false;
    for (let n = ci * PER; n < (ci + 1) * PER; n++) {
      const rw = CH.rewardAt(n), st = rw.kind === 'story' ? storyOf(n) : null;
      // 有剧情的关卡奖励是剧情：缩略图用第一页插画（或视频封面），点开播剧情，不能当照片打开
      const src = st ? (st.pages ? st.pages[0].img : st.poster) : rw.kind === 'video' ? chap.videos[rw.i] : chap.photos[rw.i];
      const have = cleared(n) && src;
      const isNew = seen[keyOf(ci, rw.kind, rw.i)] === false;
      total++; if (have) got++;
      const ep = ci * (PER / SETN) + Math.floor((n % PER) / SETN) + 1;
      const label = have ? (st ? t('episodeN', { n: ep }) : rw.kind === 'video' ? t('videoN', { n: rw.i + 1 }) : t('photoN', { n: rw.i + 1 })) : src ? t('unlockAt', { n: n + 1 }) : t('comingSoon');
      const c = document.createElement('button');
      c.className = 'ph ' + rw.kind + (have ? ' got' : src ? ' tease' : ' soon') + (have && isNew ? ' new' : '');
      // 照片未解锁时放模糊预览（.tease）；剧情卡解锁后才出插画，锁着就只给一把锁 —— 剧情页不适合提前剧透
      if (src && (rw.kind === 'photo' || (st && have))) c.innerHTML = '<img src="' + src + '" alt="" loading="lazy" decoding="async">';
      c.innerHTML += (have ? (rw.kind === 'video' || st ? '<span class="mid">▶</span>' : '') : '<span class="mid">' + (src ? '🔒' : '✦') + '</span>') +
        '<span class="badge">' + label + '</span>';
      if (have) {
        if (st) c.addEventListener('click', () => { markSeen(ci, 'story', n); Story.play(storyItems(n), () => { if ($('menu').classList.contains('show')) renderStrip(homeCh); }); });
        else c.addEventListener('click', () => openViewer(rw.kind === 'video' ? 'video' : 'img', src, ci, rw.kind, rw.i));
      } else c.addEventListener('click', () => {
        // 还没解锁：滑到对应关卡
        const card = $('levels').querySelector('[data-n="' + n + '"]');
        if (card) centerCard(card, true);
      });
      box.appendChild(c);
      if (have) last = c;
      else if (src && !teased) { teased = true; if (!last) last = c; }
    }
    $('albumCount').textContent = got + '/' + total;
    // 让最新解锁的那张排在左边第二个位置：左边露出上一张，右边是模糊的下一张
    requestAnimationFrame(() => {
      if (!last) return;
      const prev = last.previousElementSibling || last;
      box.scrollLeft += prev.getBoundingClientRect().left - box.getBoundingClientRect().left - 16;
    });
  }

  // ---------- 相册 ----------
  const SEEN_KEY = 'neonloops-seen';
  let seen = {};
  try { seen = JSON.parse(localStorage.getItem(SEEN_KEY)) || {}; } catch (e) { seen = {}; }
  const keyOf = (ci, kind, k) => ci + ':' + kind + ':' + k;
  function markNew(ci, kind, k) { if (seen[keyOf(ci, kind, k)] == null) seen[keyOf(ci, kind, k)] = false; saveSeen(); }
  function markSeen(ci, kind, k) { if (ci != null) { seen[keyOf(ci, kind, k)] = true; saveSeen(); } }
  function saveSeen() { try { localStorage.setItem(SEEN_KEY, JSON.stringify(seen)); } catch (e) { /* 隐私模式 */ } }
  const hasNew = () => Object.values(seen).some((v) => v === false);

  function slot(kind, src, got, lvNo, ci, k, label) {
    const cell = document.createElement('button');
    const isNew = seen[keyOf(ci, kind, k)] === false;
    cell.className = 'aslot ' + kind + (got && src ? ' got' : '') + (isNew && got ? ' new' : '');
    if (got && src) {
      cell.innerHTML = (kind === 'photo' ? '<img src="' + src + '" alt="" loading="lazy" decoding="async">' : '<span class="lock">▶</span>') +
        '<span class="tag">' + label + '</span>';
      cell.addEventListener('click', () => openViewer(kind === 'video' ? 'video' : 'img', src, ci, kind, k));
    } else {
      const sub = got ? t('comingSoon') : t('unlockAt', { n: lvNo }) + (src ? '' : ' · ' + t('comingSoon'));
      cell.innerHTML = '<span class="lock">' + (got ? '✦' : '🔒') + '</span><span class="tag">' + label + '<small>' + sub + '</small></span>';
    }
    return cell;
  }

  function bgThumb(ci) {
    const c = document.createElement('canvas');
    RRBg.paint(c, 120, 68, 2, null, CH.list[ci].bg);
    return c.toDataURL('image/png');
  }

  function openAlbum() {
    const body = $('albumBody');
    body.innerHTML = '';
    const ss = storySection();
    if (ss) body.appendChild(ss);
    const playable = Math.ceil(LEVELS.length / PER);
    CH.list.forEach((chap, ci) => {
      const open = bgUnlocked(ci);
      const sec = document.createElement('div');
      sec.className = 'asec' + (open ? '' : ' locked');
      sec.innerHTML = '<div class="ahead"><b>' + (open ? '' : '🔒 ') + chap.name + '</b><span>' + (chap.girl ? chap.girl.name : t('comingSoon')) + '</span></div>';
      // 背景卡
      const bgc = document.createElement('button');
      bgc.className = 'abg' + (open ? ' got' : '');
      bgc.innerHTML = '<img src="' + bgThumb(ci) + '" alt=""><span class="tag"><b>' + t('background') + '</b><small>' +
        (open ? t('progressN', { a: chapterCount(ci), b: PER }) : t('bgLocked', { n: PER, c: CH.list[ci - 1].name })) + '</small></span>';
      if (open) bgc.addEventListener('click', () => openViewer('bg', chap.bg));
      sec.appendChild(bgc);
      if (ci < playable) {
        for (let set = 0; set < PER / SETN; set++) {
          if (chap.story && chap.story[ci * PER + set * SETN]) continue; // 这一集已经换成剧情，在上面的「剧情」里
          const row = document.createElement('div');
          row.className = 'arow';
          for (let j = 0; j < SETN - 1; j++) {
            const k = set * (SETN - 1) + j, lvNo = levelOfPhoto(ci, k);
            row.appendChild(slot('photo', chap.photos[k], cleared(lvNo), lvNo + 1, ci, k, t('photoN', { n: k + 1 })));
          }
          const vl = levelOfVideo(ci, set);
          row.appendChild(slot('video', chap.videos[set], cleared(vl), vl + 1, ci, set, t('videoN', { n: set + 1 })));
          sec.appendChild(row);
        }
      }
      body.appendChild(sec);
    });
    $('album').classList.add('show');
  }
  function openViewer(kind, src, ci, rkind, k) {
    const img = $('viewImg'), vid = $('viewVid');
    img.style.display = kind === 'video' ? 'none' : '';
    vid.style.display = kind === 'video' ? '' : 'none';
    if (kind === 'bg') {
      // 背景预览：按屏幕尺寸画一张大图
      const c = document.createElement('canvas');
      RRBg.paint(c, Math.round(W), Math.round(H), Math.min(2, DPR), null, src);
      img.src = c.toDataURL('image/jpeg', 0.9);
    } else if (kind === 'img') { img.src = src; markSeen(ci, rkind, k); }
    else { vid.src = src; markSeen(ci, rkind, k); vid.play().catch(() => { /* 需要用户再点一下 */ }); }
    $('viewer').classList.add('show');
    $('albumNew').classList.toggle('on', hasNew());
  }
  function closeViewer() { $('viewVid').pause(); $('viewer').classList.remove('show'); if ($('album').classList.contains('show')) openAlbum(); if ($('menu').classList.contains('show')) renderStrip(homeCh); }

  // ---------- 陪玩角色：静态立绘 + 代码微动画（呼吸、摇摆、眨眼、换表情、说话气泡） ----------
  const Girl = (() => {
    const el = $('girl'), A = $('girlA'), B = $('girlB'), BL = $('girlBlink'), bubble = $('bubble');
    let chap = null, front = A, cur = 'idle', backTimer = 0, bubbleTimer = 0, blinkTimer = 0, lastLine = {}, swapToken = 0, fadeTimer = 0;
    // 眨眼图解码好了才眨（眨眼时会把正面那张瞬间藏起来，没解码好会闪空）；lastSwap：上次换表情的时间，交叉淡入没走完不眨
    let blinkReady = false, lastSwap = 0;
    BL.addEventListener('load', () => {
      const u = BL.src;
      (BL.decode ? BL.decode() : Promise.resolve()).then(() => { if (BL.src === u) blinkReady = true; }).catch(() => {});
    });
    // 有的 iPhone 不加载 WebP（比如开了锁定模式）：只要有一张 WebP 加载失败，就整体换成同名 PNG（540 像素高）
    let noWebp = false;
    const fix = (u) => (noWebp && u ? u.replace(/\.webp$/, '.png') : u);
    // 新表情还没出图时，先用最接近的旧表情代替（smirk → wink，excited → happy）
    const EXPR_FALLBACK = { smirk: 'wink', excited: 'happy' };
    function src(expr) { const e = chap && chap.girl.expr; return fix((e && (e[expr] || e[EXPR_FALLBACK[expr]] || e.idle)) || ''); }
    [A, B, BL].forEach((img) => img.addEventListener('error', () => {
      const u = img.getAttribute('src') || '';
      if (!/\.webp$/.test(u)) return;
      noWebp = true;
      [A, B, BL].forEach((o) => { const v = o.getAttribute('src') || ''; if (/\.webp$/.test(v)) o.src = fix(v); });
    }));
    function hideNow(img) { img.style.transition = 'none'; img.classList.remove('on'); void img.offsetWidth; img.style.transition = ''; }
    function show(expr) {
      if (!chap || expr === cur) return;
      cur = expr;
      const back = front === A ? B : A, old = front, token = ++swapToken;
      // 上一次切换还没收尾时，先把要复用的那张立刻藏起来，避免它换图时闪一下
      clearTimeout(fadeTimer); hideNow(back);
      // 新表情加载好后叠在上层淡入，淡入完再撤掉旧的：身体始终不透明，不会透出背景
      // 同一次切换只执行一次（缓存命中时 complete 和 onload 可能都会触发）
      const swap = () => {
        if (token !== swapToken) return;
        back.onload = null;
        back.style.zIndex = 2; old.style.zIndex = 1;
        back.classList.add('on'); front = back; lastSwap = performance.now();
        fadeTimer = setTimeout(() => { if (token === swapToken) old.classList.remove('on'); }, 170);
      };
      back.onload = swap;
      back.src = src(expr);
      if (back.complete && back.naturalWidth) swap();
    }
    function say(text, ms) {
      bubble.textContent = text;
      bubble.classList.remove('show'); void bubble.offsetWidth; bubble.classList.add('show');
      clearTimeout(bubbleTimer);
      bubbleTimer = setTimeout(() => bubble.classList.remove('show'), ms || 2800);
    }
    // 新的台词分组没写时，借用相近的分组
    const LINE_FALLBACK = { combo2: 'combo', comboBig: 'combo', clean: 'clear', story: 'clear', photo: 'story' }; // 12-01 照片台词已删，照片奖励借剧情台词
    function pick(group) {
      const L = chap.girl.lines[group] || chap.girl.lines[LINE_FALLBACK[group]];
      const arr = (L && (L[I18N.lang] || L.en)) || [];
      if (!arr.length) return '';
      let k = Math.floor(Math.random() * arr.length);
      if (arr.length > 1 && k === lastLine[group]) k = (k + 1) % arr.length;
      lastLine[group] = k;
      return arr[k];
    }
    /*
     * 反应规则（完整列表见 docs/girl-reactions.md）。
     * 过关一律用同一个表情（wink）；消除零件按连击分三档：2 连 smirk、3 连 surprised、4 连以上或一次飞走 2 个 excited。
     */
    const EXPR = { greet: 'happy', stuck: 'pout', combo2: 'smirk', combo: 'surprised', comboBig: 'excited',
      clear: 'wink', clean: 'wink', photo: 'wink', video: 'wink', story: 'wink', hint: 'thinking' };
    // 自发的反应（连击、卡关）有冷却：两次气泡至少隔 4 秒，同一组至少隔 10 秒；但连击升档时可以立刻打断
    const SPONT = { combo2: 1, combo: 2, comboBig: 3, stuck: 0 };
    let lastSay = 0, lastTier = -1, lastGroupAt = {};
    function react(group) {
      if (!chap || Guide.quiet()) return; // 新手引导期间，陪玩只说引导台词
      const now = performance.now();
      if (group in SPONT) {
        const tier = SPONT[group], cooling = now - lastSay < 4000;
        if (cooling && !(tier > 0 && tier > lastTier)) return;
        if (now - (lastGroupAt[group] || -1e9) < 10000 && !(tier > lastTier && cooling)) return;
        lastTier = tier;
      } else lastTier = -1;
      lastSay = now; lastGroupAt[group] = now;
      show(EXPR[group] || 'idle');
      const line = pick(group);
      if (line) say(line);
      el.classList.remove('pop'); void el.offsetWidth; el.classList.add('pop');
      clearTimeout(backTimer);
      backTimer = setTimeout(() => show('idle'), 2800);
    }
    // 只换表情、不说话（例如这一关第一次消除零件时轻轻笑一下）
    function glance(expr, ms) {
      if (!chap || Guide.quiet() || performance.now() - lastSay < 2800) return;
      show(expr);
      clearTimeout(backTimer);
      backTimer = setTimeout(() => show('idle'), ms || 1200);
    }
    function blinkLoop() {
      clearTimeout(blinkTimer);
      blinkTimer = setTimeout(() => {
        if (chap && chap.girl.expr.blink && cur === 'idle' && blinkReady && performance.now() - lastSwap > 400) {
          // 12-03：原来眨眼图直接叠在 idle 上面。发丝边缘那圈半透明像素叠成两层，变实了，
          // 外层投影也跟着变深，身后的光就跳一下（用户：「背景光还是跳了一下」）。
          // 现在眨眼的 130ms 里把正面那张瞬间藏起来，屏幕上始终只有一张立绘。
          const f = front;
          f.style.transition = 'none'; f.style.opacity = '0'; BL.classList.add('on');
          setTimeout(() => { BL.classList.remove('on'); f.style.opacity = ''; void f.offsetWidth; f.style.transition = ''; }, 130);
        }
        blinkLoop();
      }, 3000 + Math.random() * 3000);
    }
    function setChapter(c) {
      if (chap === c || !c.girl) return;
      chap = c;
      el.classList.toggle('left', c.girl.side === 'left');
      // 先把这一章的表情图都预加载，换表情时不闪
      Object.values(c.girl.expr).forEach((u) => { const im = new Image(); im.decoding = 'async'; im.src = fix(u); });
      swapToken++; clearTimeout(fadeTimer); cur = 'idle'; A.onload = B.onload = null;
      A.src = src('idle'); A.style.zIndex = 2; B.style.zIndex = 1; A.classList.add('on'); hideNow(B); front = A;
      const nb = fix(c.girl.expr.blink || '');
      if (BL.getAttribute('src') !== nb) { blinkReady = false; BL.src = nb; } // 同一张图再设一次不会再触发 load
      blinkLoop();
    }
    // 立绘在屏幕上的实际轮廓（没有角色或被隐藏时为空）
    function rects() {
      if (!chap || !chap.girl || !chap.girl.mask) return [];
      const r = el.getBoundingClientRect();
      if (!r.width || getComputedStyle(el).display === 'none') return [];
      return RRLayout.girlRects({ left: r.left, top: r.top, width: r.width, height: r.height }, chap.girl.mask);
    }
    // 点角色的热区：每条横带一个透明块，和 rects() 一样大（不加避让留白），所以不会挡到棋盘
    function syncHit() {
      const box = $('girlHit'); box.innerHTML = '';
      if (!chap || !chap.girl || !chap.girl.mask) return;
      const r = el.getBoundingClientRect();
      if (!r.width) return;
      RRLayout.girlRects({ left: r.left, top: r.top, width: r.width, height: r.height }, chap.girl.mask, 0).forEach((q) => {
        const d = document.createElement('i');
        d.style.cssText = 'left:' + q.x0 + 'px;top:' + q.y0 + 'px;width:' + (q.x1 - q.x0) + 'px;height:' + (q.y1 - q.y0) + 'px';
        box.appendChild(d);
      });
    }
    function line(group) { return chap ? pick(group) : ''; }
    // 新手引导用：指定表情和台词，气泡停留 ms 毫秒（不受冷却限制）
    function talk(text, expr, ms) {
      if (!chap) return;
      lastSay = performance.now();
      show(expr || 'idle'); say(text, ms);
      el.classList.remove('pop'); void el.offsetWidth; el.classList.add('pop');
      clearTimeout(backTimer); backTimer = setTimeout(() => show('idle'), (ms || 2800) + 200);
    }
    function poke() { show('wink'); el.classList.remove('pop'); void el.offsetWidth; el.classList.add('pop'); clearTimeout(backTimer); backTimer = setTimeout(() => show('idle'), 1600); }
    return { setChapter, react, glance, rects, syncHit, line, poke, talk, say: (txt) => { show('wink'); say(txt); clearTimeout(backTimer); backTimer = setTimeout(() => show('idle'), 2800); }, get chap() { return chap; }, get expr() { return cur; } };
  })();

  // ---------- 新手引导（第 1-3 关，每个玩家只做一次，不能取消）----------
  // 12-04 用户定稿：第 1 关 Kira 自我介绍 → 示范解环 → 恢复 → 玩家自己解；第 2 关示范点不动（夹套闪）→ 恢复 → 玩家自己解，
  // 5 秒没操作就出提示手；第 3 关不示范，成功后两句话带进第 4 关。存档键 neonheist-guide：'L0'-'L2' 进行中，'done' 做完。
  // 已有存档的老玩家直接 done；?level= / ?test= / ?noguide、以及嵌在 iframe 里的测试页（除非 ?guide=1）都不触发。
  const Guide = (() => {
    const KEY = 'neonheist-guide';
    const TX = {
      l1a: { en: 'Hey, rookie. Our boss is the best at picking locks. Opening this ring is just as easy.', ja: 'やあ、新人。うちのボスは鍵開けの達人。この輪を外すくらい簡単よ。', ko: '안녕, 신입. 우리 보스는 자물쇠 따기의 달인이야. 이 링을 푸는 것만큼 쉽지.', pt: 'Oi, novato. Nosso chefe é craque em abrir fechaduras. É tão fácil quanto soltar este anel.', zh: '你好新手，我们的老板最擅长的就是开锁，就像解开这个圆环一样简单。', ru: 'Привет, новичок. Наш босс лучше всех вскрывает замки. Снять это кольцо так же просто.' },
      l1w: { en: 'Awesome! Welcome to our crime syndicate!', ja: '最高！ 私たちの犯罪組織へようこそ！', ko: '대단해! 우리 범죄 조직에 온 걸 환영해!', pt: 'Demais! Bem-vindo ao nosso sindicato do crime!', zh: '太棒了，欢迎加入我们的犯罪集团！', ru: 'Отлично! Добро пожаловать в нашу преступную банду!' },
      l2a: { en: 'Something holds it. Look at the clamp.', ja: '何かが押さえてる。クランプを見て。', ko: '뭔가가 붙잡고 있어. 클램프를 봐.', pt: 'Algo está segurando. Olha a presilha.', zh: '有东西扣着它，看看那个夹套。', ru: 'Что-то держит его. Смотри на зажим.' },
      l2b: { en: 'Your turn. Give it a try.', ja: 'さあ、あなたの番よ。', ko: '자, 이번엔 네 차례야.', pt: 'Agora é a sua vez.', zh: '来，你做一次。', ru: 'Теперь ты.' },
      l2w: { en: "You're going to make the boss a lot of money!", ja: 'ボスをたっぷり儲けさせてくれそうね！', ko: '너라면 보스한테 돈을 아주 많이 벌어 줄 거야!', pt: 'Você vai render muito dinheiro pro chefe!', zh: '你一定能给老板赚很多钱！', ru: 'Ты принесёшь боссу кучу денег!' },
      l3a: { en: 'No demo this time. Find the ring that is free.', ja: '今回はお手本なし。自由な輪はどれか探して。', ko: '이번엔 시범 없어. 자유로운 링이 어느 건지 찾아봐.', pt: 'Sem demonstração desta vez. Ache o anel que está livre.', zh: '这次我不示范了。找找哪个环是自由的。', ru: 'В этот раз без показа. Найди свободное кольцо.' },
      l3w1: { en: "Nice. Warm-up's over.", ja: 'いいわね。ウォームアップ終了。', ko: '좋아. 워밍업은 끝났어.', pt: 'Boa. O aquecimento acabou.', zh: '不错，热身结束了。', ru: 'Неплохо. Разминка окончена.' },
      l3w2: { en: "The next one's the real job. Stay close, rookie.", ja: '次は本番よ。ついてきて、新人。', ko: '다음은 진짜 작업이야. 바짝 따라와, 신입.', pt: 'A próxima é o trabalho de verdade. Fica perto, novato.', zh: '下一关是真家伙，跟紧我，新手。', ru: 'Дальше настоящее дело. Держись рядом, новичок.' },
    };
    const tx = (k) => TX[k][I18N.lang] || TX[k].en;
    let state = 'done', persist = false, token = 0, locked = false, practice = null, restoring = false;
    const save = () => { if (persist) { try { localStorage.setItem(KEY, state); } catch (e) { /* 隐私模式 */ } } };
    const on = (n) => state === 'L' + n;
    const any = () => state !== 'done';
    function syncUI() {
      const h = document.documentElement.classList;
      h.toggle('guiding', any()); h.toggle('guide-nohint', state === 'L0');
    }
    function init() {
      const q = location.search;
      const off = !!TEST_LEVEL || /[?&](level|noguide)\b/.test(q) || (window.top !== window && !/[?&]guide=1/.test(q));
      if (off) { state = 'done'; syncUI(); return; }
      let s = null; try { s = localStorage.getItem(KEY); } catch (e) { /* 隐私模式：当作没做过 */ }
      const n = Object.keys(progress).length;
      state = s === 'done' || (s == null && n > 0) || n >= 3 ? 'done' : 'L' + n;
      persist = true; save(); syncUI();
    }
    // 示范手指放在离其他环最远的一侧
    function awayAngle(i) {
      const R = G.rings[i]; let sx = 0, sy = 0;
      G.rings.forEach((o, j) => {
        if (j === i || !S.ring[j] || o.kind === 'bar') return;
        const dx = o.x - R.x, dy = o.y - R.y, d = Math.hypot(dx, dy) || 1; sx += dx / d; sy += dy / d;
      });
      return Math.hypot(sx, sy) > 0.35 ? Math.atan2(-sy, -sx) : -Math.PI / 2;
    }
    const alive = (tk, n) => tk === token && levelIndex === n && !won;
    function demoEvents(events) {
      const ft = fxTime(); let flew = 0;
      for (const e of events) {
        if (e.type === 'open') { const L = G.links[e.k]; if (HEIST) HA.gate(G.rings[L.held] ? G.rings[L.held].r : 36, panOf(L.cx)); else SFX.slip(); }
        else if (e.type === 'fly') { flyAway(e.i, ft + flew * 70, flew + 1); flew++; }
      }
    }
    // 示范：手指按住环，真的转动它（和玩家的操作走同一套 C.sweep），不计分、不触发过关
    function demoDrag(m, ms, tk, n) {
      return new Promise((res) => {
        const i = m.ring, R = G.rings[i];
        if (R.kind === 'bar') { res(); return; }
        const base = awayAngle(i), t0 = performance.now(); let done = 0;
        lift[i] = { t0, on: true };
        if (HEIST) HA.touch(panOf(R.x)); else SFX.grab();
        (function step() {
          if (!alive(tk, n)) { demo = null; res(); return; }
          const k = Math.min(1, (performance.now() - t0) / ms);
          const e = k < 0.18 ? 0 : k > 0.86 ? 1 : (k - 0.18) / 0.68, p = e * e * (3 - 2 * e);
          const d = m.delta * p - done;
          if (S.ring[i] && Math.abs(d) > 1e-6) { const ev = []; done += C.sweep(G, S, i, d, ev); demoEvents(ev); }
          const a = base + done;
          demo = { x: R.x + Math.cos(a) * R.r, y: R.y + Math.sin(a) * R.r, press: Math.min(1, k / 0.18), alpha: Math.min(1, k / 0.18) * (k > 0.9 ? 1 - (k - 0.9) / 0.1 : 1) };
          if (k >= 1) { lift[i] = { t0: performance.now(), on: false }; demo = null; res(); return; }
          requestAnimationFrame(step);
        })();
      });
    }
    // 示范：手指想转一个被扣住的环，转不动（环抖一下、扣着它的夹套闪）
    function demoTry(i, tk, n) {
      return new Promise((res) => {
        const R = G.rings[i], base = awayAngle(i), t0 = performance.now(); let fired = false;
        lift[i] = { t0, on: true };
        (function step() {
          if (!alive(tk, n)) { demo = null; res(); return; }
          const k = Math.min(1, (performance.now() - t0) / 1500);
          if (!fired && k > 0.3) {
            fired = true; shakes[i] = performance.now();
            if (HEIST) HA.locked(panOf(R.x)); else SFX.locked();
            HAP.fire('blocked');
            G.links.forEach((L) => { if (S.link[L.k] && L.owner === i) flashLinks[L.k] = performance.now(); });
          }
          const a = base + (k > 0.25 && k < 0.8 ? Math.sin((k - 0.25) * Math.PI * 6) * 0.1 : 0);
          const fade = Math.min(1, k / 0.2) * (k > 0.88 ? 1 - (k - 0.88) / 0.12 : 1);
          demo = { x: R.x + Math.cos(a) * R.r, y: R.y + Math.sin(a) * R.r, press: fade, alpha: fade };
          if (k >= 1) { lift[i] = { t0: performance.now(), on: false }; demo = null; res(); return; }
          requestAnimationFrame(step);
        })();
      });
    }
    // 谁扣着环 ring？（扣着它的那只环转不动）
    function blockerOf(ring) {
      for (let i = 0; i < G.rings.length; i++) {
        if (S.ring[i] && C.blockReason(G, S, i) === 'owner' && G.links.some((L) => L.owner === i && S.link[L.k] && L.held === ring)) return i;
      }
      return -1;
    }
    function restore() { restoring = true; loadLevel(levelIndex); }
    async function script(n, tk) {
      const wait = (ms) => new Promise((r) => setTimeout(() => r(alive(tk, n)), ms));
      const nextMove = () => C.hintMove(G, S, C.hintBudget(G));
      if (n === 0) {
        if (!await wait(700)) return;
        Girl.talk(tx('l1a'), 'happy', 4600);
        if (!await wait(4900)) return;
        const m = nextMove(); if (m) await demoDrag(m, 1500, tk, n);
        if (!await wait(1700)) return;
        restore();
        locked = false; showTip(t('tipHint'), 6000); showHint(true);
        practice = { idle: 5000, last: performance.now() };
      } else if (n === 1) {
        if (!await wait(900)) return;
        const m = nextMove(), bi = m ? blockerOf(m.ring) : -1;
        if (bi >= 0) { await demoTry(bi, tk, n); if (!alive(tk, n)) return; Girl.talk(tx('l2a'), 'thinking', 3800); if (!await wait(4000)) return; }
        if (m) await demoDrag(m, 1500, tk, n);
        if (!await wait(1700)) return;
        restore();
        Girl.talk(tx('l2b'), 'smirk', 3000);
        locked = false; practice = { idle: 5000, last: performance.now() };
      } else if (n === 2) {
        if (!await wait(800)) return;
        Girl.talk(tx('l3a'), 'smirk', 4000);
        locked = false; practice = { idle: 10000, last: performance.now() };
      }
    }
    // loadLevel 末尾调用
    function enter(n) {
      syncUI();
      if (!on(n)) { locked = false; practice = null; return; }
      if (restoring) { restoring = false; return; } // 示范后的“恢复”，不重新开始
      const tk = ++token; locked = true; practice = null;
      script(n, tk);
    }
    // win() 里调用：返回结算弹窗要往后推的毫秒数（0 = 这关不是引导关）
    function onWin(n) {
      if (!on(n)) return 0;
      token++; practice = null; locked = false; $('btnHint').classList.remove('glow');
      if (n === 0) { state = 'L1'; save(); syncUI(); setTimeout(() => Girl.talk(tx('l1w'), 'excited', 3600), 350); return 1400; }
      if (n === 1) { state = 'L2'; save(); syncUI(); setTimeout(() => Girl.talk(tx('l2w'), 'wink', 3600), 350); return 1400; }
      state = 'done'; save(); syncUI();
      setTimeout(() => Girl.talk(tx('l3w1'), 'excited', 2400), 350);
      setTimeout(() => Girl.talk(tx('l3w2'), 'wink', 3400), 3000);
      return 4400;
    }
    // 玩家 5 秒（第 3 关 10 秒）没操作：出提示手；第 2、3 关同时让提示键发光
    setInterval(() => {
      if (!practice || locked || won || !G || drag || hint || document.querySelector('.overlay.show')) return;
      if (performance.now() - practice.last < practice.idle) return;
      showHint(true);
      if (levelIndex > 0) $('btnHint').classList.add('glow');
    }, 400);
    document.addEventListener('pointerdown', () => { if (practice) practice.last = performance.now(); $('btnHint').classList.remove('glow'); }, true);
    return { init, enter, on, any, quiet: any, locked: () => locked, onWin };
  })();

  function stuckReact() {
    const now = performance.now();
    if (now - lastStuck < 15000 || won) return;
    lastStuck = now; lastProgress = now;
    Girl.react('stuck');
  }

  // ---------- 绘制 ----------
  function lighten(hex, t) {
    const n = parseInt(hex.slice(1), 16);
    const f = (c) => Math.round(c + (255 - c) * t);
    return 'rgb(' + f(n >> 16) + ',' + f((n >> 8) & 255) + ',' + f(n & 255) + ')';
  }
  function rgba(hex, a) {
    const n = parseInt(hex.slice(1), 16);
    return 'rgba(' + (n >> 16) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + a + ')';
  }

  // 霓虹管：外层辉光用加宽的半透明描边叠加（比 shadowBlur 快很多，iPhone 上也流畅）
  function neonPath(path, color, width, glow) {
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.globalCompositeOperation = 'lighter';
    ctx.strokeStyle = rgba(color, 0.05 * glow); ctx.lineWidth = width + 18; path(); ctx.stroke();
    ctx.strokeStyle = rgba(color, 0.11 * glow); ctx.lineWidth = width + 8; path(); ctx.stroke();
    ctx.globalCompositeOperation = 'source-over';
    ctx.strokeStyle = 'rgba(12,2,30,0.85)'; ctx.lineWidth = width + 3; path(); ctx.stroke();
    ctx.strokeStyle = color; ctx.lineWidth = width; path(); ctx.stroke();
    ctx.strokeStyle = rgba('#ffffff', 0.55); ctx.lineWidth = width * 0.3; path(); ctx.stroke();
  }


  // 实体光泽管：先画投影，再在管子轮廓内按“光从左上方来”叠出暗面、本色、高光、镜面反光
  function darken(hex, t) {
    const n = parseInt(hex.slice(1), 16);
    const f = (c) => Math.round(c * (1 - t));
    return 'rgb(' + f(n >> 16) + ',' + f((n >> 8) & 255) + ',' + f(n & 255) + ')';
  }
  const LX = -0.55, LY = -0.83; // 主光方向（左上）
  const LANG = Math.atan2(LY, LX);
  // 金属漆里的细小闪粉：一张噪点贴图，随环一起转
  const flake = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 96;
    const x = c.getContext('2d');
    for (let i = 0; i < 260; i++) {
      x.fillStyle = 'rgba(255,255,255,' + (0.25 + Math.random() * 0.75) + ')';
      x.fillRect(Math.random() * 96, Math.random() * 96, Math.random() < 0.8 ? 0.7 : 1.3, Math.random() < 0.8 ? 0.7 : 1.3);
    }
    return c;
  })();
  let flakePattern = null;

  /*
   * 汽车烤漆质感的管子（光从左上来，上方是亮的天空、下方是暗的地面）：
   * 投影 → 暗面 → 本色 → 清漆层里反射的天空（边缘清晰）→ 锐利的镜面高光 → 背光侧的环境反光 → 闪粉
   * center(dx, dy) 画中心线；outline() 画管子轮廓，用来裁剪；glints() 画固定在世界坐标里的高光点
   */
  function paintTube(center, outline, color, w, glow, glints, spin) {
    if (GLOOK) { comicTube(center, outline, color, w, glow); return; }
    if (FLOOK && color !== GOLD) { neonGlass(center, outline, color, w, glow); return; }
    if (CINE) { cineTube(center, outline, color, w, glow, glints, spin); return; }
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    if (glow > 1.01) {
      ctx.globalCompositeOperation = 'lighter';
      ctx.strokeStyle = rgba(color, 0.12 * (glow - 1)); ctx.lineWidth = w + 14; center(0, 0); ctx.stroke();
      ctx.globalCompositeOperation = 'source-over';
    }
    // 软投影：两层
    ctx.strokeStyle = 'rgba(5,0,15,0.18)'; ctx.lineWidth = w + 7; center(3, 7); ctx.stroke();
    ctx.strokeStyle = 'rgba(5,0,15,0.35)'; ctx.lineWidth = w + 1; center(1.8, 4); ctx.stroke();
    ctx.strokeStyle = 'rgba(8,2,20,0.95)'; ctx.lineWidth = w + 2; center(0, 0); ctx.stroke();
    ctx.save();
    outline(); ctx.clip('evenodd');
    const o = (k) => [LX * w * k, LY * w * k];
    ctx.strokeStyle = darken(color, 0.62); ctx.lineWidth = w + 2; center(0, 0); ctx.stroke();
    ctx.strokeStyle = darken(color, 0.25); ctx.lineWidth = w * 0.86; center(...o(0.1)); ctx.stroke();
    ctx.strokeStyle = color; ctx.lineWidth = w * 0.62; center(...o(0.2)); ctx.stroke();
    // 清漆里反射的天空：亮、偏暖，边缘清楚
    ctx.strokeStyle = lighten(color, 0.55); ctx.lineWidth = w * 0.3; center(...o(0.3)); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,250,240,0.95)'; ctx.lineWidth = Math.max(1, w * 0.09); center(...o(0.34)); ctx.stroke();
    // 背光侧的环境反光（地面霓虹的反射）
    ctx.strokeStyle = 'rgba(120,220,255,0.55)'; ctx.lineWidth = Math.max(0.8, w * 0.07); center(...o(-0.42)); ctx.stroke();
    ctx.strokeStyle = rgba(color, 0.5); ctx.lineWidth = w * 0.14; center(...o(-0.3)); ctx.stroke();
    // 闪粉（随环转动）
    if (!flakePattern) flakePattern = ctx.createPattern(flake, 'repeat');
    if (spin) {
      ctx.save();
      ctx.translate(spin.x, spin.y); ctx.rotate(spin.a);
      ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.16;
      ctx.fillStyle = flakePattern; ctx.fillRect(-spin.r - w, -spin.r - w, (spin.r + w) * 2, (spin.r + w) * 2);
      ctx.restore();
    }
    if (glints) glints();
    ctx.restore();
  }

  /*
   * B 电影感：阳极氧化铝 + 镜面高光。对比更强、暗部更深；上半反射天空（冷青），下半反射夕阳（暖橙），
   * 和整体的青橙调色一致；环上再叠一层围着圆心的放射状拉丝反光（机加工转盘的质感），高光固定在光源方向。
   */
  function cineTube(center, outline, color, w, glow, glints, spin) {
    if (REAL) { realTube(center, outline, color, w, glow, glints, spin); return; }
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    if (glow > 1.01) {
      ctx.globalCompositeOperation = 'lighter';
      ctx.strokeStyle = rgba(color, 0.14 * (glow - 1)); ctx.lineWidth = w + 16; center(0, 0); ctx.stroke();
      ctx.globalCompositeOperation = 'source-over';
    }
    ctx.strokeStyle = 'rgba(0,0,0,0.16)'; ctx.lineWidth = w + 10; center(4, 10); ctx.stroke();
    ctx.strokeStyle = 'rgba(0,0,0,0.4)'; ctx.lineWidth = w + 2; center(2, 5); ctx.stroke();
    ctx.strokeStyle = 'rgba(4,2,8,0.98)'; ctx.lineWidth = w + 1.6; center(0, 0); ctx.stroke();
    ctx.save();
    outline(); ctx.clip('evenodd');
    const o = (k) => [LX * w * k, LY * w * k];
    ctx.strokeStyle = darken(color, 0.7); ctx.lineWidth = w + 2; center(0, 0); ctx.stroke();
    ctx.strokeStyle = darken(color, 0.3); ctx.lineWidth = w * 0.9; center(...o(0.06)); ctx.stroke();
    ctx.strokeStyle = color; ctx.lineWidth = w * 0.64; center(...o(0.14)); ctx.stroke();
    ctx.strokeStyle = lighten(color, 0.25); ctx.lineWidth = w * 0.34; center(...o(0.2)); ctx.stroke();
    // 下半：夕阳的暖色反光
    ctx.strokeStyle = 'rgba(255,150,70,0.6)'; ctx.lineWidth = w * 0.16; center(...o(-0.33)); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,220,170,0.7)'; ctx.lineWidth = Math.max(0.6, w * 0.05); center(...o(-0.4)); ctx.stroke();
    // 上半：天空的冷色反光 + 锐利的镜面高光
    ctx.strokeStyle = 'rgba(190,240,255,0.55)'; ctx.lineWidth = w * 0.24; center(...o(0.3)); ctx.stroke();
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = Math.max(1, w * 0.07); center(...o(0.35)); ctx.stroke();
    // 放射状拉丝反光（只有环有圆心）
    if (spin && ctx.createConicGradient) {
      const cg = ctx.createConicGradient(LANG - 0.5, spin.x, spin.y);
      cg.addColorStop(0, 'rgba(255,255,255,0)'); cg.addColorStop(0.07, 'rgba(255,255,255,0.5)'); cg.addColorStop(0.14, 'rgba(255,255,255,0)');
      cg.addColorStop(0.5, 'rgba(255,255,255,0)'); cg.addColorStop(0.57, 'rgba(255,200,150,0.35)'); cg.addColorStop(0.64, 'rgba(255,255,255,0)'); cg.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.globalCompositeOperation = 'lighter';
      ctx.strokeStyle = cg; ctx.lineWidth = w; center(0, 0); ctx.stroke();
      ctx.globalCompositeOperation = 'source-over';
    }
    if (glints) glints();
    ctx.restore();
  }

  /*
   * D 写实：去掉卡通黑描边，边缘只用本色的暗部；接触阴影柔和；车漆清漆层的天空反光边缘锐利；
   * 背光一侧有一道夕阳的橙色轮廓光。所有层都画在调色之上，不再被颗粒和整屏调色糊掉。
   */
  function realTube(center, outline, color, w, glow, glints, spin) {
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    if (glow > 1.01) {
      ctx.globalCompositeOperation = 'lighter';
      ctx.strokeStyle = rgba(color, 0.12 * (glow - 1)); ctx.lineWidth = w + 12; center(0, 0); ctx.stroke();
      ctx.globalCompositeOperation = 'source-over';
    }
    // 接触阴影：三层由宽到窄、由淡到深
    ctx.strokeStyle = 'rgba(10,2,10,0.10)'; ctx.lineWidth = w + 12; center(4, 11); ctx.stroke();
    ctx.strokeStyle = 'rgba(10,2,10,0.18)'; ctx.lineWidth = w + 5; center(3, 7); ctx.stroke();
    ctx.strokeStyle = 'rgba(10,2,10,0.32)'; ctx.lineWidth = w + 1; center(1.5, 3.5); ctx.stroke();
    ctx.strokeStyle = darken(color, 0.72); ctx.lineWidth = w + 1; center(0, 0); ctx.stroke();
    ctx.save();
    outline(); ctx.clip('evenodd');
    const o = (k) => [LX * w * k, LY * w * k];
    ctx.strokeStyle = darken(color, 0.58); ctx.lineWidth = w + 2; center(0, 0); ctx.stroke();
    ctx.strokeStyle = darken(color, 0.22); ctx.lineWidth = w * 0.86; center(...o(0.05)); ctx.stroke();
    ctx.strokeStyle = color; ctx.lineWidth = w * 0.6; center(...o(0.12)); ctx.stroke();
    ctx.strokeStyle = lighten(color, 0.3); ctx.lineWidth = w * 0.3; center(...o(0.2)); ctx.stroke();
    // 清漆层的天空反光：一宽一窄，边缘锐利
    ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = w * 0.22; center(...o(0.3)); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.96)'; ctx.lineWidth = Math.max(1, w * 0.085); center(...o(0.34)); ctx.stroke();
    // 背光侧：夕阳的橙色轮廓光 + 地面反射
    ctx.strokeStyle = 'rgba(255,120,50,0.45)'; ctx.lineWidth = w * 0.2; center(...o(-0.3)); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,196,120,0.95)'; ctx.lineWidth = Math.max(0.8, w * 0.06); center(...o(-0.43)); ctx.stroke();
    if (spin && ctx.createConicGradient) {
      const cg = ctx.createConicGradient(LANG - 0.45, spin.x, spin.y);
      cg.addColorStop(0, 'rgba(255,255,255,0)'); cg.addColorStop(0.06, 'rgba(255,255,255,0.3)'); cg.addColorStop(0.12, 'rgba(255,255,255,0)'); cg.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = cg; ctx.lineWidth = w; center(0, 0); ctx.stroke();
      ctx.globalCompositeOperation = 'source-over';
    }
    if (glints) glints();
    ctx.restore();
  }

  /*
   * F：真实的霓虹玻璃管（docs/art-bible.md 第 6 节 F 版）。第一版“发虚”是因为整根管子都套着 shadowBlur，边缘被糊掉；
   * 这里把“光”和“管”分开：光晕画在管子外面、往外渐弱；管子本身边缘锐利：玻璃壁（本色加深一点）→ 发光的气体（本色）→
   * 白热的芯 → 玻璃表面左上方一道很细的镜面反光、右下方一道更淡的反光。
   * 黄昏：光晕强，往背景上投一层本色的光。白天：霓虹在阳光下光晕弱，改成彩色玻璃的质感，地上有一道彩色的透光阴影。
   */
  /*
   * G：海报漫画风的管子。全是硬边：往右下的硬投影 → 3 像素墨线 → 暗面（偏紫）→ 本色（往光源方向偏）→ 亮面（偏奶白）→
   * 一道断续的奶白高光（跟着环转）→ 暗面上一层网点（印刷感）。不画光晕、不用渐变。
   */
  let dotPat = null;
  function comicTube(center, outline, color, w, glow) {
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    const o = (k) => [LX * w * k, LY * w * k];
    ctx.strokeStyle = DAY ? 'rgba(26,11,46,0.28)' : 'rgba(26,11,46,0.5)'; ctx.lineWidth = w + 3; center(3, 6); ctx.stroke();
    ctx.strokeStyle = INK; ctx.lineWidth = w + 3.2; center(0, 0); ctx.stroke();
    ctx.save();
    outline(); ctx.clip('evenodd');
    ctx.strokeStyle = celDark(color); ctx.lineWidth = w + 2; center(0, 0); ctx.stroke();
    if (!dotPat) {
      // 网点：3 像素一格的错位点阵，在暗面上铺满几排
      const d = document.createElement('canvas'); d.width = d.height = 6; const x = d.getContext('2d');
      x.fillStyle = 'rgba(26,11,46,0.4)'; for (const [px, py] of [[1.5, 1.5], [4.5, 4.5]]) { x.beginPath(); x.arc(px, py, 0.75, 0, TAU); x.fill(); }
      dotPat = ctx.createPattern(d, 'repeat');
    }
    ctx.strokeStyle = dotPat; ctx.lineWidth = w * 0.42; center(...o(-0.34)); ctx.stroke();
    ctx.strokeStyle = color; ctx.lineWidth = w * 0.7; center(...o(0.16)); ctx.stroke();
    ctx.strokeStyle = celLight(color); ctx.lineWidth = w * 0.26; center(...o(0.31)); ctx.stroke();
    ctx.setLineDash([w * 2.2, w * 1.1, w * 0.5, w * 4]);
    ctx.strokeStyle = CREAM; ctx.lineWidth = Math.max(1, w * 0.11); center(...o(0.34)); ctx.stroke();
    ctx.setLineDash([]);
    if (glow > 1.3) { ctx.strokeStyle = 'rgba(255,244,224,0.25)'; ctx.lineWidth = w + 2; center(0, 0); ctx.stroke(); } // 拿起时整根提亮一点（不是光晕）
    ctx.restore();
  }

  function neonGlass(center, outline, color, w, glow) {
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    const o = (k) => [LX * w * k, LY * w * k];
    // 不画光晕（用户 11-28：光晕像老花眼，否定）。只有往右下的投影：白天是本色的透光阴影，黄昏是柔和的暗影
    if (DAY) {
      ctx.strokeStyle = 'rgba(20,30,40,0.14)'; ctx.lineWidth = w + 5; center(4, 9); ctx.stroke();
      ctx.strokeStyle = rgba(color, 0.32); ctx.lineWidth = w + 1; center(5, 10); ctx.stroke();
    } else {
      ctx.strokeStyle = 'rgba(5,0,12,0.22)'; ctx.lineWidth = w + 6; center(3, 8); ctx.stroke();
      ctx.strokeStyle = 'rgba(5,0,12,0.35)'; ctx.lineWidth = w + 1; center(1.5, 4); ctx.stroke();
    }
    // 玻璃壁：比本色深一点，给管子一条清楚的边
    ctx.strokeStyle = darken(color, DAY ? 0.35 : 0.2); ctx.lineWidth = w + 1.4; center(0, 0); ctx.stroke();
    ctx.save();
    outline(); ctx.clip('evenodd');
    ctx.strokeStyle = color; ctx.lineWidth = w * 0.9; center(0, 0); ctx.stroke();
    ctx.strokeStyle = lighten(color, DAY ? 0.25 : 0.4); ctx.lineWidth = w * 0.56; center(0, 0); ctx.stroke();
    ctx.strokeStyle = lighten(color, DAY ? 0.55 : 0.82); ctx.lineWidth = w * (DAY ? 0.2 : 0.26); center(0, 0); ctx.stroke();
    // 玻璃表面的反光：左上一道细而亮，右下一道更淡
    ctx.strokeStyle = 'rgba(255,255,255,' + (DAY ? 0.95 : 0.8) + ')'; ctx.lineWidth = Math.max(0.8, w * 0.07); center(...o(0.36)); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.3)'; ctx.lineWidth = Math.max(0.6, w * 0.05); center(...o(-0.38)); ctx.stroke();
    ctx.restore();
  }

  function glint(x, y, rad, a) {
    const g = ctx.createRadialGradient(x, y, 0, x, y, rad);
    g.addColorStop(0, 'rgba(255,255,255,' + a + ')'); g.addColorStop(0.35, 'rgba(255,255,255,' + a * 0.5 + ')'); g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g; ctx.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }

  // 圆弧管
  function arcTube(cx, cy, r, a0, a1, color, w, glow, full, spinAng) {
    const center = (dx, dy) => { ctx.beginPath(); ctx.arc(cx + dx, cy + dy, r, a0, a1); };
    const outline = () => {
      ctx.beginPath();
      if (full) {
        ctx.arc(cx, cy, r + w / 2, 0, TAU); ctx.moveTo(cx + r - w / 2, cy); ctx.arc(cx, cy, r - w / 2, 0, TAU);
      } else {
        ctx.arc(cx, cy, r + w / 2, a0, a1);
        ctx.arc(cx + Math.cos(a1) * r, cy + Math.sin(a1) * r, w / 2, a1, a1 + Math.PI);
        ctx.arc(cx, cy, r - w / 2, a1, a0, true);
        ctx.arc(cx + Math.cos(a0) * r, cy + Math.sin(a0) * r, w / 2, a0 + Math.PI, a0 + TAU);
        ctx.closePath();
      }
    };
    // 高光点固定在“朝向光源”的位置：外圈左上、内圈右下；环转动时漆面从高光下滑过
    const inArc = (t) => full || C.norm(t - a0) <= C.norm(a1 - a0);
    const glints = () => {
      const ta = LANG, tb = LANG + Math.PI;
      if (inArc(ta)) glint(cx + Math.cos(ta) * (r + w * 0.12), cy + Math.sin(ta) * (r + w * 0.12) + LY * w * 0.05, w * 1.1, 0.95);
      if (inArc(tb)) glint(cx + Math.cos(tb) * (r - w * 0.12), cy + Math.sin(tb) * (r - w * 0.12), w * 0.8, 0.55);
    };
    paintTube(center, outline, color, w, glow, glints, spinAng != null ? { x: cx, y: cy, r, a: spinAng } : null);
  }

  // 直管（杆）
  function lineTube(x0, y0, x1, y1, color, w, glow) {
    const a = Math.atan2(y1 - y0, x1 - x0);
    const center = (dx, dy) => { ctx.beginPath(); ctx.moveTo(x0 + dx, y0 + dy); ctx.lineTo(x1 + dx, y1 + dy); };
    const outline = () => {
      ctx.beginPath();
      ctx.arc(x1, y1, w / 2, a - Math.PI / 2, a + Math.PI / 2);
      ctx.arc(x0, y0, w / 2, a + Math.PI / 2, a + Math.PI * 1.5);
      ctx.closePath();
    };
    paintTube(center, outline, color, w, glow, null, null);
  }

  function ringPath(R, cx, cy, ang) {
    return () => {
      ctx.beginPath();
      if (R.gap) {
        const g = R.gap.at + ang;
        ctx.arc(cx, cy, R.r, g + R.gap.w / 2, g - R.gap.w / 2 + TAU);
      } else ctx.arc(cx, cy, R.r, 0, TAU);
    };
  }

  /*
   * 凸钉。楼上的 k.rad 决定末端尺寸（普通钉 7，炸弹 16）——11-29 用户要求：炸弹不再画成红球，
   * 统一用普通锁扣的画法，只是尺寸大一号。碰撞在 core.js 里用的就是同一个 rad，
   * 所以「看着多大就挡多大」，只是形状不再是特殊标记。
   */
  function drawKnob(R, cx, cy, ang, k, glow) {
    const a = k.at + ang, c = Math.cos(a), s = Math.sin(a);
    const rad = k.rad || KNOB;
    const r0 = R.r + TUBE / 2 - 2, r1 = Math.max(r0 + 3, R.r + k.len - rad * 0.6);
    lineTube(cx + c * r0, cy + s * r0, cx + c * r1, cy + s * r1, R.color, STEM, glow);
    if (HEIST) { drawSensor(R, cx + c * (R.r + k.len), cy + s * (R.r + k.len), a, k, rad); return; }
    // 末端方块
    ctx.save();
    ctx.translate(cx + c * (R.r + k.len), cy + s * (R.r + k.len));
    ctx.rotate(a);
    const h = rad * 0.94; // 方头略小于碰撞圆，圆角吃掉一点，视觉上和判定基本一致
    ctx.fillStyle = 'rgba(12,2,30,0.85)';
    roundRect(-h - 1.5, -h - 1.5, h * 2 + 3, h * 2 + 3, 4); ctx.fill();
    const kg = ctx.createLinearGradient(0, -h, 0, h);
    kg.addColorStop(0, darken(R.color, 0.4)); kg.addColorStop(0.3, lighten(R.color, 0.6)); kg.addColorStop(0.55, R.color); kg.addColorStop(1, darken(R.color, 0.45));
    ctx.fillStyle = kg;
    roundRect(-h, -h, h * 2, h * 2, Math.max(3, rad * 0.26)); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.7)';
    ctx.fillRect(-h + 2, -h * 0.45, h * 2 - 4, Math.max(1.4, rad * 0.1));
    ctx.restore();
  }


  // 劫案皮肤：凸钉 = 警报触点。深色钢壳 + 主色边 + 中间一颗慢慢呼吸的红灯；最近被撞过就亮成一片。
  // rad 由 k.rad 传进来（普通 7 / 大钉 16），壳、边、灯按同一比例放大，画法只有一套。
  let alarmT = 0;
  function drawSensor(R, x, y, a, k, rad) {
    const now = performance.now(), hitK = Math.max(0, 1 - (now - alarmT) / 450);
    const R0 = (rad || KNOB) * 0.94, LED = Math.max(2.6, (rad || KNOB) * 0.18);
    ctx.save(); ctx.translate(x, y); ctx.rotate(a);
    ctx.fillStyle = 'rgba(8,2,20,0.95)'; roundRect(-R0 - 1.5, -R0 - 1.5, R0 * 2 + 3, R0 * 2 + 3, 4); ctx.fill();
    let kg;
    if (GLOOK) kg = litGrad(a, R0 * 1.2, [[0, '#eeeaf8'], [0.45, '#eeeaf8'], [0.45, '#a9a5c0'], [1, '#a9a5c0']]);
    else if (ELOOK) kg = litGrad(a, R0 * 1.2, STEEL);
    else { kg = ctx.createLinearGradient(0, -R0, 0, R0); kg.addColorStop(0, '#6a6684'); kg.addColorStop(0.3, '#d9d6ee'); kg.addColorStop(0.55, '#4a4660'); kg.addColorStop(1, '#25222f'); }
    ctx.fillStyle = kg; roundRect(-R0, -R0, R0 * 2, R0 * 2, Math.max(3, R0 * 0.28)); ctx.fill();
    ctx.strokeStyle = R.color; ctx.lineWidth = Math.max(1.3, R0 * 0.13); roundRect(-R0 + 1.2, -R0 + 1.2, R0 * 2 - 2.4, R0 * 2 - 2.4, Math.max(2, R0 * 0.2)); ctx.stroke();
    const p = 0.45 + 0.4 * (0.5 + 0.5 * Math.sin(now / 420 + k.at * 7)), on = Math.min(1, p + hitK);
    ctx.globalCompositeOperation = 'lighter';
    const lg = ctx.createRadialGradient(0, 0, 0, 0, 0, R0 * (1.6 + hitK * 1.6));
    lg.addColorStop(0, 'rgba(255,70,90,' + 0.8 * on + ')'); lg.addColorStop(1, 'rgba(255,40,70,0)');
    ctx.fillStyle = lg; ctx.fillRect(-R0 * 3.4, -R0 * 3.4, R0 * 6.8, R0 * 6.8);
    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = 'rgb(' + Math.round(120 + 135 * on) + ',' + Math.round(20 + 60 * on) + ',' + Math.round(30 + 50 * on) + ')';
    ctx.beginPath(); ctx.arc(0, 0, LED, 0, TAU); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.8)'; ctx.beginPath(); ctx.arc(-LED * 0.32, -LED * 0.34, LED * 0.3, 0, TAU); ctx.fill();
    ctx.restore();
  }

  function roundRect(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }

  function ringOffset(i, now) {
    let dx = 0, dy = 0;
    const s = shakes[i];
    if (s != null) {
      const t = (now - s) / 1000;
      if (t > 0.36) delete shakes[i];
      else dx = Math.sin(t * 62) * 4.5 * (1 - t / 0.36);
    }
    return { dx, dy };
  }
  function liftAmount(i, now) {
    const l = lift[i];
    if (!l) return 0;
    const t = Math.min(1, (now - l.t0) / 110);
    const e = 1 - Math.pow(1 - t, 3);
    return l.on ? e : 1 - e;
  }

  function drawBar(i, now) {
    const R = G.rings[i], sv = S.angles[i];
    const { dx, dy } = ringOffset(i, now);
    const lf = liftAmount(i, now);
    const glow = 1 + lf * 1.2 + (hint && hint.i === i ? 0.8 + 0.6 * Math.sin(now / 160) : 0);
    const ax = R.x + dx + R.ux * (sv - R.half), ay = R.y + dy + R.uy * (sv - R.half) - lf * 2.5;
    const bx = R.x + dx + R.ux * (sv + R.half), by = R.y + dy + R.uy * (sv + R.half) - lf * 2.5;
    if (HEIST) { goldBar(ax, ay, bx, by, BAR * (1 + lf * 0.08), glow); return; }
    lineTube(ax, ay, bx, by, R.color, BAR * (1 + lf * 0.08), glow);
    // 两端的镀铬端帽
    for (const [x, y] of [[ax, ay], [bx, by]]) {
      const g = ctx.createRadialGradient(x - 1.5, y - 2, 0.5, x, y, BAR * 0.62);
      g.addColorStop(0, '#ffffff'); g.addColorStop(0.5, '#b9b6cf'); g.addColorStop(1, '#3d3a50');
      ctx.fillStyle = 'rgba(8,2,20,0.95)'; ctx.beginPath(); ctx.arc(x, y, BAR * 0.62 + 1.2, 0, TAU); ctx.fill();
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, BAR * 0.62, 0, TAU); ctx.fill();
    }
  }

  // 劫案皮肤：直杆 = 金条。金色烤漆管 + 中间压印的成色章 + 两端斜切面
  const GOLD = '#f2b630';
  // docs/art-bible.md 第 4 节：7 种零件色，明度拉齐
  const PAL7 = { '#ff3df2': '#ff4f9a', '#ff4d6d': '#ff4f9a', '#ffad42': '#ff8a4c', '#ffe45c': '#ffc93c', '#b6ff4a': '#9be15a',
    '#28e7ff': '#2dd4bf', '#3dffb0': '#2dd4bf', '#4d8bff': '#4f9dff', '#a47bff': '#a274ff' };
  // F：霓虹灯管的 7 种颜色，饱和度拉满（全屏饱和度最高的东西）
  const PALN = { '#ff3df2': '#ff2d8f', '#ff4d6d': '#ff2d8f', '#ffad42': '#ff7a1a', '#ffe45c': '#ffd21f', '#b6ff4a': '#8cff2e',
    '#28e7ff': '#00f0d4', '#3dffb0': '#00f0d4', '#4d8bff': '#2f8cff', '#a47bff': '#a050ff' };
  // G：海报漫画色（比霓虹色略收一点饱和、更亮更暖，和界面层的色板同一套）
  const PALC = { '#ff3df2': '#ff5fa2', '#ff4d6d': '#ff5fa2', '#ffad42': '#ff8f3f', '#ffe45c': '#ffd23f', '#b6ff4a': '#a5e34b',
    '#28e7ff': '#2ec4b6', '#3dffb0': '#2ec4b6', '#4d8bff': '#3a86ff', '#a47bff': '#9b5de5' };
  const mixHex = (a, b, k) => { const x = parseInt(a.slice(1), 16), y = parseInt(b.slice(1), 16), m = (s2) => Math.round(((x >> s2) & 255) * (1 - k) + ((y >> s2) & 255) * k); return 'rgb(' + m(16) + ',' + m(8) + ',' + m(0) + ')'; };
  // 漫画的暗面往紫色偏、亮面往奶白偏（不是简单的加黑加白）
  const celDark = (c) => mixHex(c, '#4a1f78', 0.42), celLight = (c) => mixHex(c, '#fff4e0', 0.5);
  // 一个光源：在旋转过的局部坐标里，按屏幕方向（主光左上）做明暗。rot：局部坐标相对屏幕转了多少；s：半径
  function litGrad(rot, s, stops) {
    const lx = LX * Math.cos(rot) + LY * Math.sin(rot), ly = -LX * Math.sin(rot) + LY * Math.cos(rot);
    const g = ctx.createLinearGradient(lx * s, ly * s, -lx * s, -ly * s);
    stops.forEach(([k, c]) => g.addColorStop(k, c));
    return g;
  }
  const STEEL = [[0, '#ffffff'], [0.3, '#cfcbe3'], [0.62, '#6d6984'], [1, '#2a2738']];
  function goldBar(ax, ay, bx, by, w, glow) {
    lineTube(ax, ay, bx, by, GOLD, w, glow);
    const a = Math.atan2(by - ay, bx - ax), len = Math.hypot(bx - ax, by - ay);
    ctx.save(); ctx.translate((ax + bx) / 2, (ay + by) / 2); ctx.rotate(a);
    const pw = Math.min(20, len * 0.4);
    ctx.fillStyle = 'rgba(255,244,200,0.28)'; roundRect(-pw / 2, -w * 0.3, pw, w * 0.6, 1.5); ctx.fill();
    ctx.strokeStyle = 'rgba(110,60,0,0.75)'; ctx.lineWidth = 0.9; roundRect(-pw / 2, -w * 0.3, pw, w * 0.6, 1.5); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-pw * 0.3, -w * 0.08); ctx.lineTo(pw * 0.3, -w * 0.08); ctx.moveTo(-pw * 0.2, w * 0.12); ctx.lineTo(pw * 0.2, w * 0.12); ctx.stroke();
    for (const e of [-len / 2, len / 2]) {
      ctx.fillStyle = 'rgba(120,70,0,0.55)'; ctx.beginPath(); ctx.ellipse(e, 0, 2.2, w * 0.42, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = 'rgba(255,240,190,0.6)'; ctx.beginPath(); ctx.ellipse(e - Math.sign(e) * 0.6, -w * 0.1, 1, w * 0.2, 0, 0, TAU); ctx.fill();
    }
    ctx.restore();
  }

  function drawRing(i, now) {
    const R = G.rings[i];
    if (R.kind === 'bar') { drawBar(i, now); return; }
    const { dx, dy } = ringOffset(i, now);
    const lf = liftAmount(i, now);
    const cx = R.x + dx, cy = R.y + dy - lf * 2.5, ang = S.angles[i];
    // 抬起时的投影
    if (lf > 0 && R.kind !== 'bar') {
      ctx.save();
      ctx.globalAlpha = 0.35 * lf;
      ctx.strokeStyle = '#000'; ctx.lineWidth = TUBE + 4; ctx.lineCap = 'round';
      ringPath(R, cx + 3, cy + 7, ang)(); ctx.stroke();
      ctx.restore();
    }
    const glow = 1 + lf * 1.2 + (hint && hint.i === i ? 0.8 + 0.6 * Math.sin(now / 160) : 0);
    // 普通凸钉先画（会被圆环的管子压住一点，正好长在管子上）；炸弹最后画，否则半径 16 的球会被自己的管子吃掉一半
    for (const k of R.knobs) if (!k.bomb) drawKnob(R, cx, cy, ang, k, glow);
    // 被扣环飞走后留在主环上的杆和空夹套，跟着主环一起转（张开但被扣环还在时，照常画在原位，见下面）
    for (const L of G.links) {
      if (L.owner !== i || S.link[L.k] || C.attachedL(S, L)) continue;
      const a = L.stubAt + ang, c = Math.cos(a), sn = Math.sin(a), sg = L.stubIn ? -1 : 1;
      const r0 = R.r + sg * (TUBE / 2 - 2), r1 = R.r + sg * (L.stubLen - 4), re = R.r + sg * L.stubLen;
      lineTube(cx + c * r0, cy + sn * r0, cx + c * r1, cy + sn * r1, R.color, STEM, glow);
      drawClampAt(L.mode === 'bar' ? SILVER : R.color, cx + c * re, cy + sn * re, a, 1, 1, 0, now, 'stub', L.mode === 'bar');
    }
    const tw = TUBE * (1 + lf * 0.06);
    if (R.gap) { const g = R.gap.at + ang; arcTube(cx, cy, R.r, g + R.gap.w / 2, g - R.gap.w / 2 + TAU, R.color, tw, glow, false, ang); }
    else arcTube(cx, cy, R.r, 0, TAU, R.color, tw, glow, true, ang);
    if (HEIST) dialMarks(R, cx, cy, ang, tw);
    for (const k of R.knobs) if (k.bomb) drawKnob(R, cx, cy, ang, k, glow);
  }

  // 劫案皮肤：密码盘刻度（每 12° 一条，每 36° 一条长的），跟着环转；缺口两端是机加工的钢制槽口
  function dialMarks(R, cx, cy, ang, w) {
    const N = 30, step = TAU / N, g = R.gap ? R.gap.at + ang : 0;
    if (FLOOK) return; // F：不要刻度，也不要缺口两端的电极帽（用户 11-28）
    ctx.save(); ctx.lineCap = 'round';
    for (let k = 0; k < N; k++) {
      const a = ang + k * step;
      if (R.gap) { const d = Math.abs(C.angDiff(a, g)); if (d < R.gap.w / 2 + 0.16) continue; }
      const major = k % 3 === 0, c = Math.cos(a), sn = Math.sin(a);
      const r0 = R.r + w * (major ? -0.08 : 0.14), r1 = R.r + w * 0.47;
      ctx.strokeStyle = REAL ? 'rgba(20,6,20,0.42)' : 'rgba(14,4,30,0.6)'; ctx.lineWidth = REAL ? (major ? 1.1 : 0.7) : major ? 1.5 : 1;
      ctx.beginPath(); ctx.moveTo(cx + c * r0, cy + sn * r0); ctx.lineTo(cx + c * r1, cy + sn * r1); ctx.stroke();
      ctx.strokeStyle = REAL ? 'rgba(255,255,255,0.4)' : 'rgba(255,255,255,0.32)'; ctx.lineWidth = REAL ? 0.45 : 0.6;
      ctx.beginPath(); ctx.moveTo(cx + c * r0 + 0.6, cy + sn * r0 + 0.8); ctx.lineTo(cx + c * r1 + 0.6, cy + sn * r1 + 0.8); ctx.stroke();
    }
    if (R.gap) for (const sg of [1, -1]) {
      const a = g + sg * (R.gap.w / 2 + 0.02);
      ctx.save();
      ctx.translate(cx + Math.cos(a) * R.r, cy + Math.sin(a) * R.r); ctx.rotate(a);
      const cg = ctx.createLinearGradient(-w / 2, 0, w / 2, 0);
      cg.addColorStop(0, '#4a4760'); cg.addColorStop(0.3, '#ffffff'); cg.addColorStop(0.55, '#8d8aa6'); cg.addColorStop(0.75, '#2a2738'); cg.addColorStop(1, '#cfcbe3');
      ctx.fillStyle = 'rgba(8,2,20,0.9)'; roundRect(-w / 2 - 1.5, -2.6, w + 3, 5.2, 1.5); ctx.fill();
      ctx.fillStyle = ELOOK ? litGrad(a, w * 0.55, STEEL) : cg; roundRect(-w / 2 - 0.8, -1.9, w + 1.6, 3.8, 1.2); ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  }

  function drawStem(L, now) {
    const O = G.rings[L.owner];
    const fl = flashLinks[L.k] != null ? Math.max(0, 1 - (now - flashLinks[L.k]) / 700) : 0;
    const { dx, dy } = ringOffset(L.owner, now);
    lineTube(L.sx + dx, L.sy + dy, L.cx, L.cy, O.color, STEM, 1 + fl * 2);
  }

  function drawClamp(L, now, alpha, sc) {
    let fl = flashLinks[L.k] != null ? Math.max(0, 1 - (now - flashLinks[L.k]) / 700) : 0;
    // 12-02 用户：张开的锁扣和咬着的一样画，不闪、不弹锁梁
    drawClampAt(L.mode === 'bar' ? SILVER : G.rings[L.owner].color, L.cx, L.cy, L.clampAng + Math.PI, alpha, sc, fl, now, null, L.mode === 'bar');
  }

  // 夹套：方向 dir 为杆的方向（从主环指向夹套）
  function drawClampAt(color, x, y, dir, alpha, sc, fl, now, st, isBar) {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(x, y);
    ctx.rotate(dir + Math.PI / 2);
    ctx.scale(sc * (1 + fl * 0.25 * Math.sin(now / 50) ** 2), sc);
    const w = CLAMP_LEN, h = TUBE + 6;
    if (fl > 0) {
      ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = rgba(color, 0.35 * fl);
      roundRect(-w / 2 - 7, -h / 2 - 7, w + 14, h + 14, 9); ctx.fill();
      ctx.globalCompositeOperation = 'source-over';
    }
    // 投影（跟着世界坐标的左上光源走，这里近似成固定偏移）
    ctx.save(); ctx.rotate(-(dir + Math.PI / 2));
    ctx.fillStyle = 'rgba(5,0,15,0.4)'; ctx.beginPath(); ctx.ellipse(2.5, 5, w * 0.62, h * 0.62, dir + Math.PI / 2, 0, TAU); ctx.fill();
    ctx.restore();
    if (HEIST) { if (REAL && !isBar) ctx.scale(0.85, 0.85); padlock(color, w, h, st, isBar, dir + Math.PI / 2); ctx.restore(); return; } // D：锁扣小 15%（只改画面，碰撞不变）
    ctx.fillStyle = 'rgba(10,2,25,0.95)';
    roundRect(-w / 2 - 1.5, -h / 2 - 1.5, w + 3, h + 3, 5); ctx.fill();
    // 套筒本体：与主环同色的烤漆，横向是圆柱明暗（光从上方来）
    const pg = ctx.createLinearGradient(0, -h / 2, 0, h / 2);
    pg.addColorStop(0, darken(color, 0.2)); pg.addColorStop(0.18, lighten(color, 0.6)); pg.addColorStop(0.32, color);
    pg.addColorStop(0.75, darken(color, 0.35)); pg.addColorStop(1, darken(color, 0.65));
    ctx.fillStyle = pg;
    roundRect(-w / 2, -h / 2, w, h, 4); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    roundRect(-w / 2 + 3, -h / 2 + 2.2, w - 6, 1.6, 0.8); ctx.fill();
    // 两端的镀铬箍：高对比的明暗带，像车上的镀铬饰条
    const cg = ctx.createLinearGradient(0, -h / 2, 0, h / 2);
    cg.addColorStop(0, '#5d5a70'); cg.addColorStop(0.2, '#ffffff'); cg.addColorStop(0.42, '#a7a4bd'); cg.addColorStop(0.55, '#2a2738');
    cg.addColorStop(0.8, '#d9d6ee'); cg.addColorStop(1, '#4a4760');
    ctx.fillStyle = cg;
    roundRect(-w / 2 - 0.5, -h / 2 - 0.5, 3.4, h + 1, 1.5); ctx.fill();
    roundRect(w / 2 - 2.9, -h / 2 - 0.5, 3.4, h + 1, 1.5); ctx.fill();
    ctx.restore();
  }

  /*
   * 劫案皮肤：夹套 = 挂锁（主环颜色的锁身 + 钢锁梁 + 钥匙孔）。局部坐标：x 沿被扣环的管子，+y 指向主环。
   * st：null 锁着；'open' 缺口对上了，锁梁弹起一点；'stub' 被扣环已经走了，留下的空锁，锁梁歪开、锁身有撬痕。
   * isBar：直杆的卡座，画成带两颗螺丝的钢支架。
   */
  function padlock(color, w, h, st, isBar, rot) {
    const steel = (y0, y1) => {
      const g = ctx.createLinearGradient(0, y0, 0, y1);
      g.addColorStop(0, '#5d5a70'); g.addColorStop(0.2, '#ffffff'); g.addColorStop(0.45, '#a7a4bd'); g.addColorStop(0.6, '#2a2738'); g.addColorStop(0.85, '#d9d6ee'); g.addColorStop(1, '#4a4760');
      return g;
    };
    if (isBar) {
      ctx.fillStyle = 'rgba(10,2,25,0.95)'; roundRect(-w / 2 - 1.5, -h / 2 - 1.5, w + 3, h + 3, 3); ctx.fill();
      ctx.fillStyle = GLOOK ? litGrad(rot, h * 0.6, [[0, '#eeeaf8'], [0.45, '#eeeaf8'], [0.45, '#a9a5c0'], [1, '#a9a5c0']]) : ELOOK ? litGrad(rot, h * 0.6, STEEL) : steel(-h / 2, h / 2); roundRect(-w / 2, -h / 2, w, h, 2.5); ctx.fill();
      if (GLOOK) { ctx.strokeStyle = INK; ctx.lineWidth = 1.8; roundRect(-w / 2, -h / 2, w, h, 2.5); ctx.stroke(); }
      for (const sx of [-w / 2 + 3.6, w / 2 - 3.6]) {
        ctx.fillStyle = '#1d1a28'; ctx.beginPath(); ctx.arc(sx, 0, 2, 0, TAU); ctx.fill();
        ctx.strokeStyle = '#cfcbe3'; ctx.lineWidth = 0.8; ctx.beginPath(); ctx.moveTo(sx - 1.3, -1.3); ctx.lineTo(sx + 1.3, 1.3); ctx.stroke();
      }
      return;
    }
    // 12-02 用户：去掉锁扣上的圆形锁环（锁梁），只留锁身
    // 锁身
    ctx.fillStyle = 'rgba(10,2,25,0.95)'; roundRect(-w / 2 - 1.5, -h / 2 - 1.5, w + 3, h + 3, 5); ctx.fill();
    const pg = ctx.createLinearGradient(0, -h / 2, 0, h / 2);
    const base = FLOOK ? (st === 'stub' ? '#5a5866' : '#8e8b9c') : st === 'stub' ? darken(color, 0.35) : color; // F：锁身是中性钢色，颜色只留在指示灯上
    pg.addColorStop(0, darken(base, 0.2)); pg.addColorStop(0.18, lighten(base, 0.6)); pg.addColorStop(0.32, base); pg.addColorStop(0.75, darken(base, 0.35)); pg.addColorStop(1, darken(base, 0.65));
    if (GLOOK) {
      // 漫画锁：硬边两三阶 + 墨线 + 主色指示条
      const steelC = st === 'stub' ? '#8a86a0' : '#c9c5dc';
      ctx.fillStyle = litGrad(rot, h * 0.62, [[0, celLight('#c9c5dc')], [0.4, celLight('#c9c5dc')], [0.4, steelC], [0.78, steelC], [0.78, celDark('#9a96b0')], [1, celDark('#9a96b0')]]);
      roundRect(-w / 2, -h / 2, w, h, 4); ctx.fill();
      ctx.fillStyle = st === 'stub' ? '#4a4660' : color; roundRect(-w / 2 + 1.5, h / 2 - 4.2, w - 3, 3.4, 1.2); ctx.fill();
      ctx.strokeStyle = INK; ctx.lineWidth = 1.8; roundRect(-w / 2, -h / 2, w, h, 4); ctx.stroke();
    } else if (ELOOK) {
      ctx.fillStyle = litGrad(rot, h * 0.62, [[0, lighten(base, 0.55)], [0.28, base], [0.7, darken(base, 0.3)], [1, darken(base, 0.6)]]);
      roundRect(-w / 2, -h / 2, w, h, 4); ctx.fill();
      // 镜面高光：落在朝主光的那个角
      const lx = LX * Math.cos(rot) + LY * Math.sin(rot), ly = -LX * Math.sin(rot) + LY * Math.cos(rot);
      const hx = lx * w * 0.3, hy = ly * h * 0.3, hg = ctx.createRadialGradient(hx, hy, 0, hx, hy, w * 0.32);
      hg.addColorStop(0, 'rgba(255,255,255,0.85)'); hg.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = hg; roundRect(-w / 2, -h / 2, w, h, 4); ctx.fill();
      if (FLOOK) {
        // 主环颜色的指示灯条（空锁不亮）
        ctx.fillStyle = st === 'stub' ? '#2a2733' : color; roundRect(-w / 2 + 1, h / 2 - 3.6, w - 2, 3, 1.2); ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.7)'; ctx.fillRect(-w / 2 + 2, h / 2 - 3.4, w - 4, 0.7);
      } else { ctx.fillStyle = litGrad(rot, h * 0.6, STEEL); roundRect(-w / 2 + 0.5, h / 2 - 3.4, w - 1, 3.2, 1.2); ctx.fill(); }
    } else {
    ctx.fillStyle = pg; roundRect(-w / 2, -h / 2, w, h, 4); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.85)'; roundRect(-w / 2 + 3, -h / 2 + 2.2, w - 6, 1.4, 0.7); ctx.fill();
    // 底部钢箍
    ctx.fillStyle = steel(h / 2 - 3.4, h / 2); roundRect(-w / 2 + 0.5, h / 2 - 3.4, w - 1, 3.2, 1.2); ctx.fill();
    }
    // 钥匙孔
    ctx.fillStyle = 'rgba(10,2,25,0.92)';
    ctx.beginPath(); ctx.arc(0, -1.2, 2.1, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.moveTo(-1, -0.6); ctx.lineTo(1, -0.6); ctx.lineTo(1.6, 3); ctx.lineTo(-1.6, 3); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.beginPath(); ctx.arc(0.6, -0.4, 0.7, 0, TAU); ctx.fill();
    if (st === 'stub') {
      // 撬痕
      ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = 0.7;
      ctx.beginPath(); ctx.moveTo(-w / 2 + 2, -h / 2 + 5); ctx.lineTo(-w / 2 + 7, -h / 2 + 3.5);
      ctx.moveTo(w / 2 - 7, h / 2 - 6); ctx.lineTo(w / 2 - 2.5, h / 2 - 8.5);
      ctx.moveTo(w / 2 - 6, h / 2 - 4.8); ctx.lineTo(w / 2 - 3, h / 2 - 6.4); ctx.stroke();
    }
  }

  // 劫案皮肤：零件飞走时撒出一小撮钞票和硬币，0.5 秒左右散完，不挡后面的操作
  function cashBurst(x, y, t0, c) {
    // 只撒钞票（用户 11-28：比之前多 50%，0.8 秒慢慢散完）
    const n = 6 + Math.min(c, 4) * 3, t = t0 + 40;
    for (let i = 0; i < n; i++) {
      const a = -Math.PI / 2 + (Math.random() - 0.5) * 2.6, sp = 90 + Math.random() * 150;
      fx.push({ type: 'bill', x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 30, vr: (Math.random() - 0.5) * 7, ph: Math.random() * 6, t0: t + Math.random() * 40, life: 0.75 + Math.random() * 0.1 });
    }
  }

  /*
   * 劫案皮肤的过关效果（海报风，docs/art-bible.md 第 7 节；11-28 起不再有保险柜门）：
   * 放射状硬边光芒（金、橙两色交替，慢慢转）→ 斜切的「SAFE CRACKED」热粉横幅从左边滑进来 →
   * 下面的钞票绿金额标签，数字从 $0 滚到本关得分（每跳一下是一声很轻、越来越高的密码盘咔哒）。
   * 全部是平涂、墨线、往右下的硬投影；不用发光、渐变字和歪着的框（像“拒绝”章）。有钞票的画法（A、B）再加钞票雨。
   */
  const INK = '#1a0b2e', CREAM = '#fff4e0';
  let rain = [], counted = -1, stampFreeze = null; // stampFreeze：截图检查用，把过关动画定格在第几秒
  const easeOutBack = (k) => 1 + 2.2 * Math.pow(k - 1, 3) + 1.2 * Math.pow(k - 1, 2);
  // 斜切的海报标签：平涂底 + 墨线 + 往右下的硬投影
  function posterTag(cx, cy, w, h, fill, skew) {
    const sk = h * Math.tan(skew), path = (dx, dy) => { ctx.beginPath(); ctx.moveTo(cx - w / 2 + sk / 2 + dx, cy - h / 2 + dy); ctx.lineTo(cx + w / 2 + sk / 2 + dx, cy - h / 2 + dy); ctx.lineTo(cx + w / 2 - sk / 2 + dx, cy + h / 2 + dy); ctx.lineTo(cx - w / 2 - sk / 2 + dx, cy + h / 2 + dy); ctx.closePath(); };
    ctx.fillStyle = INK; path(0, 5); ctx.fill();
    ctx.fillStyle = fill; path(0, 0); ctx.fill();
    ctx.lineWidth = 3; ctx.strokeStyle = INK; ctx.lineJoin = 'round'; path(0, 0); ctx.stroke();
  }
  function posterText(text, x, y, size, fill) {
    ctx.font = size + 'px Anton, Impact, "Arial Narrow", sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round'; ctx.fillStyle = INK; ctx.fillText(text, x + 0.5, y + 3.5);
    ctx.lineWidth = 4; ctx.strokeStyle = INK; ctx.strokeText(text, x, y);
    ctx.fillStyle = fill; ctx.fillText(text, x, y);
  }
  function drawStamp(now) {
    if (stampFreeze == null && (!stampAt || now < stampAt)) return;
    const t = stampFreeze != null ? stampFreeze : (now - stampAt) / 1000;
    ctx.save();
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    const cx = W / 2, cy = Math.max(150, oy + bounds.cy * scale - 30);
    // 光芒：硬边扇形，两色交替
    const ra = Math.min(1, t / 0.25), R = Math.hypot(W, H);
    ctx.save(); ctx.globalAlpha = 0.55 * ra; ctx.translate(cx, cy); ctx.rotate(t * 0.25);
    for (let k = 0; k < 16; k++) {
      ctx.fillStyle = k % 2 ? '#ff8a4c' : '#ffc93c';
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, R, (k / 16) * TAU, ((k + 1) / 16) * TAU); ctx.closePath(); ctx.fill();
    }
    ctx.restore();
    // 钞票雨（只有带钞票的画法）
    if (!NOBILLS) {
      if (!rain.length) for (let i = 0; i < 46; i++) rain.push({ x: Math.random() * W, y: -20 - Math.random() * H * 0.5, vy: 160 + Math.random() * 140, ph: Math.random() * 6, vr: (Math.random() - 0.5) * 3, d: Math.random() * 0.5 });
      for (const b of rain) {
        const tt = t - 0.1 - b.d;
        if (tt < 0) continue;
        const y = b.y + b.vy * tt, x = b.x + Math.sin(tt * 3 + b.ph) * 14;
        if (y > H + 20) continue;
        ctx.save(); ctx.translate(x, y); ctx.rotate(Math.sin(tt * 2 + b.ph) * 0.6 + b.vr * tt); ctx.scale(1.3, 1.3 * (0.35 + 0.65 * Math.abs(Math.cos(tt * 6 + b.ph))));
        ctx.fillStyle = '#0d3a1f'; ctx.fillRect(-6.5, -3.4, 13, 6.8);
        ctx.fillStyle = '#46c072'; ctx.fillRect(-5.8, -2.7, 11.6, 5.4);
        ctx.fillStyle = '#b8f5c8'; ctx.beginPath(); ctx.ellipse(0, 0, 2.2, 1.9, 0, 0, TAU); ctx.fill();
        ctx.restore();
      }
    }
    // 横幅从左边滑进来（带一点回弹）
    const bt = Math.min(1, Math.max(0, (t - 0.12) / 0.32));
    if (bt > 0) {
      const bw = Math.min(W - 40, 320), bx = cx - (1 - easeOutBack(bt)) * (W * 0.9);
      posterTag(bx, cy, bw, 66, '#ff4f9a', -0.1);
      posterText('SAFE CRACKED', bx, cy + 2, 44, CREAM);
    }
    // 金额标签从下面弹上来，数字滚动
    const mt = Math.min(1, Math.max(0, (t - 0.38) / 0.25));
    if (mt > 0) {
      const ck = Math.min(1, Math.max(0, (t - 0.5) / 0.9)), val = Math.round((1 - Math.pow(1 - ck, 3)) * score / 100) * 100;
      if (val !== counted && ck > 0) { counted = val; HA.count(ck); }
      const my = cy + 64 + (1 - easeOutBack(mt)) * 30;
      ctx.globalAlpha = Math.min(1, mt * 2);
      posterTag(cx, my, 190, 50, '#2fbf71', -0.1);
      posterText(money(val), cx, my + 2, 32, CREAM);
    }
    ctx.restore();
  }

  function drawHand(x, y, press, alpha) {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(x, y);
    // 原创的简笔手指：圆形指尖 + 光圈
    ctx.strokeStyle = 'rgba(255,255,255,' + (0.35 + press * 0.4) + ')';
    ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.arc(0, 0, 12 + press * 6, 0, TAU); ctx.stroke();
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.ellipse(7, 18, 9, 22, -0.45, 0, TAU);
    ctx.fill();
    ctx.beginPath(); ctx.arc(0, 2, 8, 0, TAU); ctx.fill();
    ctx.fillStyle = 'rgba(255,61,242,0.9)';
    ctx.beginPath(); ctx.arc(0, 0, 4, 0, TAU); ctx.fill();
    ctx.restore();
  }

  function drawHint(now) {
    if (!hint || !S.ring[hint.i] || drag) return;
    const R = G.rings[hint.i];
    if (R.kind === 'bar') {
      const t = ((now - hint.t0) / 1000) % 1.9, sv = S.angles[hint.i];
      const dist = Math.sign(hint.delta) * Math.min(Math.abs(hint.delta), 70);
      let p, press, alpha = 1;
      if (t < 0.3) { p = 0; press = t / 0.3; alpha = t / 0.3; }
      else if (t < 1.4) { const e = (t - 0.3) / 1.1; p = e * e * (3 - 2 * e); press = 1; }
      else { p = 1; press = 1 - (t - 1.4) / 0.5; alpha = press; }
      const x0 = R.x + R.ux * sv, y0 = R.y + R.uy * sv;
      ctx.save();
      ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = 3; ctx.setLineDash([5, 7]);
      ctx.beginPath(); ctx.moveTo(x0 - R.uy * 16, y0 + R.ux * 16); ctx.lineTo(x0 - R.uy * 16 + R.ux * dist, y0 + R.ux * 16 + R.uy * dist); ctx.stroke();
      ctx.restore();
      drawHand(x0 + R.ux * dist * p, y0 + R.uy * dist * p, press, alpha);
      return;
    }
    const t = ((now - hint.t0) / 1000) % 1.9;
    // 在离其他物体最远的位置演示
    const base = Math.atan2(R.y - bounds.cy, R.x - bounds.cx);
    const sweepA = Math.sign(hint.delta) * Math.min(Math.abs(hint.delta), 100 * DEG);
    let p, press, alpha = 1;
    if (t < 0.3) { p = 0; press = t / 0.3; alpha = t / 0.3; }
    else if (t < 1.4) { const e = (t - 0.3) / 1.1; p = e * e * (3 - 2 * e); press = 1; }
    else { p = 1; press = 1 - (t - 1.4) / 0.5; alpha = press; }
    const a = base + sweepA * p;
    const rr = R.r;
    // 方向箭头
    ctx.save();
    ctx.strokeStyle = 'rgba(255,255,255,0.55)';
    ctx.lineWidth = 3; ctx.setLineDash([5, 7]); ctx.lineDashOffset = -now / 30 * Math.sign(hint.delta);
    ctx.beginPath(); ctx.arc(R.x, R.y, rr + TUBE + 8, Math.min(base, base + sweepA), Math.max(base, base + sweepA)); ctx.stroke();
    ctx.restore();
    drawHand(R.x + Math.cos(a) * rr, R.y + Math.sin(a) * rr, press, alpha);
  }

  function drawFx(now) {
    const next = fx.filter((f) => {
      const raw = (now - f.t0) / 1000;
      if (f.type === 'vanish') {
        const raw2 = (now - f.t0) / 1000;
        if (raw2 < 0) { drawGhost(f, 1, 1); return true; }
        if (raw2 > 0.32) return false;
        const k = raw2 / 0.32, e = 1 - Math.pow(1 - k, 2), sc = 1 + e * 0.12;
        ctx.save();
        ctx.translate(f.x0, f.y0 - e * 6); ctx.scale(sc, sc); ctx.translate(-f.x0, -f.y0);
        drawGhost(f, 1 - e, 1.4 + e);
        ctx.restore();
        return true;
      }
      if (f.type === 'dash') {
        if (raw < 0) { drawGhost(f, 1, 1); return true; }
        const FADE = 0.28;
        if (raw > DASH + FADE) return false;
        const R = f.R, d = dashDist(f, Math.min(raw, DASH));
        const x = f.x0 + f.dx * d, y = f.y0 + f.dy * d;
        const nx = -f.dy, ny = f.dx; // 垂直于前进方向
        const off = R.kind === 'bar' ? 3 : R.r * 0.5;
        // 光带：从起点（尾端随时间往前收）一直拉到零件当前位置
        const tailD = Math.max(0, d - 340) + (raw > DASH ? ((raw - DASH) / FADE) * 340 : 0);
        const fade = raw > DASH ? 1 - (raw - DASH) / FADE : 1;
        if (d > 4) {
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          ctx.lineCap = 'round';
          const hx = f.x0 + f.dx * d, hy = f.y0 + f.dy * d, tx = f.x0 + f.dx * tailD, ty = f.y0 + f.dy * tailD;
          for (const sg of [1, -1]) {
            const ox = nx * off * sg, oy = ny * off * sg;
            const g1 = ctx.createLinearGradient(tx + ox, ty + oy, hx + ox, hy + oy);
            g1.addColorStop(0, 'rgba(255,40,70,0)'); g1.addColorStop(0.7, 'rgba(255,40,70,' + 0.55 * fade + ')'); g1.addColorStop(1, 'rgba(255,90,110,' + 0.8 * fade + ')');
            ctx.strokeStyle = g1; ctx.lineWidth = 8;
            ctx.beginPath(); ctx.moveTo(tx + ox, ty + oy); ctx.lineTo(hx + ox, hy + oy); ctx.stroke();
            const g2 = ctx.createLinearGradient(tx + ox, ty + oy, hx + ox, hy + oy);
            g2.addColorStop(0, rgba(R.color, 0)); g2.addColorStop(1, rgba(R.color, 0.9 * fade));
            ctx.strokeStyle = g2; ctx.lineWidth = 3.5;
            ctx.beginPath(); ctx.moveTo(tx + ox, ty + oy); ctx.lineTo(hx + ox, hy + oy); ctx.stroke();
            const g3 = ctx.createLinearGradient(tx + ox, ty + oy, hx + ox, hy + oy);
            g3.addColorStop(0.4, 'rgba(255,255,255,0)'); g3.addColorStop(1, 'rgba(255,255,255,' + 0.95 * fade + ')');
            ctx.strokeStyle = g3; ctx.lineWidth = 1.4;
            ctx.beginPath(); ctx.moveTo(tx + ox, ty + oy); ctx.lineTo(hx + ox, hy + oy); ctx.stroke();
          }
          // 中间一道淡的白色主光带
          const g4 = ctx.createLinearGradient(tx, ty, hx, hy);
          g4.addColorStop(0, 'rgba(255,255,255,0)'); g4.addColorStop(1, 'rgba(255,240,230,' + 0.28 * fade + ')');
          ctx.strokeStyle = g4; ctx.lineWidth = 3;
          ctx.beginPath(); ctx.moveTo(tx, ty); ctx.lineTo(hx, hy); ctx.stroke();
          ctx.restore();
        }
        // 零件本体：越快拉得越长（动态模糊感）
        if (raw < DASH) {
          const v = raw < RECOIL ? 0 : ((2 * (f.far + 6)) / Math.pow(DASH - RECOIL, 2)) * (raw - RECOIL);
          const stretch = 1 + Math.min(1.4, v / 3500), squash = 1 / Math.sqrt(stretch);
          const a = Math.atan2(f.dy, f.dx);
          ctx.save();
          ctx.translate(x, y); ctx.rotate(a); ctx.scale(raw < RECOIL ? 0.92 : stretch, raw < RECOIL ? 1.05 : squash); ctx.rotate(-a); ctx.translate(-f.x0, -f.y0);
          drawGhost(f, 1, 1.6 + Math.min(2, v / 2500));
          ctx.restore();
          // 起步瞬间的速度线
          if (raw > RECOIL && raw < RECOIL + 0.12) {
            ctx.save();
            ctx.globalCompositeOperation = 'lighter';
            ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = 1.5;
            for (let q = 0; q < 5; q++) {
              const o2 = ((q - 2) / 2) * (off * 2 + 14), l = 30 + q * 7;
              const bx = f.x0 - f.dx * 10 + nx * o2, by = f.y0 - f.dy * 10 + ny * o2;
              ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(bx - f.dx * l, by - f.dy * l); ctx.stroke();
            }
            ctx.restore();
          }
        }
        return true;
      }
      if (raw < 0) return true; // 还没轮到（例如连击字要等灯管爆掉）
      const t = raw;
      switch (f.type) {
        case 'smoke': {
          if (t > f.life) return false;
          const k = t / f.life, r = f.r0 + k * 26;
          const g = ctx.createRadialGradient(f.x, f.y - k * 40, 0, f.x, f.y - k * 40, r);
          g.addColorStop(0, 'rgba(70,55,95,' + 0.45 * (1 - k) + ')'); g.addColorStop(1, 'rgba(70,55,95,0)');
          ctx.fillStyle = g; ctx.fillRect(f.x - r, f.y - k * 40 - r, r * 2, r * 2);
          return true;
        }
        case 'flash': {
          if (t > 0.18) return false;
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          const g = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, f.r * 1.8);
          g.addColorStop(0, 'rgba(255,255,255,' + 0.85 * (1 - t / 0.18) + ')'); g.addColorStop(1, 'rgba(255,255,255,0)');
          ctx.fillStyle = g; ctx.fillRect(f.x - f.r * 2, f.y - f.r * 2, f.r * 4, f.r * 4);
          ctx.restore();
          return true;
        }
        case 'bump': {
          if (t > 0.3) return false;
          ctx.save();
          ctx.globalAlpha = 1 - t / 0.3;
          ctx.strokeStyle = HEIST ? '#ff4d6d' : '#fff'; ctx.lineWidth = 2;
          ctx.beginPath(); ctx.arc(f.x, f.y, 6 + t * 40, 0, TAU); ctx.stroke();
          ctx.restore();
          return true;
        }
        case 'slip': {
          if (t > 0.3) return false;
          const L = f.L;
          ctx.save();
          ctx.globalAlpha = 1 - t / 0.3;
          ctx.globalCompositeOperation = 'lighter';
          ctx.strokeStyle = rgba(f.color, 0.9);
          ctx.lineWidth = 3;
          ctx.beginPath(); ctx.arc(L.cx, L.cy, 8 + t * 60, 0, TAU); ctx.stroke();
          ctx.restore();
          return true;
        }
        case 'chunk': {
          if (t > f.life) return false;
          const x = f.x + f.vx * t, y = f.y + f.vy * t + 420 * t * t;
          ctx.save();
          ctx.globalAlpha = t < f.life * 0.6 ? 1 : 1 - (t - f.life * 0.6) / (f.life * 0.4);
          ctx.translate(x, y);
          ctx.rotate(f.vr * t);
          ctx.fillStyle = 'rgba(12,2,30,0.8)';
          ctx.beginPath(); f.pts.forEach(([px, py], q) => (q ? ctx.lineTo(px * 1.25, py * 1.25) : ctx.moveTo(px * 1.25, py * 1.25))); ctx.closePath(); ctx.fill();
          if (f.glowColor && t < 0.25) { ctx.shadowColor = f.glowColor; ctx.shadowBlur = 8 * (1 - t / 0.25) * DPR; }
          ctx.fillStyle = f.color;
          ctx.beginPath(); f.pts.forEach(([px, py], q) => (q ? ctx.lineTo(px, py) : ctx.moveTo(px, py))); ctx.closePath(); ctx.fill();
          ctx.shadowBlur = 0;
          ctx.fillStyle = 'rgba(255,255,255,0.45)';
          ctx.beginPath(); ctx.arc(f.pts[0][0] * 0.3, f.pts[0][1] * 0.3, 1.3, 0, TAU); ctx.fill();
          ctx.restore();
          return true;
        }
        case 'shard': {
          if (t > 0.8) return false;
          const x = f.x + f.vx * t, y = f.y + f.vy * t + 520 * t * t;
          ctx.save();
          ctx.globalAlpha = Math.max(0, 1 - t / 0.8);
          ctx.translate(x, y);
          ctx.rotate(f.vr * t);
          const R = f.R;
          neonPath(() => { ctx.beginPath(); ctx.arc(-Math.cos(f.rot) * R.r, -Math.sin(f.rot) * R.r, R.r, f.rot + f.a0, f.rot + f.a1); }, R.color, TUBE * (1 - t * 0.5), 1.4);
          ctx.restore();
          return true;
        }
        case 'pop': {
          if (t > 0.25) return false;
          ctx.save();
          ctx.globalAlpha = (1 - t / 0.25) * (f.soft ? 0.45 : 1);
          ctx.globalCompositeOperation = 'lighter';
          ctx.strokeStyle = rgba(f.R.color, 0.6);
          ctx.lineWidth = TUBE * (f.soft ? 1 - t * 2 : 2 - t * 4);
          ctx.beginPath(); ctx.arc(f.R.x, f.R.y, f.R.r * (1 + t * 1.2), 0, TAU); ctx.stroke();
          ctx.restore();
          return true;
        }
        case 'spark': {
          if (t > f.life) return false;
          ctx.save();
          ctx.globalAlpha = 1 - t / f.life;
          ctx.globalCompositeOperation = 'lighter';
          ctx.fillStyle = lighten(f.color, 0.35);
          ctx.beginPath(); ctx.arc(f.x + f.vx * t, f.y + f.vy * t + 260 * t * t, 2.6 * (1 - t / f.life) + 0.8, 0, TAU); ctx.fill();
          ctx.restore();
          return true;
        }
        case 'bill': {
          if (t > f.life) return false;
          // 空气阻力：先冲出去，很快慢下来，再飘着往下落、左右摆
          const k = t / f.life, dragK = (1 - Math.exp(-t * 4.5)) / 4.5;
          const x = f.x + f.vx * dragK + Math.sin(t * 7 + f.ph) * 6 * k, y = f.y + f.vy * dragK + 110 * t * t;
          ctx.save();
          ctx.globalAlpha = k < 0.55 ? 1 : 1 - (k - 0.55) / 0.45;
          ctx.translate(x, y); ctx.rotate(f.vr * t + f.ph); ctx.scale(1, 0.35 + 0.65 * Math.abs(Math.cos(t * 11 + f.ph)));
          ctx.fillStyle = '#0d3a1f'; ctx.fillRect(-6.5, -3.4, 13, 6.8);
          ctx.fillStyle = '#46c072'; ctx.fillRect(-5.8, -2.7, 11.6, 5.4);
          ctx.fillStyle = '#b8f5c8'; ctx.beginPath(); ctx.ellipse(0, 0, 2.2, 1.9, 0, 0, TAU); ctx.fill();
          ctx.restore();
          return true;
        }
        case 'coin': {
          if (t > f.life) return false;
          const k = t / f.life, x = f.x + f.vx * t, y = f.y + f.vy * t + 900 * t * t;
          ctx.save();
          ctx.globalAlpha = k < 0.7 ? 1 : 1 - (k - 0.7) / 0.3;
          ctx.translate(x, y); ctx.scale(0.25 + 0.75 * Math.abs(Math.cos(t * 22 + f.ph)), 1);
          const cg = ctx.createLinearGradient(-3, -3, 3, 3);
          cg.addColorStop(0, '#fff3b0'); cg.addColorStop(0.5, '#f2b630'); cg.addColorStop(1, '#8a5a00');
          ctx.fillStyle = '#3a2200'; ctx.beginPath(); ctx.arc(0, 0, 4.1, 0, TAU); ctx.fill();
          ctx.fillStyle = cg; ctx.beginPath(); ctx.arc(0, 0, 3.4, 0, TAU); ctx.fill();
          ctx.restore();
          return true;
        }
        case 'plus': {
          if (t > 0.9) return false;
          ctx.save();
          ctx.globalAlpha = t < 0.7 ? 1 : 1 - (t - 0.7) / 0.2;
          ctx.font = '900 italic 20px system-ui, -apple-system, sans-serif';
          ctx.textAlign = 'center';
          ctx.fillStyle = '#ffe45c';
          ctx.strokeStyle = 'rgba(40,0,60,0.9)'; ctx.lineWidth = 4;
          ctx.strokeText(f.text, f.x, f.y - t * 50); ctx.fillText(f.text, f.x, f.y - t * 50);
          ctx.restore();
          return true;
        }
        case 'word': {
          if (t > 1.0) return false;
          const s = t < 0.18 ? 0.4 + (t / 0.18) * 0.8 : t < 0.3 ? 1.2 - ((t - 0.18) / 0.12) * 0.2 : 1;
          ctx.save();
          ctx.globalAlpha = t < 0.75 ? 1 : 1 - (t - 0.75) / 0.25;
          ctx.translate(f.x, f.y - t * 26);
          ctx.rotate(-0.08);
          ctx.scale(s, s);
          ctx.font = '900 italic ' + (f.small ? 26 : 34) + 'px system-ui, -apple-system, sans-serif';
          ctx.textAlign = 'center';
          const g = ctx.createLinearGradient(0, -24, 0, 6);
          g.addColorStop(0, '#fff6c2'); g.addColorStop(0.5, '#ffb36b'); g.addColorStop(1, '#ff3d9a');
          ctx.lineWidth = 7; ctx.strokeStyle = '#2a0750'; ctx.strokeText(f.text, 0, 0);
          ctx.fillStyle = g; ctx.fillText(f.text, 0, 0);
          ctx.restore();
          return true;
        }
      }
      return false;
    });
    fx = next.concat(pendingFx);
    pendingFx = [];
  }

  let lastT = performance.now(), frameCount = 0;
  // RGB 分离（色差）后期：把画面拆成红绿蓝三份，红蓝左右错开再叠回去
  const post = { w: 0, h: 0, src: null, r: null, g: null, b: null };
  function rgbSplit(px) {
    const w = cv.width, h = cv.height;
    if (post.w !== w || post.h !== h) {
      for (const k of ['src', 'r', 'g', 'b']) { post[k] = document.createElement('canvas'); post[k].width = w; post[k].height = h; }
      post.w = w; post.h = h;
    }
    post.src.getContext('2d').drawImage(cv, 0, 0);
    for (const [k, c] of [['r', '#ff0000'], ['g', '#00ff00'], ['b', '#0000ff']]) {
      const x = post[k].getContext('2d');
      x.globalCompositeOperation = 'copy'; x.drawImage(post.src, 0, 0);
      x.globalCompositeOperation = 'multiply'; x.fillStyle = c; x.fillRect(0, 0, w, h);
    }
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalCompositeOperation = 'copy'; ctx.drawImage(post.g, 0, 0);
    ctx.globalCompositeOperation = 'lighter'; ctx.drawImage(post.r, px, 0); ctx.drawImage(post.b, -px, 0);
    ctx.globalCompositeOperation = 'source-over';
  }

  function frame() {
    requestAnimationFrame(frame);
    const now = performance.now();
    if (G && !won && now - lastProgress > 25000 && !document.querySelector('.overlay.show')) stuckReact();
    // 慢镜头：0.28 倍速持续约 1 秒，再在 0.5 秒内恢复
    let sm = 0;
    if (probeHold != null && slowmo) slowmo.t0 = now - probeHold * 1000; // 截图时定格在指定时刻
    if (slowmo) {
      sm = (now - slowmo.t0) / 1000;
      timeScale = sm < 0 ? 1 : sm < 0.85 ? 0.3 : sm < 1.25 ? 0.3 + ((sm - 0.85) / 0.4) * 0.7 : 1;
      if (sm > 1.45) slowmo = null;
    }
    fxClock += (now - fxReal) * timeScale; fxReal = now;
    // 劫案皮肤：右上角赃款数字 0.45 秒内滚到新值
    if (HEIST && shownScore !== score) {
      const step = Math.max(100, Math.ceil(Math.abs(score - shownScore) * Math.min(1, (now - lastT) / 150) / 100) * 100);
      shownScore = score > shownScore ? Math.min(score, shownScore + step) : score;
      $('score').textContent = money(shownScore);
    }
    if (HEIST && drag && drag.lastMoveT && now - drag.lastMoveT > 60) { drag.v = 0; drag.lastMoveT = 0; HA.friction(0); }
    frameCount++;
    lastT = now;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 1;
    ctx.drawImage(bg, 0, 0);
    if (G) {
      // 慢镜头开始的一瞬间镜头抖一下
      let sx = 0, sy = 0;
      if (slowmo && sm >= 0 && sm < 0.35) { const k = (1 - sm / 0.35) * 7; sx = (Math.random() - 0.5) * k; sy = (Math.random() - 0.5) * k; }
      ctx.setTransform(DPR * scale, 0, 0, DPR * scale, DPR * (ox + sx), DPR * (oy + sy));
      // 层次：杆 → 环（被拖动的最上面）→ 夹套
      const attached = (L) => S.link[L.k] || C.attachedL(S, L);
      for (const L of G.links) if (attached(L)) drawStem(L, now);
      const order = [];
      for (let i = 0; i < G.rings.length; i++) if (S.ring[i] && !(drag && drag.i === i)) order.push(i);
      if (drag && S.ring[drag.i]) order.push(drag.i);
      for (const i of order) drawRing(i, now);
      for (const L of G.links) if (attached(L)) drawClamp(L, now, 1, 1);
      drawHint(now);
      if (demo) drawHand(demo.x, demo.y, demo.press, demo.alpha);
      drawFx(fxClock);
      if (HEIST) drawStamp(now);
    }
    // 慢镜头期间：宽银幕黑边 + RGB 分离（D）
    if (slowmo && sm >= 0) {
      const inK = Math.min(1, sm / 0.2), outK = sm > 1.05 ? Math.max(0, 1 - (sm - 1.05) / 0.35) : 1;
      const bar = H * 0.09 * inK * outK;
      ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
      ctx.globalAlpha = 1;
      ctx.fillStyle = '#05010d';
      ctx.fillRect(0, 0, W, bar); ctx.fillRect(0, H - bar, W, bar);
      const ab = sm < 0.12 ? sm / 0.12 : Math.max(0, 1 - (sm - 0.12) / 0.9);
      if (ab > 0.02) rgbSplit(Math.round(4 * DPR * ab));
    }
    if (REAL) { if (!FLOOK) realLight(now); } else if (CINE) cineGrade(now);
  }
  // D 写实的每帧后期：只有顶部一道很淡的横向镜头光条，不加颗粒、不叠整屏调色
  function realLight(now) {
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
    const w = cv.width, ly = cv.height * 0.155, br = 0.75 + 0.25 * Math.sin(now / 1700);
    ctx.globalCompositeOperation = 'lighter';
    const g = ctx.createLinearGradient(0, 0, w, 0);
    g.addColorStop(0, 'rgba(60,180,255,0)'); g.addColorStop(0.5, 'rgba(160,225,255,' + 0.18 * br + ')'); g.addColorStop(1, 'rgba(60,180,255,0)');
    ctx.fillStyle = g; ctx.fillRect(0, ly - 1 * DPR, w, 2 * DPR);
    ctx.restore();
  }

  /*
   * B 电影感后期：青橙调色（上冷下暖，像迈阿密的黄金时刻）→ 暗角 → 横向的变形镜头光条 → 会动的胶片颗粒。
   * 都是整屏一次填充，iPhone 上也很便宜。
   */
  let grain = null, grainPat = null;
  function cineGrade(now) {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    const w = cv.width, h = cv.height;
    ctx.save();
    ctx.globalCompositeOperation = 'soft-light';
    let g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, 'rgba(0,170,210,0.32)'); g.addColorStop(0.55, 'rgba(255,170,90,0.1)'); g.addColorStop(1, 'rgba(255,110,20,0.38)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    // 提亮中间调、加对比（“高清”感）：用 overlay 叠一层暖色的中灰
    ctx.globalCompositeOperation = 'overlay'; ctx.fillStyle = 'rgba(255,200,150,0.16)'; ctx.fillRect(0, 0, w, h);
    ctx.globalCompositeOperation = 'source-over';
    g = ctx.createRadialGradient(w / 2, h * 0.48, Math.min(w, h) * 0.45, w / 2, h * 0.48, Math.max(w, h) * 0.8);
    g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(10,0,6,0.42)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    // 变形镜头光条
    ctx.globalCompositeOperation = 'lighter';
    const ly = h * 0.155, br = 0.75 + 0.25 * Math.sin(now / 1700);
    g = ctx.createLinearGradient(0, 0, w, 0);
    g.addColorStop(0, 'rgba(60,180,255,0)'); g.addColorStop(0.5, 'rgba(140,220,255,' + 0.22 * br + ')'); g.addColorStop(1, 'rgba(60,180,255,0)');
    ctx.fillStyle = g; ctx.fillRect(0, ly - 1.2 * DPR, w, 2.4 * DPR);
    ctx.globalAlpha = 0.35; ctx.fillRect(0, ly - 7 * DPR, w, 14 * DPR); ctx.globalAlpha = 1;
    // 胶片颗粒
    if (!grain) {
      grain = document.createElement('canvas'); grain.width = grain.height = 160;
      const x = grain.getContext('2d'), im = x.createImageData(160, 160);
      for (let i = 0; i < im.data.length; i += 4) { const v = Math.random() * 255; im.data[i] = im.data[i + 1] = im.data[i + 2] = v; im.data[i + 3] = 255; }
      x.putImageData(im, 0, 0);
      grainPat = ctx.createPattern(grain, 'repeat');
    }
    ctx.globalCompositeOperation = 'overlay'; ctx.globalAlpha = 0.09;
    ctx.translate(Math.random() * 160, Math.random() * 160);
    ctx.fillStyle = grainPat; ctx.fillRect(-160, -160, w + 320, h + 320);
    ctx.restore();
  }

  // iOS：禁止双指缩放和长按菜单
  document.addEventListener('gesturestart', (e) => e.preventDefault());
  document.addEventListener('touchend', () => SFX.ensure(), { passive: true });

  window.addEventListener('resize', resize);
  resize();
  Guide.init();
  const qLevel = parseInt((location.search.match(/[?&]level=(\d+)/) || [])[1] || TEST_LEVEL, 10) - 1;
  if (qLevel >= 0 && qLevel < LEVELS.length && unlocked(qLevel)) loadLevel(qLevel);
  else loadLevel(Math.max(0, Math.min(LEVELS.length - 1, Object.keys(progress).length)));
  requestAnimationFrame(frame);
  // 12-02 用户：打开就直接进当前关卡，不先进主页、不先播剧情（主页的代码保留，测试页还会用）
  setTimeout(() => { Reel.badge(); fitLvName(); }, 0); // 等 ?lang 生效后再写角标文字
  // 第一帧画好之后再露出顶栏、底部按钮和陪玩（style.css 里 html:not(.ready) 先藏着），刷新时不会看到空的关卡条和没图的角色框
  requestAnimationFrame(() => requestAnimationFrame(() => document.documentElement.classList.add('ready')));
  if (/[?&]open=settings/.test(location.search)) openSettings();
  if (/[?&]notrans/.test(location.search)) document.body.classList.add('notrans');
  const qReact = (location.search.match(/[?&]react=(\w+)/) || [])[1];
  if (qReact) setTimeout(() => { $('tip').classList.remove('show'); Girl.react(qReact); }, 500);
  if (/[?&]open=album/.test(location.search)) setTimeout(openAlbum, 300);
  if (/[?&]debug=fc/.test(location.search)) setTimeout(() => { document.title = 'FC ' + frameCount; }, 1500);
  // 截图检查特效用：?probe=short|burst|slow&pi=环序号&pt=秒
  const probe = (location.search.match(/[?&]probe=(\w+)/) || [])[1];
  if (probe) setTimeout(() => {
    const pi = +((location.search.match(/[?&]pi=(\d+)/) || [])[1] || 0), pt = +((location.search.match(/[?&]pt=([\d.]+)/) || [])[1] || 0.1);
    $('tip').classList.remove('show');
    if (probe === 'win') { S.ring = S.ring.map(() => false); S.link = S.link.map(() => false); won = true; score = 11000; stampFreeze = pt; return; }
    if (probe === 'slow') { slowmo = { t0: performance.now() - pt * 1000 }; probeHold = pt; frame(); return; }
    const R = G.rings[pi];
    S.ring[pi] = false; G.links.forEach((L) => { if (L.owner === pi || L.held === pi) S.link[L.k] = false; });
    if (probe === 'dash') { frame(); flyAway(pi, fxClock - pt * 1000, 2); S.ring[pi] = false; timeScale = 0; frame(); frame(); return; }
  }, 400);
  // ?logo=a|b|c：切换主页 logo 样式（给美术对比用）
  const qLogo = (location.search.match(/[?&]logo=([abc])/) || [])[1];
  if (qLogo) { const h = document.querySelector('.hhead .nlogo'); h.classList.remove('lg-chrome', 'lg-tube', 'lg-outrun'); h.classList.add({ a: 'lg-chrome', b: 'lg-tube', c: 'lg-outrun' }[qLogo]); }
  const qLang = (location.search.match(/[?&]lang=(\w+)/) || [])[1];
  if (qLang) { I18N.set(qLang); refreshTexts(); syncToggles(); }

  // 给验证脚本用的接口
  window.__neon = {
    get state() { return { levelIndex, angles: S.angles.slice(), ring: S.ring.slice(), link: S.link.slice(), moves, score, won, dragging: !!drag, frameCount }; },
    loadLevel, openAlbum, openMenu, reel: () => Reel, girl: () => Girl.expr, win, story: Story, storyItems, react: (g) => Girl.react(g), // 测试用
    rings: () => G.rings.map((R, i) => ({ x: R.x, y: R.y, r: R.r, live: S.ring[i] })), // 测试用
    toScreen(x, y) { return { x: ox + x * scale, y: oy + y * scale }; },
  };
})();
