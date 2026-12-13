/* Offline cache for Hoardling. Bump VERSION when you change app files. */
const VERSION = 'hoardling-v20';
const SHELL = ['./', './index.html', './styles.css', './art3d/parts.js', './art.js', './store.js', './bard.js', './coin.js', './app.js', './config.js', './manifest.webmanifest', './icons/icon-192.png', './icons/icon-512.png', './art3d/scroll-closed.webp', './art3d/scroll-knob.webp', './art3d/scroll-body.webp', './art3d/scroll-bow.webp'];

// everything else the app needs (the Supabase library, the title font, all the creatures, the tavern at every hour,
// the tavern tune), saved too so the app works fully offline from its first visit. A missing file here never stops the app from installing.
// After adding or renaming a picture in art3d/, add it to this list.
const EXTRA = ["https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/dist/umd/supabase.js", "https://fonts.googleapis.com/css2?family=Pirata+One&display=swap", "./art3d/chest-0.webp", "./art3d/chest-1.webp", "./art3d/chest-2.webp", "./art3d/chest-3.webp", "./art3d/chest-4.webp", "./art3d/dragon-1-body.webp", "./art3d/dragon-1-eyes.webp", "./art3d/dragon-1-eyesHappy.webp", "./art3d/dragon-1-eyesSleep.webp", "./art3d/dragon-1-happy.webp", "./art3d/dragon-1-head.webp", "./art3d/dragon-1-open.webp", "./art3d/dragon-1-sleep.webp", "./art3d/dragon-1-tail.webp", "./art3d/dragon-1-wingL.webp", "./art3d/dragon-1-wingR.webp", "./art3d/dragon-2-body.webp", "./art3d/dragon-2-eyes.webp", "./art3d/dragon-2-eyesHappy.webp", "./art3d/dragon-2-eyesSleep.webp", "./art3d/dragon-2-happy.webp", "./art3d/dragon-2-head.webp", "./art3d/dragon-2-open.webp", "./art3d/dragon-2-sleep.webp", "./art3d/dragon-2-tail.webp", "./art3d/dragon-2-wingL.webp", "./art3d/dragon-2-wingR.webp", "./art3d/dragon-3-body.webp", "./art3d/dragon-3-eyes.webp", "./art3d/dragon-3-eyesHappy.webp", "./art3d/dragon-3-eyesSleep.webp", "./art3d/dragon-3-happy.webp", "./art3d/dragon-3-head.webp", "./art3d/dragon-3-open.webp", "./art3d/dragon-3-sleep.webp", "./art3d/dragon-3-tail.webp", "./art3d/dragon-3-wingL.webp", "./art3d/dragon-3-wingR.webp", "./art3d/dragon-4-body.webp", "./art3d/dragon-4-eyes.webp", "./art3d/dragon-4-eyesHappy.webp", "./art3d/dragon-4-eyesSleep.webp", "./art3d/dragon-4-happy.webp", "./art3d/dragon-4-head.webp", "./art3d/dragon-4-open.webp", "./art3d/dragon-4-sleep.webp", "./art3d/dragon-4-tail.webp", "./art3d/dragon-4-wingL.webp", "./art3d/dragon-4-wingR.webp", "./art3d/dragon-5-body.webp", "./art3d/dragon-5-eyes.webp", "./art3d/dragon-5-eyesHappy.webp", "./art3d/dragon-5-eyesSleep.webp", "./art3d/dragon-5-happy.webp", "./art3d/dragon-5-head.webp", "./art3d/dragon-5-open.webp", "./art3d/dragon-5-sleep.webp", "./art3d/dragon-5-tail.webp", "./art3d/dragon-5-wingL.webp", "./art3d/dragon-5-wingR.webp", "./art3d/egg-dragon.webp", "./art3d/egg-phoenix.webp", "./art3d/egg-wolf.webp", "./art3d/lute.webp", "./art3d/lyre.webp", "./art3d/nest.webp", "./art3d/phoenix-1-body.webp", "./art3d/phoenix-1-crest.webp", "./art3d/phoenix-1-eyes.webp", "./art3d/phoenix-1-eyesHappy.webp", "./art3d/phoenix-1-eyesSleep.webp", "./art3d/phoenix-1-happy.webp", "./art3d/phoenix-1-open.webp", "./art3d/phoenix-1-sleep.webp", "./art3d/phoenix-1-tail.webp", "./art3d/phoenix-1-wingL.webp", "./art3d/phoenix-1-wingR.webp", "./art3d/phoenix-2-body.webp", "./art3d/phoenix-2-crest.webp", "./art3d/phoenix-2-eyes.webp", "./art3d/phoenix-2-eyesHappy.webp", "./art3d/phoenix-2-eyesSleep.webp", "./art3d/phoenix-2-happy.webp", "./art3d/phoenix-2-open.webp", "./art3d/phoenix-2-sleep.webp", "./art3d/phoenix-2-tail.webp", "./art3d/phoenix-2-wingL.webp", "./art3d/phoenix-2-wingR.webp", "./art3d/phoenix-3-body.webp", "./art3d/phoenix-3-crest.webp", "./art3d/phoenix-3-eyes.webp", "./art3d/phoenix-3-eyesHappy.webp", "./art3d/phoenix-3-eyesSleep.webp", "./art3d/phoenix-3-happy.webp", "./art3d/phoenix-3-open.webp", "./art3d/phoenix-3-sleep.webp", "./art3d/phoenix-3-tail.webp", "./art3d/phoenix-3-wingL.webp", "./art3d/phoenix-3-wingR.webp", "./art3d/phoenix-4-body.webp", "./art3d/phoenix-4-crest.webp", "./art3d/phoenix-4-eyes.webp", "./art3d/phoenix-4-eyesHappy.webp", "./art3d/phoenix-4-eyesSleep.webp", "./art3d/phoenix-4-happy.webp", "./art3d/phoenix-4-open.webp", "./art3d/phoenix-4-sleep.webp", "./art3d/phoenix-4-tail.webp", "./art3d/phoenix-4-wingL.webp", "./art3d/phoenix-4-wingR.webp", "./art3d/phoenix-5-body.webp", "./art3d/phoenix-5-crest.webp", "./art3d/phoenix-5-eyes.webp", "./art3d/phoenix-5-eyesHappy.webp", "./art3d/phoenix-5-eyesSleep.webp", "./art3d/phoenix-5-happy.webp", "./art3d/phoenix-5-open.webp", "./art3d/phoenix-5-sleep.webp", "./art3d/phoenix-5-tail.webp", "./art3d/phoenix-5-wingL.webp", "./art3d/phoenix-5-wingR.webp", "./art3d/room-day.webp", "./art3d/room-dusk.webp", "./art3d/room-night.webp", "./art3d/scroll-body.webp", "./art3d/scroll-bow.webp", "./art3d/scroll-closed.webp", "./art3d/scroll-knob.webp", "./art3d/wolf-1-body.webp", "./art3d/wolf-1-eyes.webp", "./art3d/wolf-1-eyesHappy.webp", "./art3d/wolf-1-eyesSleep.webp", "./art3d/wolf-1-happy.webp", "./art3d/wolf-1-head.webp", "./art3d/wolf-1-open.webp", "./art3d/wolf-1-sleep.webp", "./art3d/wolf-1-tail.webp", "./art3d/wolf-2-body.webp", "./art3d/wolf-2-eyes.webp", "./art3d/wolf-2-eyesHappy.webp", "./art3d/wolf-2-eyesSleep.webp", "./art3d/wolf-2-happy.webp", "./art3d/wolf-2-head.webp", "./art3d/wolf-2-open.webp", "./art3d/wolf-2-sleep.webp", "./art3d/wolf-2-tail.webp", "./art3d/wolf-3-body.webp", "./art3d/wolf-3-eyes.webp", "./art3d/wolf-3-eyesHappy.webp", "./art3d/wolf-3-eyesSleep.webp", "./art3d/wolf-3-happy.webp", "./art3d/wolf-3-head.webp", "./art3d/wolf-3-open.webp", "./art3d/wolf-3-sleep.webp", "./art3d/wolf-3-tail.webp", "./art3d/wolf-4-body.webp", "./art3d/wolf-4-eyes.webp", "./art3d/wolf-4-eyesHappy.webp", "./art3d/wolf-4-eyesSleep.webp", "./art3d/wolf-4-happy.webp", "./art3d/wolf-4-head.webp", "./art3d/wolf-4-open.webp", "./art3d/wolf-4-sleep.webp", "./art3d/wolf-4-tail.webp", "./art3d/wolf-5-body.webp", "./art3d/wolf-5-eyes.webp", "./art3d/wolf-5-eyesHappy.webp", "./art3d/wolf-5-eyesSleep.webp", "./art3d/wolf-5-happy.webp", "./art3d/wolf-5-head.webp", "./art3d/wolf-5-open.webp", "./art3d/wolf-5-sleep.webp", "./art3d/wolf-5-tail.webp", "./audio/tavern.mp3", "./icons/apple-touch-icon.png", "./icons/badge-96.png", "./icons/maskable-512.png", "./icons/sc-add.png", "./icons/sc-feed.png", "./icons/sc-goals.png", "./icons/sc-stats.png"];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(SHELL).then(() => Promise.allSettled(EXTRA.map(u => c.add(u))))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET' || url.hostname.endsWith('supabase.co') || url.hostname.endsWith('supabase.in')) return;
  if (url.origin === location.origin) {
    // app files: network first so updates arrive; the saved copy when offline, or when the network is too slow to
    // answer within 4 seconds (wifi with no internet behind it). A late answer still updates the saved copy.
    const net = fetch(req).then(res => { if (res.ok) { const copy = res.clone(); caches.open(VERSION).then(c => c.put(req, copy)); } return res; });
    const saved = () => caches.match(req, { ignoreSearch: true }).then(r => r || (req.mode === 'navigate' ? caches.match('./index.html') : null));
    e.respondWith(new Promise(done => {
      let settled = false; const finish = r => { if (!settled && r) { settled = true; done(r); } };
      const slow = setTimeout(() => saved().then(finish), 4000);
      net.then(r => { clearTimeout(slow); finish(r); }).catch(() => { clearTimeout(slow); saved().then(r => finish(r || Response.error())); });
    }));
    return;
  }
  if (/^(cdn\.jsdelivr\.net|fonts\.googleapis\.com|fonts\.gstatic\.com)$/.test(url.hostname)) {
    // libraries and fonts: cache first
    e.respondWith(caches.match(req).then(hit => hit || fetch(req).then(res => { const copy = res.clone(); caches.open(VERSION).then(c => c.put(req, copy)); return res; })));
  }
});

