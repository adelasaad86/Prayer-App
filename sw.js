/* عامل الخدمة — أوفلاين للتطبيق كله.
   الملف كله (HTML + خطوط base64) جوه index.html، فكاش الصفحة وحدها كفاية.
   الاستراتيجية: الشبكة الأول للصفحة (عشان أي تحديث يوصل)، والكاش بديل أوفلاين. */
const CACHE = 'salawat-v80';
const SHELL = ['./', './index.html', './manifest.json', './icon-192.png', './icon-512.png',
  './apple-touch-icon.png', './zok.json.gz?v=117', './tasbeha.json.gz?v=117', './tasbeha-vespers.json.gz?v=117', './tasbeha-kiahk.json.gz?v=117', './tasbeha-doxology.json.gz?v=117', './pascha.json.gz?v=117'];

self.addEventListener('install', function (e) {
  e.waitUntil(
    caches.open(CACHE).then(function (c) {
      return Promise.all(SHELL.map(function (u) {
        return c.add(new Request(u, { cache: 'reload' })).catch(function () {});
      }));
    }).then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener('activate', function (e) {
  e.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); }));
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener('fetch', function (e) {
  const req = e.request;
  if (req.method !== 'GET') return;
  if (req.mode === 'navigate') {
    e.respondWith(
      fetch(req).then(function (res) {
        const copy = res.clone();
        caches.open(CACHE).then(function (c) { c.put('./index.html', copy); }).catch(function () {});
        return res;
      }).catch(function () {
        return caches.match('./index.html').then(function (hit) { return hit || caches.match('./'); });
      })
    );
    return;
  }
  /* ملفات البيانات (json / json.gz) من الشبكة الأول عشان أي تحديث يوصل،
     والكاش بديل أوفلاين. الخطوط والأيقونات بتفضل من الكاش. */
  const isData = /\.json(\.gz)?($|\?)/.test(req.url);
  if (isData) {
    e.respondWith(
      fetch(req).then(function (res) {
        const copy = res.clone();
        caches.open(CACHE).then(function (c) { c.put(req, copy); }).catch(function () {});
        return res;
      }).catch(function () { return caches.match(req); })
    );
    return;
  }
  e.respondWith(
    caches.match(req).then(function (hit) {
      return hit || fetch(req).then(function (res) {
        const copy = res.clone();
        caches.open(CACHE).then(function (c) { c.put(req, copy); }).catch(function () {});
        return res;
      });
    })
  );
});
