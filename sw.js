/* سرویس‌ورکر: اجرای بی‌اینترنت و دریافت عکس از منوی «اشتراک‌گذاری» گوشی */
const VERSION = 'monshi-flat-v1.0.0';
const SHELL = ['./', 'index.html', 'manifest.webmanifest', 'icon.svg', 'icon-192.png', 'icon-512.png'];

self.addEventListener('install', e => { e.waitUntil(caches.open(VERSION).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== VERSION && k !== 'monshi-share' && k !== 'monshi-cdn').map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  // دریافت فایل از اشتراک‌گذاری
  if (e.request.method === 'POST' && url.pathname.endsWith('/share')) {
    e.respondWith((async () => {
      const form = await e.request.formData();
      const cache = await caches.open('monshi-share');
      let i = 0;
      for (const f of form.getAll('files')) await cache.put(`/shared/${Date.now()}-${i++}`, new Response(f));
      return Response.redirect('./?share=1#/legal', 303);
    })());
    return;
  }
  if (e.request.method !== 'GET') return;
  // API‌ها هرگز کش نمی‌شوند
  if (/googleapis\.com|anthropic\.com|accounts\.google\.com/.test(url.host)) return;
  // کتابخانه‌های CDN (قلم و OCR): کش برای استفاده‌ی بی‌اینترنت
  if (/cdn\.jsdelivr\.net/.test(url.host)) {
    e.respondWith(caches.open('monshi-cdn').then(async c => (await c.match(e.request)) || fetch(e.request).then(r => { if (r.ok) c.put(e.request, r.clone()); return r; })));
    return;
  }
  if (url.origin === location.origin) {
    // ابتدا شبکه برای دریافت نسخه‌ی تازه، و اگر نبود از کش
    e.respondWith(fetch(e.request).then(r => { const copy = r.clone(); caches.open(VERSION).then(c => c.put(e.request, copy)); return r; }).catch(() => caches.match(e.request).then(r => r || caches.match('index.html'))));
  }
});
