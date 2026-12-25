const CACHE_NAME = 'koneobi-lab-v11';
const ASSETS = [
  './',
  './index.html',
  './manifest.webmanifest',
  './icon-192.png',
  './icon-512.png',
  './apple-touch-icon.png'
];

/* 설치: 새 버전을 캐시할 때 브라우저 캐시를 쓰지 않고(no-store) 서버에서 바로 받아요.
   하나라도 실패해도 설치는 계속하고, 끝나면 기다리지 않고 새 서비스워커로 넘어가요. */
self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => Promise.all(ASSETS.map(url =>
        fetch(url, { cache: 'no-store' })
          .then(res => { if (res && res.status === 200) return cache.put(url, res); })
          .catch(() => {})
      )))
      .then(() => self.skipWaiting())
  );
});

/* 활성화: 이 버전이 아닌 예전 캐시(v1, v2 …)는 모두 지우고 바로 화면을 맡아요. */
self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE_NAME).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

function isHTMLRequest(request, url) {
  return request.mode === 'navigate' ||
    url.pathname === '/' ||
    url.pathname.endsWith('/index.html');
}

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return; /* 바깥 자원(글꼴·분석)은 그대로 지나가게 */

  /* 화면(index.html)은 늘 네트워크를 먼저 봐요. 새 버전이 있으면 그것을 보여 주고 캐시에도 넣어요.
     네트워크가 안 되면(오프라인) 캐시에 있는 화면으로 열어요. */
  if (isHTMLRequest(request, url)) {
    event.respondWith(
      fetch(request, { cache: 'no-cache' })
        .then(res => {
          if (res && res.status === 200) {
            const copy = res.clone();
            caches.open(CACHE_NAME).then(cache => cache.put(request, copy)).catch(() => {});
          }
          return res;
        })
        .catch(() => caches.match(request)
          .then(hit => hit || caches.match('./index.html') || caches.match('./')))
    );
    return;
  }

  /* 아이콘·매니페스트 같은 정적 자원은 캐시를 먼저 주고 뒤에서 갱신해요. */
  event.respondWith(
    caches.match(request).then(cached => {
      const network = fetch(request).then(res => {
        if (res && res.status === 200 && res.type === 'basic') {
          const copy = res.clone();
          caches.open(CACHE_NAME).then(cache => cache.put(request, copy)).catch(() => {});
        }
        return res;
      }).catch(() => cached);
      return cached || network;
    })
  );
});
