// 自动试玩：WebKit + iPhone 13，按真人速度走两遍（推理对 / 推理错）。
// 用法（在 .tools 目录）：NODE_PATH=$PWD/pw/node_modules PLAYWRIGHT_BROWSERS_PATH=$PWD/pw/browsers \
//   ./node/bin/node wt-pub/proto/case01/tools/play.js http://127.0.0.1:8140/proto/case01/ <截图目录>
const { webkit, devices } = require('playwright');
const URL = process.argv[2], OUT = process.argv[3] || '.';
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

(async () => {
  const browser = await webkit.launch();
  const ctx = await browser.newContext({ ...devices['iPhone 13'] });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push('console: ' + m.text()); });
  page.on('requestfailed', (r) => errors.push('requestfailed: ' + r.url()));

  const tap = async (x, y) => page.touchscreen.tap(x, y);
  const tapSel = async (sel) => { const b = await page.locator(sel).boundingBox(); await tap(b.x + b.width / 2, b.y + b.height / 2); };
  const tapItem = async (id) => { const p = await page.evaluate((i) => window.__t.focus(i), id); await tap(p.x, p.y); };
  const cur = () => page.evaluate(() => window.__t.state().cur);
  const shot = (n) => page.screenshot({ path: OUT + '/' + n + '.png' });
  const until = async (id, max = 40000) => { const t = Date.now(); while ((await cur()) !== id) { if (Date.now() - t > max) throw new Error('timeout waiting ' + id); await wait(200); } };

  // ---- 第 1 遍：真人速度，推理对 ----
  await page.goto(URL, { waitUntil: 'load' });
  await wait(800);
  const t0 = Date.now();
  await tapSel('#b-start');
  await wait(1800); await shot('1-intro1');
  await wait(9500); await shot('2-intro2');
  await until('s-find');
  const tFind = Date.now();
  await wait(1500);
  // 用 pointer 事件模拟一次上下拖动，确认场景能平移、拖动不算点击
  const dragRes = await page.evaluate(async () => {
    const v = document.querySelector("#view"), r = v.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
    const before = window.__t.pan().y, ev = (t, yy) => v.dispatchEvent(new PointerEvent(t, { pointerId: 7, clientX: x, clientY: yy, bubbles: true, pointerType: "touch" }));
    ev("pointerdown", y); for (let k = 1; k <= 6; k++) { ev("pointermove", y + k * 15); await new Promise((r) => setTimeout(r, 16)); } ev("pointerup", y + 90);
    return { before, after: window.__t.pan().y, blanks: window.__log.filter((e) => e.ev === "blank").length };
  });
  await wait(800);
  const order = ['poster', 'bag', 'receipt', 'note'];
  for (const id of order) { await tapItem(id); await wait(3200); }
  await tapItem('stirrer'); await wait(900); await shot('3-find-decoy');           // 点错干扰物
  await wait(2500);
  await tapSel('#b-hint'); await wait(500); await shot('4-find-hint');             // 用一次提示
  const hinted = (await page.evaluate(() => window.__log.filter((e) => e.ev === 'hint').pop().id));
  await wait(1200); await tapItem(hinted); await wait(2600);
  const rest = ['clip', 'wedge'].filter((i) => i !== hinted);
  for (const id of rest) { await tapItem(id); await wait(2800); }
  const findState = await page.evaluate(() => window.__t.state());
  await until('s-deduce');
  const tDed = Date.now();
  await wait(6000); await tapSel('.su[data-id="jade"]'); await wait(1200); await shot('5-deduce');
  await tapSel('#b-accuse'); await wait(4000);
  await tapSel('#clues li[data-id="clip"]'); await wait(1000); await tapSel('#b-accuse');
  await until('s-story');
  const tRev = Date.now();
  await wait(5000); await shot('6-reveal-ok');
  await until('s-result');
  const tEnd = Date.now();
  await wait(800); await shot('7-result-ok');
  const res1 = await page.evaluate(() => window.__log.filter((e) => e.ev === 'result').pop());

  // ---- 第 2 遍：跳过出题，推理选错 ----
  await page.goto(URL + '?r=2', { waitUntil: 'load' });
  await wait(600);
  await tapSel('#b-start'); await wait(800); await tapSel('#b-skip');
  await until('s-find'); await wait(400);
  for (const id of ['receipt', 'clip', 'note', 'wedge', 'bag', 'poster']) { await tapItem(id); await wait(500); }
  await until('s-deduce'); await wait(400);
  await tapSel('.su[data-id="sal"]'); await wait(300); await tapSel('#b-accuse');
  await until('s-story'); await wait(5500); await shot('8-reveal-bad');
  await until('s-result'); await wait(600); await shot('9-result-bad');
  const res2 = await page.evaluate(() => window.__log.filter((e) => e.ev === 'result').pop());
  await tapSel('#b-redo'); await wait(500);
  const back = await cur();

  console.log(JSON.stringify({
    run1: { total: (tEnd - t0) / 1000, intro: (tFind - t0) / 1000, find: (tDed - tFind) / 1000, deduce: (tRev - tDed) / 1000,
      reveal: (tEnd - tRev) / 1000, findState, dragRes, result: res1 },
    run2: { result: res2, redoGoesTo: back }, errors
  }, null, 1));
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
