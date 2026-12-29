/*
 * Math Mastery offline service worker.
 * The Vite build replaces the marker below with the real list of built files
 * (JS, CSS, KaTeX, fonts, SVG, icons, manifest) and a content hash version.
 * All paths are relative to the service worker scope, so the same file works at
 * https://<user>.github.io/Math/ and at the site root.
 */
const BUILD = /*__PRECACHE__*/{ version: 'dev', assets: ['./'] };
const CACHE = `math-mastery-${BUILD.version}`;

const resolve = (path) => new URL(path, self.registration.scope).href;

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) => cache.addAll(BUILD.assets.map(resolve)))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key.startsWith('math-mastery-') && key !== CACHE)
            .map((key) => caches.delete(key)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  event.respondWith(
    (async () => {
      const cache = await caches.open(CACHE);
      // ignoreVary: static hosts may add a Vary header that differs between
      // the precache fetch and a module-script request.
      const match = { ignoreSearch: true, ignoreVary: true };
      const cached = await cache.match(request, match);
      if (cached) return cached;

      if (request.mode === 'navigate') {
        const shell = (await cache.match(resolve('./index.html'), match)) || (await cache.match(resolve('./'), match));
        if (shell) return shell;
      }

      try {
        const response = await fetch(request);
        if (response && response.ok && response.type === 'basic') {
          cache.put(request, response.clone()).catch(() => undefined);
        }
        return response;
      } catch (error) {
        // Only navigation requests may fall back to the HTML shell. Returning
        // HTML for a script or style request would break MIME type checks.
        if (request.mode === 'navigate') {
          const fallback = await cache.match(resolve('./index.html'), match);
          if (fallback) return fallback;
        }
        throw error;
      }
    })(),
  );
});
