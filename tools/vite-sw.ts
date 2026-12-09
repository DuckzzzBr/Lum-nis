/**
 * Vite plugin that emits dist/sw.js: a small offline service worker (no dependency).
 * It precaches every file of the build (hashed names, so a new build = a new cache) and
 * serves them cache-first; page navigations are network-first with the cached page as
 * the offline fallback. Old caches are deleted when a new version activates.
 */
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import type { Plugin } from 'vite';

const swSource = (version: string, files: string[]) => `/* Lumínis service worker, generated at build time. */
const CACHE = 'luminis-${version}';
const PRECACHE = ${JSON.stringify(['./', ...files])};

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(PRECACHE)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('luminis-') && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  if (req.mode === 'navigate') {
    e.respondWith(
      fetch(req)
        .then((res) => {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put('./', copy));
          return res;
        })
        .catch(() => caches.match('./', { ignoreVary: true })),
    );
    return;
  }
  // ignoreVary: hosts send 'Vary: Origin', and module scripts (crossorigin) carry an Origin
  // header the precache requests did not; hashed files never vary, so match by URL alone.
  e.respondWith(caches.match(req, { ignoreVary: true }).then((hit) => hit || fetch(req)));
});
`;

export function serviceWorker(): Plugin {
  let outDir = 'dist';
  return {
    name: 'luminis-service-worker',
    apply: 'build',
    configResolved(c) {
      outDir = c.build.outDir;
    },
    // Runs after everything (including public/) is written, so the file list is complete.
    closeBundle() {
      const files: string[] = [];
      const walk = (dir: string) => {
        for (const f of readdirSync(dir)) {
          const p = join(dir, f);
          if (statSync(p).isDirectory()) walk(p);
          // .woff is only a fallback for browsers without woff2 (they fetch it on demand).
          else if (!f.endsWith('.map') && !f.endsWith('.woff') && f !== 'sw.js')
            files.push(relative(outDir, p).replaceAll('\\', '/'));
        }
      };
      walk(outDir);
      files.sort();
      // Version from file contents: index.html keeps its name between builds.
      const hash = createHash('sha256');
      for (const f of files) hash.update(f).update(readFileSync(join(outDir, f)));
      const version = hash.digest('hex').slice(0, 12);
      writeFileSync(
        join(outDir, 'sw.js'),
        swSource(
          version,
          files.map((f) => `./${f}`),
        ),
      );
    },
  };
}
