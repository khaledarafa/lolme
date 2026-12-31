// public/service-worker.js
const CACHE_NAME = "lolme-static-v2";

self.addEventListener("install", (event) => {
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((key) => key !== CACHE_NAME)
          .map((key) => caches.delete(key))
      )
    )
  );

  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  const req = event.request;

  if (req.method !== "GET") return;

  const url = new URL(req.url);

  // تجاهل الطلبات الخارجية وطلبات Firebase
  if (url.origin !== self.location.origin) return;

  // لا نستخدم الكاش في بيئة التطوير
  if (
    url.hostname === "localhost" ||
    url.hostname === "127.0.0.1"
  ) return;

  // HTML بدون كاش
  if (req.headers.get("accept")?.includes("text/html")) {
    event.respondWith(fetch(req));
    return;
  }

  // الملفات الثابتة فقط
  const isStatic = /\.(js|css|png|jpg|jpeg|webp|svg|woff2)$/i.test(url.pathname);

  if (!isStatic) return;

  event.respondWith(
    (async () => {
      const cached = await caches.match(req);

      try {
        const response = await fetch(req);

        if (response.ok) {
          const cache = await caches.open(CACHE_NAME);
          await cache.put(req, response.clone());
        }

        return response;
      } catch (error) {
        if (cached) return cached;

        throw error;
      }
    })()
  );
});