// push notifications from the "notify" edge function
self.addEventListener('push', e => {
  let d = {}; try { d = e.data ? e.data.json() : {}; } catch (er) { d = { title: 'Hoardling', body: e.data ? e.data.text() : '' }; }
  e.waitUntil(Promise.all([
    self.registration.showNotification(d.title || 'Hoardling', { body: d.body || '', tag: d.tag || undefined, renotify: !!d.tag, icon: 'icons/icon-192.png', badge: 'icons/badge-96.png', data: { url: d.url || './' } }),
    self.navigator && self.navigator.setAppBadge ? self.navigator.setAppBadge().catch(() => { }) : null
  ]));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  let url = new URL((e.notification.data && e.notification.data.url) || './', self.location.origin);
  if (url.origin !== self.location.origin) url = new URL('./', self.location.origin);   // a notification can only open Hoardling itself
  url = url.href;
  const hoard = new URL(url).searchParams.get('hoard');
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(list => {
    const w = list.find(c => new URL(c.url).origin === self.location.origin);
    if (w) { w.postMessage({ open: hoard }); return w.focus(); }
    return self.clients.openWindow(url);
  }));
});

/* ---------- sending changes made offline, even after the app is closed ----------
   When a change is queued offline, the app asks the phone for a "sync" once the connection is back (Background Sync,
   Android). If a Hoardling window is open, it's told to send them itself. If none is, the service worker sends them
   straight to Supabase, using the sign-in and queue the app keeps in IndexedDB (same names as store.js). */
