// The offline copy of the app (service worker, registered by js/sw-register.js).
//
// The app is ~800 small files (ES modules, no build step). Without this, the
// browser asks the server again for every one of them once its 10-minute
// HTTP cache runs out. Here every file is kept in Cache Storage and the app
// always starts from that copy, at once and offline too.
//
// Updates: at most every CHECK_EVERY, on opening the page, the worker asks
// the server for each file with its ETag (If-None-Match). An unchanged file
// costs a « 304 Not Modified » and no download. If anything changed, the
// new files go into a new cache, and only once all of them are in does the
// app switch to it: a page never mixes files of two versions. The open
// page keeps the version it started with; it is told an update is ready
// (« hopingo-updated »), and the next load uses the new one.
//
// The list of files is found by reading the app itself: the links of
// index.html, then every import of every module, plus whatever was already
// in the cache (a module loaded by a computed import(`…`)). So a new file is
// picked up with no list to keep by hand.
//
// To switch it off on a device: open the page with ?nosw.

const META = 'hopingo-meta';
const PREFIX = 'hopingo-files-';
const ROOT = new URL('./', self.location).href;
const INDEX = `${ROOT}index.html`;
const CHECK_EVERY = 5 * 60 * 1000;
const PARALLEL = 8;

let current = null; // name of the cache in use
const byClient = new Map(); // page → the cache it started with
let checking = null;

// When the server was last asked, kept in META: the browser stops an idle
// worker after a few seconds, and a restart must not mean a new check.
async function lastCheck() {
  const r = await (await caches.open(META)).match('checked');
  return r ? Number(await r.text()) : 0;
}
async function setLastCheck() {
  await (await caches.open(META)).put('checked', new Response(String(Date.now())));
}

async function getCurrent() {
  if (current) return current;
  const r = await (await caches.open(META)).match('current');
  current = r ? await r.text() : null;
  if (current && !(await caches.has(current))) current = null;
  return current;
}
async function setCurrent(name) {
  await (await caches.open(META)).put('current', new Response(name));
  current = name;
}

// ---------- the files of the app ----------

const KEEP = /\.(m?js|css|html|json|svg|png|jpe?g|webp|gif|ico|woff2?|ttf|wasm|txt|webmanifest)$/i;

