/* Offline cache for Hoardling. Bump VERSION when you change app files. */
const VERSION = 'hoardling-v19';
const SHELL = ['./', './index.html', './styles.css', './art3d/parts.js', './art.js', './store.js', './bard.js', './app.js', './config.js', './manifest.webmanifest', './icons/icon-192.png', './icons/icon-512.png', './art3d/scroll-closed.webp', './art3d/scroll-knob.webp', './art3d/scroll-body.webp', './art3d/scroll-bow.webp'];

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