const kv = (mode, fn) => new Promise((ok, no) => {
  const r = indexedDB.open('hoardling', 1);
  r.onupgradeneeded = () => r.result.createObjectStore('kv');
  r.onerror = () => no(r.error);
  r.onsuccess = () => { const t = r.result.transaction('kv', mode), q = fn(t.objectStore('kv')); t.oncomplete = () => ok(q && q.result); t.onerror = () => no(t.error); };
});
const kvGet = k => kv('readonly', s => s.get(k));
const kvSet = (k, v) => kv('readwrite', s => s.put(v, k));
const withLock = f => (self.navigator.locks && self.navigator.locks.request ? self.navigator.locks.request('hoardling-outbox', f) : f());

self.addEventListener('sync', e => { if (e.tag === 'hoardling-outbox') e.waitUntil(syncOutbox()); });

async function syncOutbox() {
  const wins = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
  if (wins.length) { wins.forEach(w => w.postMessage({ type: 'hoardling-sync' })); return; }   // the app is open: it sends them
  return withLock(sendAll);
}

async function sendAll() {
  const cfg = await kvGet('cfg'); if (!cfg) return;
  let raw = await kvGet('auth:' + cfg.authKey); if (!raw) return;
  let ses = JSON.parse(raw); ses = ses.currentSession || ses;
  const uid = ses.user && ses.user.id; if (!uid) return;
  let box = (await kvGet(uid + ':outbox')) || [];
  if (!box.length) return;

  // an expired sign-in is refreshed here only because no Hoardling window is open (two refreshing at once signs you out)
  if (!ses.expires_at || ses.expires_at * 1000 < Date.now() + 60000) {
    const r = await fetch(cfg.url + '/auth/v1/token?grant_type=refresh_token', { method: 'POST', headers: { apikey: cfg.key, 'Content-Type': 'application/json' }, body: JSON.stringify({ refresh_token: ses.refresh_token }) });
    if (!r.ok) return;                                    // leave everything queued for the app
    const fresh = await r.json();
    if (!fresh.expires_at && fresh.expires_in) fresh.expires_at = Math.floor(Date.now() / 1000) + fresh.expires_in;
    ses = fresh; await kvSet('auth:' + cfg.authKey, JSON.stringify(fresh));
  }
  const H = extra => ({ apikey: cfg.key, Authorization: 'Bearer ' + ses.access_token, 'Content-Type': 'application/json', ...extra });
  const rest = (method, path, body, extra) => fetch(cfg.url + '/rest/v1/' + path, { method, headers: H({ Prefer: 'return=minimal', ...extra }), body: body ? JSON.stringify(body) : undefined });
  const q = v => encodeURIComponent(v);
  const SEND = {
    addEntry: a => rest('POST', 'entries', { id: a.id, hoard_id: a.h, amount: a.amount, note: a.note, ...(a.tag ? { tag: a.tag } : {}), created_at: a.at }),
    deleteEntry: a => rest('DELETE', 'entries?id=eq.' + q(a.id)),
    addComment: a => rest('POST', 'comments', { id: a.id, hoard_id: a.h, entry_id: a.entry, body: a.body }),
    deleteComment: a => rest('DELETE', 'comments?id=eq.' + q(a.id)),
    react: a => a.on ? rest('POST', 'reactions', { hoard_id: a.h, entry_id: a.entry, emoji: a.emoji })
      : rest('DELETE', `reactions?entry_id=eq.${q(a.entry)}&user_id=eq.${q(uid)}&emoji=eq.${q(a.emoji)}`),
    care: a => rest('POST', 'rpc/care_for', { h: a.h, kind: a.kind }),
    addDebt: a => rest('POST', 'debts', { id: a.id, name: a.name, note: a.note || '', currency: a.currency }),
    addDebtEntry: a => rest('POST', 'debt_entries', { id: a.id, debt_id: a.debt, kind: a.kind, amount: a.amount, note: a.note || '', ...(a.when ? { created_at: a.when } : {}) }),
    deleteDebtEntry: a => rest('DELETE', 'debt_entries?id=eq.' + q(a.id)),
    deleteDebt: a => rest('DELETE', 'debts?id=eq.' + q(a.id)),
    rename: a => rest('PATCH', `members?hoard_id=eq.${q(a.h)}&user_id=eq.${q(uid)}`, { display_name: a.name }),
    addTabPayment: a => rest('POST', 'tab_payments', { id: a.id, tab_id: a.tab, person_id: a.person, amount: a.amount, note: a.note || '' }),
    deleteTabPayment: a => rest('DELETE', 'tab_payments?id=eq.' + q(a.id)),
    confirmTabPayment: a => rest('PATCH', 'tab_payments?id=eq.' + q(a.id), { confirmed: true }),
    saveBook: a => rest('POST', 'coin_books?on_conflict=user_id', { user_id: uid, book: a.book, updated_at: a.at }, { Prefer: 'return=minimal,resolution=merge-duplicates' })
  };
  const deps = (id, it) => it.a.entry === id || it.a.debt === id || (it.a.id === id && it.op !== 'addEntry' && it.op !== 'addDebt');
  const notes = (await kvGet(uid + ':notices')) || { synced: 0, rejected: [] };
  try {
    while (box.length) {
      const it = box[0];
      if (!SEND[it.op]) break;                            // something this version doesn't know: leave it for the app
      let r = await SEND[it.op](it.a);                    // a network failure throws: the phone tries the sync again later
      let ok = r.ok, err = null;
      if (!ok) { try { err = await r.json(); } catch (e) { err = {}; } }
      // a database without the newest update may not let the phone choose a tavern payment's id: send it without
      if (!ok && err.code === '42501' && it.op === 'addTabPayment') {
        r = await rest('POST', 'tab_payments', { tab_id: it.a.tab, person_id: it.a.person, amount: it.a.amount, note: it.a.note || '' });
        ok = r.ok; if (!ok) { try { err = await r.json(); } catch (e) { err = {}; } }
      }
      if (!ok && (err.code === '23505')) ok = true;      // it was already saved (sent twice on a bad connection)
      if (!ok && it.op === 'saveBook' && (err.code === 'PGRST205' || err.code === '42P01')) ok = true;   // no v7 update yet: the book stays on the phone
      if (!ok && (r.status === 401 || /jwt/i.test(err.message || ''))) break;                     // leave it for the app
      if (!ok && (r.status >= 500 || /slow down/i.test(err.message || ''))) throw new Error('try later');
      box.shift();
      if (ok) {
        notes.synced++;
        (it.notify || []).forEach(n => fetch(cfg.url + '/functions/v1/notify', { method: 'POST', headers: H(), body: JSON.stringify({ hoard: n[0], type: n[1], ref: n[2], extra: n[3] }) }).catch(() => { }));
      } else {
        if (it.op === 'addEntry' || it.op === 'addDebt') box = box.filter(x => !deps(it.a.id, x));
        if (it.op !== 'care') notes.rejected.push({ op: it.op, a: it.a, msg: err.message || 'The server said no.' });
      }
      await kvSet(uid + ':outbox', box);
    }
  } finally {
    if (notes.synced || notes.rejected.length) await kvSet(uid + ':notices', notes);
  }
}
