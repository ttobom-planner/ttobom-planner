# dev/planner.html → docs/ (배포 폴더) (GitHub Pages용: 앱 아이콘, 매니페스트, 오프라인 지원 추가)
import json, re, hashlib
from PIL import Image, ImageDraw
src = open('dev/planner.html', encoding='utf-8').read()
ver = hashlib.md5(src.encode() + open('dev/icon-src.png', 'rb').read() + open('dev/icon-maskable-src.png', 'rb').read()).hexdigest()[:8]  # 로고가 바뀌어도 새 버전으로
head = ('<link rel="manifest" href="manifest.webmanifest">'
        f'<link rel="icon" href="icon-192.png?v={ver}">'
        f'<link rel="apple-touch-icon" href="icon-180.png?v={ver}">\n')
reg = ("<script>if('serviceWorker' in navigator&&location.protocol==='https:')"
       "navigator.serviceWorker.register('sw.js').catch(function(){})</script>")
html = src.replace('<style>', head + '<style>', 1).replace('</body>', reg + '</body>', 1)
open('docs/'+'index.html', 'w', encoding='utf-8').write(html)
open('docs/'+'manifest.webmanifest', 'w', encoding='utf-8').write(json.dumps({
  "name": "또봄 - 회독 플래너", "short_name": "또봄", "lang": "ko",
  "start_url": "./", "scope": "./", "display": "standalone",
  "background_color": "#f5f5f7", "theme_color": "#f5f5f7",
  "icons": [{"src": "icon-192.png", "sizes": "192x192", "type": "image/png"},
            {"src": "icon-512.png", "sizes": "512x512", "type": "image/png"},
            {"src": "icon-maskable.png", "sizes": "512x512", "type": "image/png", "purpose": "maskable"}]
}, ensure_ascii=False, indent=1))
open('docs/'+'sw.js', 'w', encoding='utf-8').write(f"""// 화면(index.html)은 인터넷이 되면 항상 최신 버전을 받아 보여주고, 안 되면 저장해 둔 걸 보여줌
// 아이콘 같은 나머지 파일은 저장본을 먼저 쓰고 뒤에서 갱신
const C = 'planner-{ver}', FILES = ['./', 'index.html', 'manifest.webmanifest', 'icon-180.png', 'icon-192.png', 'icon-512.png', 'icon-maskable.png'];
self.addEventListener('install', e => {{ e.waitUntil(caches.open(C).then(c => c.addAll(FILES))); self.skipWaiting(); }});
self.addEventListener('activate', e => {{ e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== C).map(k => caches.delete(k))))); self.clients.claim(); }});
self.addEventListener('fetch', e => {{
  if (e.request.method !== 'GET') return;
  if (e.request.mode === 'navigate') {{
    e.respondWith(caches.open(C).then(c => {{
      const net = fetch(e.request, {{ cache: 'no-cache' }}).then(r => {{ if (r.ok) c.put('index.html', r.clone()); return r; }});
      const slow = new Promise(ok => setTimeout(ok, 4000)).then(() => c.match('index.html'));
      return Promise.race([net.catch(() => c.match('index.html')), slow.then(h => h || net)]);
    }}));
    return;
  }}
  e.respondWith(caches.open(C).then(c => c.match(e.request, {{ ignoreSearch: true }}).then(hit => {{
    const net = fetch(e.request).then(r => {{ if (r.ok) c.put(e.request, r.clone()); return r; }}).catch(() => hit);
    return hit || net;
  }})));
}});
""")
def icon(n, src='dev/icon-src.png', out=None):
    # 로고 원본(dev/icon-src.png)을 크기별로 줄여 저장
    Image.open(src).convert('RGB').resize((n, n), Image.LANCZOS).save(out or f'docs/icon-{n}.png')
for n in (180, 192, 512): icon(n)
icon(512, 'dev/icon-maskable-src.png', 'docs/icon-maskable.png')
print('사이트 파일 생성 완료, 버전', ver)