// The files a text refers to, as absolute URLs under ROOT.
function refs(url, text) {
  const out = new Set();
  const add = (s) => {
    if (!s || /^(data:|blob:|#)/.test(s)) return;
    let u;
    try { u = new URL(s, url); } catch { return; }
    u.hash = '';
    if (u.href.startsWith(ROOT) && KEEP.test(u.pathname)) out.add(u.href);
  };
  const path = new URL(url).pathname;
  const scan = (re) => { for (const m of text.matchAll(re)) add(m[1]); };
  if (/\.m?js$/.test(path)) {
    scan(/\bfrom\s*['"]([^'"\n]+)['"]/g); // import … from '…', export … from '…'
    scan(/\bimport\s*\(?\s*['"]([^'"\n]+)['"]/g); // import '…', import('…')
  } else if (/\.css$/.test(path)) {
    scan(/url\(\s*['"]?([^'")\s]+)['"]?\s*\)/g);
    scan(/@import\s+['"]([^'"]+)['"]/g);
  } else {
    scan(/\b(?:href|src)\s*=\s*["']([^"']+)["']/g);
  }
  return out;
}

const sameBytes = (a, b) => {
  if (a.byteLength !== b.byteLength) return false;
  const x = new Uint8Array(a); const y = new Uint8Array(b);
  for (let i = 0; i < x.length; i++) if (x[i] !== y[i]) return false;
  return true;
};

// Fills the cache `name` with every file of the app. fresh: ask the server
// (conditional requests against the cache in use); otherwise take what the
// browser already has. → true if some file differs from the cache in use.
// Throws when the server cannot be reached: nothing is switched then.
async function build(name, { fresh }) {
  const oldName = await getCurrent();
  const old = oldName ? await caches.open(oldName) : null;
  const dest = await caches.open(name);
  const seen = new Set();
  const queue = [INDEX];
  if (old) for (const req of await old.keys()) queue.push(req.url);
  let changed = !old;

  const one = async (url) => {
    const prev = old ? await old.match(url) : undefined;
    let res;
    if (fresh) {
      const headers = {};
      const etag = prev?.headers.get('ETag');
      const mod = prev?.headers.get('Last-Modified');
      if (etag) headers['If-None-Match'] = etag;
      else if (mod) headers['If-Modified-Since'] = mod;
      res = await fetch(url, { cache: 'no-store', headers });
      if (res.status === 304 && prev) res = prev;
    } else {
      res = prev || await fetch(url);
    }
    if (!res.ok) { // a removed file, or a path seen in a comment
      if (prev) changed = true;
      return;
    }
    if (res !== prev && !changed) {
      if (!prev || !sameBytes(await res.clone().arrayBuffer(), await prev.clone().arrayBuffer())) changed = true;
    }
    await dest.put(url, res.clone());
    const path = new URL(url).pathname;
    if (/\.(m?js|css|html)$/.test(path) || path.endsWith('/')) {
      for (const u of refs(url, await res.clone().text())) if (!seen.has(u)) { seen.add(u); queue.push(u); }
    }
  };

  queue.splice(0, queue.length, ...new Set(queue));
  for (const u of queue) seen.add(u);
  let active = 0;
  const worker = async () => {
    for (;;) {
      if (queue.length) {
        active++;
        try { await one(queue.shift()); } finally { active--; }
      } else if (active) {
        await new Promise((r) => { setTimeout(r, 20); }); // another file may still add imports
      } else return;
    }
  };
  await Promise.all(Array.from({ length: PARALLEL }, worker));
  return changed;
}

// Deletes the caches no open page uses any more.
async function prune() {
  const alive = new Set((await self.clients.matchAll({ includeUncontrolled: true })).map((c) => c.id));
  for (const id of [...byClient.keys()]) if (!alive.has(id)) byClient.delete(id);
  const used = new Set([current, ...byClient.values()]);
  for (const k of await caches.keys()) if (k.startsWith(PREFIX) && !used.has(k)) await caches.delete(k);
}

// Downloads the files that changed on the server, then switches to them.
function check() {
  if (checking) return checking;
  checking = (async () => {
    const name = PREFIX + Date.now();
    try {
      await setLastCheck();
      await prune();
      if (!(await build(name, { fresh: true }))) { await caches.delete(name); return; }
      await setCurrent(name);
      for (const c of await self.clients.matchAll()) c.postMessage({ type: 'hopingo-updated' });
      await prune();
    } catch {
      await caches.delete(name); // offline, or the server failed: try again later
    }
  })().finally(() => { checking = null; });
  return checking;
}

// ---------- life cycle ----------

self.addEventListener('install', () => self.skipWaiting());

self.addEventListener('activate', (e) => e.waitUntil((async () => {
  await self.clients.claim();
  if (await getCurrent()) return;
  // First visit: the page has just loaded every file, so the browser's own
  // cache holds them; copy them over without downloading them again.
  const name = PREFIX + Date.now();
  try {
    await build(name, { fresh: false });
    await setCurrent(name);
    await setLastCheck();
  } catch {
    await caches.delete(name);
  }
})()));

self.addEventListener('message', (e) => {
  if (e.data?.type === 'hopingo-check') e.waitUntil(check());
});

// ---------- serving ----------

// A cached file, told to the browser as not to keep: otherwise the page
// reuses its in-memory copy of a module after an update, without asking.
async function fromCache(res) {
  const headers = new Headers(res.headers);
  headers.set('Cache-Control', 'no-cache');
  return new Response(await res.blob(), { status: res.status, statusText: res.statusText, headers });
}

async function openPage(e) {
  const name = await getCurrent();
  if (!name) return fetch(e.request);
  if (e.resultingClientId) byClient.set(e.resultingClientId, name);
  const hit = await (await caches.open(name)).match(INDEX);
  return hit ? fromCache(hit) : fetch(e.request);
}

async function serve(e) {
  const name = byClient.get(e.clientId) || await getCurrent();
  if (!name) return fetch(e.request);
  const cache = await caches.open(name);
  const hit = await cache.match(e.request);
  if (hit) return fromCache(hit);
  const res = await fetch(e.request);
  if (res.ok && res.type === 'basic') await cache.put(e.request, res.clone());
  return res;
}

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET' || !req.url.startsWith(ROOT) || req.url.split('?')[0] === self.location.href) return;
  if (req.mode === 'navigate') {
    const path = new URL(req.url).pathname;
    const root = new URL(ROOT).pathname;
    if (path !== root && path !== `${root}index.html`) return;
    e.respondWith(openPage(e));
    e.waitUntil((async () => {
      if (await getCurrent() && Date.now() - await lastCheck() > CHECK_EVERY) await check();
    })());
    return;
  }
  e.respondWith(serve(e));
});
