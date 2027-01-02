/* 커너비 Lab 서비스워커. tools/v91/web.pl이 만들어요(직접 고치지 않아요).
   한 번 연 앱을 인터넷 없이도 열리게 파일을 저장해 둬요. 파일 이름에 내용 표시가 붙어 있어서, 내용이 바뀌면 이름도 바뀌어요 */
const B = '96-21afe2693f', CACHE = 'koneobi-lab-' + B, FILES = ['./', './a/app.fb079c1219.css', './a/nd.4e430b9d91.js', './a/app.29159afbea.js', './a/pic.0d35578458.js', './manifest.webmanifest', './apple-touch-icon.png', './icon-192.png', './icon-512.png'];
const KIND = {js:/javascript/, css:/text\/css/};

/* 설치: 새 버전의 파일을 모두 받은 다음에만 바꿔요. 하나라도 못 받으면 예전 버전을 그대로 써요 */
self.addEventListener('install', e => e.waitUntil((async () => {
  const C = await caches.open(CACHE);
  await Promise.all(FILES.map(async f => {
    /* 이름이 같으면 내용도 같아요. 예전 버전이 저장해 둔 것이 있으면 다시 받지 않아요 */
    if(f.startsWith("./a/")){ const h = await caches.match(f); if(h) return C.put(f, h); }
    const r = await fetch(f, f === './' ? {cache:'no-store'} : undefined), k = KIND[f.split('.').pop()];
    if(!r.ok || r.redirected || k && !k.test(r.headers.get('content-type') || '')) throw new Error('받지 못함: ' + f);
    await C.put(f, r);
  }));
  await self.skipWaiting();
})()));

/* 시작: 예전 버전의 저장본을 지우고 화면을 바로 맡아요 */
self.addEventListener('activate', e => e.waitUntil((async () => {
  for(const k of await caches.keys()) if(k.startsWith('koneobi-lab-') && k !== CACHE) await caches.delete(k);
  await self.clients.claim();
})()));

/* 화면이 물으면 몇 번째 빌드인지 알려 줘요 */
self.addEventListener('message', e => { if(e.data === 'b' && e.source) e.source.postMessage({b:B}); });

const wait = (p, ms) => new Promise((ok, no) => { const t = setTimeout(() => no(new Error('늦음')), ms); p.then(v => { clearTimeout(t); ok(v); }, x => { clearTimeout(t); no(x); }); });
self.addEventListener('fetch', e => {
  const q = e.request; if(q.method !== 'GET') return;
  const u = new URL(q.url); if(u.origin !== self.location.origin) return; /* 글꼴, 통계, AI 조교는 그대로 지나가요 */
  const home = new URL('./', self.registration.scope).pathname;
  /* 첫 화면은 늘 새것을 먼저 받아요. 4초가 지나거나 인터넷이 없으면 저장해 둔 것을 열어요 */
  if(u.pathname === home || u.pathname === home + 'index.html'){
    e.respondWith((async () => { const C = await caches.open(CACHE), hit = await C.match('./'), net = fetch(q, {cache:'no-cache'}); if(!hit) return net; try{ const r = await wait(net, 4000); return r.status >= 500 ? hit : r; }catch(_){ return hit; } })());
    return;
  }
  /* 나머지는 저장해 둔 것이 있으면 바로 주고, 없으면 받아요 */
  e.respondWith((async () => { const C = await caches.open(CACHE); return await C.match(q) || fetch(q); })());
});
