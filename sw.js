/* KbizLab service worker — build.py가 생성합니다. 직접 수정하지 마세요. */
const VERSION = '20261205a';
const CACHE = 'kbz-' + VERSION;
const SHELL = [
  "/",
  "/index.html",
  "/books.html",
  "/education.html",
  "/privacy.html",
  "/members/",
  "/manifest.webmanifest",
  "/assets/css/style.css?v=20261205a",
  "/assets/js/main.js?v=20261205a",
  "/assets/js/pwa.js?v=20261205a",
  "/assets/icons/icon-192.png",
  "/assets/icons/icon-512.png",
  "/assets/images/kbizlab-logo-light.png"
];

self.addEventListener('install', function (event) {
  event.waitUntil(
    caches.open(CACHE).then(function (cache) {
      return Promise.all(SHELL.map(function (url) {
        return cache.add(new Request(url, { cache: 'reload' })).catch(function () {});
      }));
    }).then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener('activate', function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.map(function (k) {
        return k === CACHE ? null : caches.delete(k);
      }));
    }).then(function () { return self.clients.claim(); })
  );
});

function bypass(url, request) {
  if (request.headers.has('range')) return true;              // 영상 탐색(Range) 요청
  if (url.pathname.indexOf('/assets/video/') === 0) return true;
  var ext = url.pathname.toLowerCase();
  return ['.mp4', '.webm', '.mov', '.m4v'].some(function (e) { return ext.slice(-e.length) === e; });
}

self.addEventListener('fetch', function (event) {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;           // 외부 폰트·CDN은 브라우저에 맡깁니다
  if (bypass(url, request)) return;
  event.respondWith(networkFirst(request, url));
});

async function networkFirst(request, url) {
  const cache = await caches.open(CACHE);
  try {
    const response = await fetch(request);
    if (response && response.ok && response.type === 'basic') {
      cache.put(request, response.clone());
    }
    return response;
  } catch (error) {
    const hit = await cache.match(request, { ignoreSearch: true });
    if (hit) return hit;
    if (request.mode === 'navigate' || request.destination === 'document') {
      const shell = (await cache.match('/index.html')) || (await cache.match('/'));
      if (shell) return shell;
    }
    throw error;
  }
}
