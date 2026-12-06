// CASE 01 原型：出题（剧）→ 找线索 + 推理（玩）→ 揭晓（剧）→ 结算。
(function () {
  'use strict';
  const C = window.CASE, R = C.rules;
  const $ = (s) => document.querySelector(s);
  const now = () => performance.now();
  const log = (window.__log = []);
  const mark = (ev, extra) => log.push(Object.assign({ ev, t: Math.round(now()) }, extra || {}));

  // ---------- 屏幕切换 ----------
  let cur = 's-title';
  function show(id) {
    document.querySelectorAll('.scr').forEach((s) => s.classList.toggle('show', s.id === id));
    cur = id; mark('screen', { id });
  }

  // ---------- 剧：静态插画推拉视频 + 气泡 ----------
  const v = $('#v'), bubbles = $('#bubbles'), cap = $('#cap'), still = $('#still');
  const NOVID = /novid/.test(location.search); // ?novid：只用静帧推拉（无头浏览器截图用，它不画视频）
  // 视频真正出画面后才盖住静帧；放不了（省电模式、格式不支持）就一直是静帧
  v.addEventListener('playing', () => v.classList.add('on'));
  v.addEventListener('error', () => v.classList.remove('on'));
  let story = null; // { tap(), skip() }

  // 原图（9:16）上的锚点 → 屏幕坐标（video 是 object-fit: cover）
  function anchor(ax, ay) {
    const W = innerWidth, H = $('#app').clientHeight, iw = 1080, ih = 1920;
    const s = Math.max(W / iw, H / ih), ox = (W - iw * s) / 2, oy = (H - ih * s) / 2;
    return { x: ox + iw * s * ax / 100, y: oy + ih * s * ay / 100, W, H };
  }
  function bubble(b, text) {
    const key = b.ax + ',' + b.ay;
    const old = bubbles.querySelector('[data-k="' + key + '"]');
    if (old) old.remove();
    const el = document.createElement('div');
    el.className = 'bub' + (b.who === '旁白' ? ' narr' : '');
    el.dataset.k = key;
    el.innerHTML = '<b></b><span></span>';
    el.firstChild.textContent = b.who.toUpperCase();
    el.lastChild.textContent = text;
    bubbles.appendChild(el);
    if (b.w) el.style.maxWidth = b.w + '%';
    const p = anchor(b.ax, b.ay), w = el.offsetWidth, h = el.offsetHeight;
    const x = Math.min(Math.max(p.x, w / 2 + 8), p.W - w / 2 - 8);
    let y = Math.min(Math.max(p.y, 92), p.H - h - 40);
    // 和已有气泡重叠就往下挪
    bubbles.querySelectorAll('.bub').forEach((o) => {
      if (o === el) return;
      const ox = parseFloat(o.style.left), oy = parseFloat(o.style.top), ow = o.offsetWidth, oh = o.offsetHeight;
      if (Math.abs(ox - x) < (ow + w) / 2 + 4 && y < oy + oh + 6 && y + h > oy - 6) y = oy + oh + 8;
    });
    el.style.left = x + 'px';
    el.style.top = y + 'px';
    requestAnimationFrame(() => el.classList.add('on'));
  }
  function runShot(shot, fill) {
    return new Promise((done) => {
      bubbles.innerHTML = '';
      cap.textContent = shot.caption || ''; cap.classList.toggle('on', !!shot.caption);
      v.poster = shot.poster; still.src = shot.poster; v.classList.remove('on');
      still.classList.remove('kb'); void still.offsetWidth; still.classList.add('kb');
      v.src = NOVID ? '' : shot.video;
      v.currentTime = 0;
      const pl = NOVID ? null : v.play(); if (pl && pl.catch) pl.catch(() => {});
      const beats = shot.beats; let i = 0, base = now(), timer = 0, over = false;
      const end = (skipped) => { if (over) return; over = true; clearTimeout(timer); done(skipped); };
      const sched = () => {
        clearTimeout(timer);
        const target = i < beats.length ? beats[i].t : shot.dur;
        timer = setTimeout(step, Math.max(0, target - (now() - base)));
      };
      const step = () => {
        if (i < beats.length) { bubble(beats[i], fill(beats[i].text)); i++; sched(); } else end(false);
      };
      story = {
        tap() { if (i < beats.length) { base = now() - beats[i].t; step(); } else end(false); },
        skip() { end(true); }
      };
      sched();
    });
  }
  async function playStory(shots, fill) {
    show('s-story'); mark('story-start', { n: shots.length });
    fill = fill || ((s) => s);
    for (const sh of shots) { if (await runShot(sh, fill)) break; }
    story = null; v.pause(); mark('story-end');
  }
  $('#s-story').addEventListener('pointerup', (e) => {
    if (e.target.closest('#b-skip')) return;
    if (story) story.tap();
  });
  $('#b-skip').addEventListener('pointerup', () => { if (story) story.skip(); });

  // ---------- 玩：找线索 ----------
  const scene = $('#scene'), marks = $('#marks'), list = $('#list'), toast = $('#toast');
  let S; // 本局状态
  function fresh() {
    S = { found: new Set(), pen: 0, hints: R.hints, hintUsed: 0, coolUntil: 0, start: 0, end: 0,
      blank: [], decoyHits: 0, proofMiss: 0, accused: null, step: 1 };
  }
  const elapsed = () => ((S.end || now()) - S.start) / 1000 + S.pen;
  const starsFor = (t) => (t <= R.stars[0] ? 3 : t <= R.stars[1] ? 2 : 1);

  // 场景铺满宽度；比可视区高时可以上下拖
  const view = $('#view'), panTip = $('#pan-tip');
  let pan = { y: 0, min: 0 };
  function setPan(y) { pan.y = Math.min(0, Math.max(pan.min, y)); scene.style.transform = 'translate3d(0,' + pan.y + 'px,0)'; }
  function layoutScene() {
    const app = $('#app'), top = $('.hud').offsetHeight, bot = list.offsetHeight;
    const aw = app.clientWidth, ah = app.clientHeight - top - bot;
    Object.assign(view.style, { top: top + 'px', height: ah + 'px' });
    const w = aw, h = w * 1920 / 1080;
    Object.assign(scene.style, { width: w + 'px', height: h + 'px' });
    pan.min = Math.min(0, ah - h);
    panTip.classList.toggle('off', pan.min === 0);
    setPan(pan.min === 0 ? (ah - h) / 2 : pan.min / 2);
    if (pan.min === 0) { pan.y = (ah - h) / 2; scene.style.transform = 'translate3d(0,' + pan.y + 'px,0)'; }
  }
  addEventListener('resize', () => { if (cur === 's-find') layoutScene(); });

  function startFind() {
    $('#scene-img').src = 'img/scene.webp';
    list.innerHTML = '';
    C.items.forEach((it) => {
      const li = document.createElement('li'); li.dataset.id = it.id; li.textContent = it.name; list.appendChild(li);
    });
    marks.innerHTML = '';
    if (/debug/.test(location.search)) { // ?debug：画出判定框，量坐标用
      C.items.concat(C.decoys).forEach((o) => {
        const b = document.createElement('div');
        Object.assign(b.style, { position: 'absolute', left: o.x + '%', top: o.y + '%', width: o.w + '%', height: o.h + '%',
          outline: '2px solid ' + (C.decoys.includes(o) ? '#FF4F9A' : '#2DD4BF') });
        marks.appendChild(b);
      });
    }
    show('s-find'); layoutScene();
    S.start = now(); S.end = 0; mark('find-start');
    tick();
  }
  function tick() {
    if (cur !== 's-find' || S.end) return;
    const t = elapsed();
    $('#t').textContent = Math.floor(t / 60) + ':' + String(Math.floor(t % 60)).padStart(2, '0');
    const st = starsFor(t);
    document.querySelectorAll('#stars i').forEach((el, k) => el.classList.toggle('off', k >= st));
    const left = Math.max(0, S.coolUntil - now());
    $('#b-hint').classList.toggle('cool', left > 0 || S.hints <= 0);
    $('#hint-cd').style.strokeDashoffset = String(113 * (1 - left / (R.hintCooldown * 1000)));
    requestAnimationFrame(tick);
  }
  function penalize(sec) {
    S.pen += sec;
    const p = $('#pen'); p.textContent = '+' + sec + 's'; p.classList.remove('go'); void p.offsetWidth; p.classList.add('go');
    const f = $('#s-find'); f.classList.remove('shake'); void f.offsetWidth; f.classList.add('shake');
  }
  let toastT = 0;
  function say(head, text, bad) {
    toast.innerHTML = '<b></b><span></span>';
    toast.firstChild.textContent = head; toast.lastChild.textContent = text;
    toast.classList.toggle('bad', !!bad); toast.classList.add('on');
    clearTimeout(toastT); toastT = setTimeout(() => toast.classList.remove('on'), bad ? 1400 : 2200);
  }
  function addMark(cls, xPct, yPct, dPx) {
    const m = document.createElement('div'); m.className = 'mk ' + cls;
    m.style.left = xPct + '%'; m.style.top = yPct + '%';
    if (dPx) { m.style.width = m.style.height = dPx + 'px'; }
    marks.appendChild(m); return m;
  }
  // 点到某个物体：矩形外扩到最小半径，多个重叠时取中心最近的
  function pick(px, py) {
    const W = scene.clientWidth, H = scene.clientHeight;
    let best = null, bd = 1e9;
    const test = (o, kind) => {
      const cx = (o.x + o.w / 2) * W / 100, cy = (o.y + o.h / 2) * H / 100;
      const hw = Math.max(o.w * W / 200, R.minHit), hh = Math.max(o.h * H / 200, R.minHit);
      if (Math.abs(px - cx) <= hw && Math.abs(py - cy) <= hh) {
        const d = Math.hypot(px - cx, py - cy);
        if (d < bd) { bd = d; best = { o, kind }; }
      }
    };
    C.items.forEach((o) => { if (!S.found.has(o.id)) test(o, 'item'); });
    C.decoys.forEach((o) => test(o, 'decoy'));
    return best;
  }
  // 按下 → 移动超过 8px 算拖动（平移场景），否则抬起时算一次点击
  let drag = null;
  view.addEventListener('pointerdown', (e) => {
    if (cur !== 's-find' || S.end) return;
    e.preventDefault();
    drag = { id: e.pointerId, y0: e.clientY, p0: pan.y, moved: false };
  });
  view.addEventListener('pointermove', (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const dy = e.clientY - drag.y0;
    if (!drag.moved && Math.abs(dy) > 8) { drag.moved = true; panTip.classList.add('off'); }
    if (drag.moved && pan.min < 0) setPan(drag.p0 + dy);
  });
  view.addEventListener('pointercancel', () => { drag = null; });
  view.addEventListener('pointerup', (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const moved = drag.moved; drag = null;
    if (!moved) tapScene(e.clientX, e.clientY);
  });
  function tapScene(cx, cy) {
    if (cur !== 's-find' || S.end) return;
    const r = scene.getBoundingClientRect(), px = cx - r.left, py = cy - r.top;
    const xp = px / r.width * 100, yp = py / r.height * 100;
    const hit = pick(px, py);
    if (hit && hit.kind === 'item') return found(hit.o);
    addMark('miss', xp, yp);
    if (hit) { // 干扰物
      S.decoyHits++; penalize(R.decoyPenalty); say('不是它', hit.o.say + ' +' + R.decoyPenalty + ' 秒', true);
      mark('decoy', { id: hit.o.id }); return;
    }
    const t = now(); S.blank = S.blank.filter((x) => t - x < R.spamWindow); S.blank.push(t);
    mark('blank');
    if (S.blank.length >= R.spamTaps) {
      S.blank = []; penalize(R.spamPenalty); say('别乱点', '连续点空了。+' + R.spamPenalty + ' 秒', true);
    }
  }
  // 把某个物体移到可视区中间（提示用）
  function focusOn(o) {
    if (pan.min === 0) return;
    const cy = (o.y + o.h / 2) / 100 * scene.clientHeight;
    scene.style.transition = 'transform .35s'; setPan(view.clientHeight / 2 - cy);
    setTimeout(() => { scene.style.transition = ''; }, 380);
  }
  function found(o) {
    S.found.add(o.id); mark('found', { id: o.id });
    const W = scene.clientWidth;
    marks.querySelectorAll('.mk.hint').forEach((m) => m.remove());
    addMark('found', o.x + o.w / 2, o.y + o.h / 2, Math.max(o.w * W / 100, 34) + 14);
    const li = list.querySelector('[data-id="' + o.id + '"]'); li.classList.add('done', 'pop');
    say(o.name, o.detail);
    if (S.found.size === C.items.length) {
      S.end = now(); mark('find-end', { time: elapsed() });
      setTimeout(startDeduce, 1600);
    }
  }
  $('#b-hint').addEventListener('pointerdown', (e) => {
    e.preventDefault();
    if (cur !== 's-find' || S.end || S.hints <= 0 || now() < S.coolUntil) return;
    const o = C.items.find((it) => !S.found.has(it.id)); if (!o) return;
    S.hints--; S.hintUsed++; S.coolUntil = now() + R.hintCooldown * 1000;
    $('#hint-n').textContent = S.hints;
    focusOn(o);
    const W = scene.clientWidth;
    const m = addMark('hint', o.x + o.w / 2, o.y + o.h / 2, Math.max(o.w * W / 100, 34) + 26);
    setTimeout(() => m.remove(), R.hintShow);
    mark('hint', { id: o.id });
  });

  // ---------- 玩：推理 ----------
  const sus = $('#sus'), clues = $('#clues'), msg = $('#ded-msg'), acc = $('#b-accuse');
  function startDeduce() {
    S.step = 1; S.accused = null; S.proof = null;
    $('#ded-q').textContent = '三个人里，谁在说谎？';
    sus.innerHTML = '';
    C.suspects.forEach((s) => {
      const d = document.createElement('div'); d.className = 'su'; d.dataset.id = s.id;
      d.innerHTML = '<div class="ph"></div><div class="nm"></div><div class="q"></div>';
      d.querySelector('.ph').style.backgroundImage = 'url(img/intro2.jpg)';
      d.querySelector('.ph').style.backgroundPosition = (s.crop * 50) + '% 38%';
      d.querySelector('.nm').innerHTML = '';
      d.querySelector('.nm').append(s.name, Object.assign(document.createElement('small'), { textContent: s.role }));
      d.querySelector('.q').textContent = '「' + s.says + '」';
      sus.appendChild(d);
    });
    clues.innerHTML = ''; clues.classList.remove('pick');
    C.items.forEach((it) => {
      const li = document.createElement('li'); li.dataset.id = it.id;
      li.append(Object.assign(document.createElement('em'), { textContent: '证明：' + it.proves }),
        Object.assign(document.createElement('b'), { textContent: it.name }), it.detail);
      clues.appendChild(li);
    });
    msg.textContent = '对照线索，找出和证据矛盾的那句话。';
    acc.textContent = '指认'; acc.disabled = true;
    show('s-deduce'); mark('deduce-start');
  }
  sus.addEventListener('pointerup', (e) => {
    const d = e.target.closest('.su'); if (!d || S.step !== 1) return;
    S.accused = d.dataset.id;
    sus.querySelectorAll('.su').forEach((x) => x.classList.toggle('sel', x === d));
    const s = C.suspects.find((x) => x.id === S.accused);
    acc.textContent = '指认 ' + s.name + ' 说谎'; acc.disabled = false;
  });
  clues.addEventListener('pointerup', (e) => {
    const li = e.target.closest('li'); if (!li || S.step !== 2) return;
    S.proof = li.dataset.id;
    clues.querySelectorAll('li').forEach((x) => x.classList.toggle('sel', x === li));
    acc.textContent = '出示：' + C.items.find((x) => x.id === S.proof).name; acc.disabled = false;
  });
  acc.addEventListener('click', async () => {
    if (S.step === 1 && S.accused) {
      mark('accuse', { id: S.accused });
      if (S.accused !== C.liar) return reveal(false);
      S.step = 2;
      const s = C.suspects.find((x) => x.id === C.liar);
      sus.querySelectorAll('.su').forEach((x) => x.classList.toggle('dim', x.dataset.id !== C.liar));
      $('#ded-q').textContent = '哪条线索拆穿了 ' + s.name + '？';
      msg.textContent = '她说「之后再没回来」。哪条证据说明她回来过？';
      clues.classList.add('pick'); acc.textContent = '选一条线索'; acc.disabled = true;
      return;
    }
    if (S.step === 2 && S.proof) {
      mark('proof', { id: S.proof });
      if (C.proof.includes(S.proof)) return reveal(true);
      S.proofMiss++;
      const li = clues.querySelector('[data-id="' + S.proof + '"]');
      li.classList.remove('no', 'sel'); void li.offsetWidth; li.classList.add('no');
      msg.innerHTML = '<b>KIRA：</b>'; msg.append(C.proofHint[S.proof] || '这条证明不了。');
      S.proof = null; acc.textContent = '选一条线索'; acc.disabled = true;
    }
  });

  // ---------- 揭晓 + 结算 ----------
  async function reveal(ok) {
    if (ok) await playStory([C.revealOk]);
    else await playStory([C.revealBad], (t) => t.replace('{why}', C.badWhy[S.accused]));
    result(ok);
  }
  function result(ok) {
    const t = elapsed();
    const st = ok ? Math.max(1, starsFor(t) - (S.proofMiss ? 1 : 0)) : 0;
    $('#res-tag').textContent = ok ? 'CASE CLOSED' : 'CASE OPEN';
    $('#res-h').textContent = ok ? '破案！' : '让她跑了';
    document.querySelectorAll('#res-stars i').forEach((el, k) => el.classList.toggle('off', k >= st));
    $('#r-time').textContent = t.toFixed(1) + ' 秒';
    $('#r-pen').textContent = '+' + S.pen + ' 秒';
    $('#r-hint').textContent = S.hintUsed + ' / ' + R.hints;
    $('#r-tip-row').style.display = ok ? '' : 'none';
    // 运气只影响奖励：保险柜里剩下的小费随机 20-100，不影响过关
    if (ok) $('#r-tip').textContent = '$' + (20 + 10 * Math.floor(Math.random() * 9));
    $('#res-p').textContent = ok
      ? (S.proofMiss ? '证据选错过一次，扣 1 星。' : '星级按找线索用时：≤' + R.stars[0] + ' 秒 3 星，≤' + R.stars[1] + ' 秒 2 星。')
      : '推理错了。线索都还在，重新推理就行。';
    $('#b-redo').style.display = ok ? 'none' : '';
    show('s-result'); mark('result', { ok, stars: st, time: t });
  }
  $('#b-redo').addEventListener('click', startDeduce);
  $('#b-again').addEventListener('click', begin);

  async function begin() {
    fresh(); $('#hint-n').textContent = S.hints;
    await playStory(C.intro);
    startFind();
  }
  $('#b-start').addEventListener('click', begin);

  // 自动测试用：物体中心的屏幕坐标
  window.__t = {
    // 测试用：把物体拖进可视区（只在看不到时才动），返回中心坐标
    focus(id) {
      const o = C.items.concat(C.decoys).find((x) => x.id === id);
      const cy = (o.y + o.h / 2) / 100 * scene.clientHeight + pan.y, vh = view.clientHeight;
      if (cy < 40 || cy > vh - 40) setPan(vh / 2 - (cy - pan.y));
      return this.center(id);
    },
    pan: () => ({ y: pan.y, min: pan.min }),
    center(id) {
      const o = C.items.concat(C.decoys).find((x) => x.id === id), r = scene.getBoundingClientRect();
      return { x: r.left + (o.x + o.w / 2) * r.width / 100, y: r.top + (o.y + o.h / 2) * r.height / 100 };
    },
    state: () => ({ cur, found: [...S.found], pen: S.pen, hints: S.hints, time: elapsed() })
  };
})();
