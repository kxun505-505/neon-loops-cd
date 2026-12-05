/*
 * 离线缓存（12-02 用户：「加上断网也能看的手机缓存」）
 * - 安装时：先存好能打开游戏的文件（页面、代码、样式、字体、图标、陪玩立绘）。
 * - 玩的时候：剧情图、缩略图、视频封面第一次下载就存进手机；之后断网也能看。
 * - 剧情视频：主页面开局预读时发消息过来，整段下载存好；播放时 Safari 要的“分段”从存好的文件里切出来给它。
 * - 页面和代码：先上网拿最新的，拿不到才用存的（不会卡在旧版本）。
 * - 换版本：tools/stamp.sh 改下面的 V，旧版本的“游戏文件”缓存会被清掉；剧情素材缓存保留（文件名不变，内容不变）。
 */
const V = '12050843';
const SHELL = 'nh-shell-' + V, MEDIA = 'nh-media-v1';
const CORE = ['./', 'index.html', 'style.css', 'src/i18n.js', 'src/haptics.js', 'src/core.js', 'src/layout.js', 'src/levels.js', 'src/chapters.js', 'src/storylayout.js', 'src/storypos.js',
  'src/audio.js', 'src/heist-audio.js', 'src/bg.js', 'src/store.js', 'src/main.js', 'assets/fonts/anton.woff2', 'favicon-32.png', 'icons/kira-180.png',
  ...['idle', 'blink', 'happy', 'smirk', 'surprised', 'excited', 'pout', 'thinking', 'wink'].flatMap((e) => ['assets/ch1/girl/' + e + '.webp', 'assets/ch2/girl/' + e + '.webp'])];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(SHELL).then((c) => Promise.all(CORE.map((u) => c.add(new Request(u, { cache: 'reload' })).catch(() => {})))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith('nh-shell-') && k !== SHELL).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});

// 主页面要求整段存下某个视频
self.addEventListener('message', (e) => {
  const d = e.data || {};
  if (d.type !== 'cache') return;
  e.waitUntil(caches.open(MEDIA).then((c) => Promise.all((d.urls || []).map(async (u) => {
    const key = new URL(u, self.registration.scope).href;
    if (await c.match(key)) return;
    try { const r = await fetch(key); if (r.ok && r.status === 200) await c.put(key, r); } catch (err) { /* 断网，下次再说 */ }
  }))));
});

const isMedia = (url) => /\/assets\/.+\.(webp|jpg|jpeg|png|mp4)$/.test(url.pathname);
const noQuery = (url) => url.origin + url.pathname;

// 视频：从存好的整段文件里切出 Range 要的那一段
async function rangeFrom(resp, range) {
  const buf = await resp.arrayBuffer(), size = buf.byteLength;
  const m = /bytes=(\d*)-(\d*)/.exec(range || '');
  let a = m && m[1] ? +m[1] : 0, b = m && m[2] ? +m[2] : size - 1;
  if (m && !m[1] && m[2]) { a = size - +m[2]; b = size - 1; }
  b = Math.min(b, size - 1);
  return new Response(buf.slice(a, b + 1), { status: 206, statusText: 'Partial Content',
    headers: { 'Content-Type': resp.headers.get('Content-Type') || 'video/mp4', 'Content-Range': 'bytes ' + a + '-' + b + '/' + size, 'Content-Length': String(b - a + 1), 'Accept-Ranges': 'bytes' } });
}

self.addEventListener('fetch', (e) => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== location.origin || !url.pathname.startsWith(new URL(self.registration.scope).pathname)) return;

  if (isMedia(url)) {
    const key = noQuery(url);
    e.respondWith((async () => {
      const c = await caches.open(MEDIA), hit = (await c.match(key)) || (await caches.match(key, { ignoreSearch: true }));
      const range = req.headers.get('range');
      if (hit) return range ? rangeFrom(hit, range) : hit;
      if (range) return fetch(req); // 视频没存过：照常分段下载（开局预读会另外整段存）
      try {
        const r = await fetch(req);
        if (r.ok && r.status === 200) c.put(key, r.clone());
        return r;
      } catch (err) { return Response.error(); }
    })());
    return;
  }

  // 页面、代码、样式、字体：先上网拿最新，失败才用存的
  e.respondWith((async () => {
    try {
      const r = await fetch(req);
      if (r.ok) { const c = await caches.open(SHELL); c.put(noQuery(url), r.clone()); }
      return r;
    } catch (err) {
      return (await caches.match(noQuery(url))) || (await caches.match(req, { ignoreSearch: true })) ||
        (req.mode === 'navigate' ? (await caches.match(new URL('index.html', self.registration.scope).href)) : undefined) || Response.error();
    }
  })());
});
