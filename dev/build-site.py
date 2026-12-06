# dev/planner.html → docs/ (배포 폴더) (GitHub Pages용: 앱 아이콘, 매니페스트, 오프라인 지원 추가)
import json, re, hashlib
from PIL import Image, ImageDraw
src = open('dev/planner.html', encoding='utf-8').read()
ver = hashlib.md5(src.encode()).hexdigest()[:8]
head = ('<link rel="manifest" href="manifest.webmanifest">'
        '<link rel="icon" href="icon-192.png">'
        '<link rel="apple-touch-icon" href="icon-180.png">\n')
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
            {"src": "icon-512.png", "sizes": "512x512", "type": "image/png", "purpose": "maskable"}]
}, ensure_ascii=False, indent=1))
open('docs/'+'sw.js', 'w', encoding='utf-8').write(f"""// 화면(index.html)은 인터넷이 되면 항상 최신 버전을 받아 보여주고, 안 되면 저장해 둔 걸 보여줌
// 아이콘 같은 나머지 파일은 저장본을 먼저 쓰고 뒤에서 갱신
const C = 'planner-{ver}', FILES = ['./', 'index.html', 'manifest.webmanifest', 'icon-180.png', 'icon-192.png', 'icon-512.png'];
self.addEventListener('install', e => {{ e.waitUntil(caches.open(C).then(c => c.addAll(FILES))); self.skipWaiting(); }});
self.addEventListener('activate', e => {{ e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== C).map(k => caches.delete(k))))); self.clients.claim(); }});
self.addEventListener('fetch', e => {{
  if (e.request.method !== 'GET') return;
  if (new URL(e.request.url).pathname.indexOf('/beta/') >= 0) return; // 베타 페이지는 건드리지 않음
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
def icon(n):
    S = 4; s = n * S / 180; im = Image.new('RGB', (n * S, n * S), '#5b9bf0'); d = ImageDraw.Draw(im)
    d.ellipse([(90 - 56) * s, (90 - 56) * s, (90 + 56) * s, (90 + 56) * s], fill='white')
    pts = [(64 * s, 92 * s), (82 * s, 110 * s), (118 * s, 70 * s)]; w = int(14 * s)
    d.line(pts, fill='#5b9bf0', width=w, joint='curve')
    for x, y in (pts[0], pts[2]): d.ellipse([x - w / 2, y - w / 2, x + w / 2, y + w / 2], fill='#5b9bf0')
    im.resize((n, n), Image.LANCZOS).save(f'docs/icon-{n}.png')
for n in (180, 192, 512): icon(n)
print('사이트 파일 생성 완료, 버전', ver)
