// 화면(index.html)은 인터넷이 되면 항상 최신 버전을 받아 보여주고, 안 되면 저장해 둔 걸 보여줌
// 아이콘 같은 나머지 파일은 저장본을 먼저 쓰고 뒤에서 갱신
const C = 'planner-c04cb27a', FILES = ['./', 'index.html', 'manifest.webmanifest', 'icon-180.png', 'icon-192.png', 'icon-512.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(C).then(c => c.addAll(FILES))); self.skipWaiting(); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== C).map(k => caches.delete(k))))); self.clients.claim(); });
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  if (new URL(e.request.url).pathname.indexOf('/beta/') >= 0) return; // 베타 페이지는 건드리지 않음
  if (e.request.mode === 'navigate') {
    e.respondWith(caches.open(C).then(c => {
      const net = fetch(e.request, { cache: 'no-cache' }).then(r => { if (r.ok) c.put('index.html', r.clone()); return r; });
      const slow = new Promise(ok => setTimeout(ok, 4000)).then(() => c.match('index.html'));
      return Promise.race([net.catch(() => c.match('index.html')), slow.then(h => h || net)]);
    }));
    return;
  }
  e.respondWith(caches.open(C).then(c => c.match(e.request, { ignoreSearch: true }).then(hit => {
    const net = fetch(e.request).then(r => { if (r.ok) c.put(e.request, r.clone()); return r; }).catch(() => hit);
    return hit || net;
  })));
});
