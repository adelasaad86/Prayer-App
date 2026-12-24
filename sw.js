/* عامل الخدمة — التطبيق كله أوفلاين بعد أول فتحة بالنت.
   مهم: غيّر رقم CACHE مع كل تعديل في أي ملف، عشان التحديث يوصل كامل. */
const CACHE = 'salawat-v81';
const V = '?v=117';

/* الأساسي: لو ملف منه فشل، التثبيت يفشل ويتعاد في الفتحة الجاية */
const CORE = ['./', './index.html', './manifest.json', './icon-192.png', './icon-512.png', './apple-touch-icon.png']
  .concat(['cairo-arabic', 'cairo-latin', 'freeserif-avva-shenouda-400', 'ibm-plex-sans-arabic-400',
    'ibm-plex-sans-arabic-500', 'ibm-plex-sans-arabic-600', 'noto-naskh-arabic-400-700',
    'noto-sans-arabic-arabic-400-700', 'noto-sans-arabic-latin-400-700', 'notokufi-arabic',
    'scheherazade-new-arabic-400', 'scheherazade-new-latin-400'].map(f => './fonts/' + f + '.woff2'))
  .concat(['matins', 'vespers', 'zok', 'tasbeha', 'tasbeha-vespers', 'tasbeha-kiahk', 'tasbeha-doxology', 'pascha']
    .map(f => './' + f + '.json.gz' + V))
  .concat(['./liturgy.json.gz', './katameros.json.gz', './synaxarium-full.json.gz']);

/* الملفات الكبيرة: فشل واحد منها ما يوقفش التثبيت */
const EXTRA = ['./bible-ot.json', './bible-nt.json', './search-index.json.gz', './tamagid.json.gz',
  './luke.json.gz' + V, './xref-ot.json.gz' + V, './xref-nt.json.gz' + V];

const fresh = u => new Request(u, { cache: 'reload' });

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(async c => {
    await c.addAll(CORE.map(fresh));
    await Promise.all(EXTRA.map(u => c.add(fresh(u)).catch(() => {})));
    await self.skipWaiting();
  }));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith('salawat-') && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

/* من الكاش فورًا (حتى لو النت ضعيف)، ولو مش موجود من الشبكة ويتحفظ */
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  e.respondWith(caches.open(CACHE).then(async c => {
    const hit = await c.match(req.mode === 'navigate' ? './index.html' : req);
    if (hit) return hit;
    try {
      const res = await fetch(req);
      if (res.ok) c.put(req, res.clone()).catch(() => {});
      return res;
    } catch (err) {
      /* نفس الملف برقم إصدار مختلف أحسن من لا شيء */
      const old = await c.match(req, { ignoreSearch: true });
      if (old) return old;
      throw err;
    }
  }));
});
