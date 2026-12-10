// Hoardling push notifications.
// The app calls this after something happens (coins added, a comment, someone joined).
// pg_cron calls it every hour with the cron secret to send reminders.
// The database decides who gets what (public.push_compose / public.push_reminders),
// so a caller can only trigger messages about real, recent things they did themselves.
import { sendPush } from './webpush.js';

const URL_ = Deno.env.get('SUPABASE_URL')!;
const SERVICE = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
const ANON = Deno.env.get('SUPABASE_ANON_KEY')!;
const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS'
};
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...CORS, 'Content-Type': 'application/json' } });

async function rpc(name: string, args: Record<string, unknown> = {}) {
  const r = await fetch(`${URL_}/rest/v1/rpc/${name}`, {
    method: 'POST',
    headers: { apikey: SERVICE, Authorization: `Bearer ${SERVICE}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(args)
  });
  if (!r.ok) throw new Error(`${name}: ${r.status} ${await r.text()}`);
  return r.json();
}

let keys: { publicKey: string; privateKey: string; subject: string; cron: string } | null = null;
async function getKeys() {
  if (!keys) {
    const k = await rpc('push_keys');
    keys = { publicKey: k.hoardling_vapid_public, privateKey: k.hoardling_vapid_private, cron: k.hoardling_cron, subject: 'mailto:hoardling@users.noreply.github.com' };
  }
  return keys;
}

type Msg = { endpoint: string; p256dh: string; auth: string; title: string; body: string; tag: string; url: string };
async function deliver(rows: Msg[]) {
  const k = await getKeys();
  let sent = 0;
  await Promise.all(rows.map(async m => {
    try {
      const status = await sendPush(m, { title: m.title, body: m.body, tag: m.tag, url: m.url }, k);
      if (status === 404 || status === 410) await rpc('push_forget', { p_endpoint: m.endpoint });
      else if (status < 300) sent++;
      else console.log('push refused', status, new URL(m.endpoint).host);
    } catch (e) { console.log('push failed', String(e)); }
  }));
  return sent;
}

Deno.serve(async req => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  if (req.method !== 'POST') return json({ error: 'POST only' }, 405);
  try {
    const body = await req.json().catch(() => ({}));

    // hourly reminders from pg_cron
    if (body.cron) {
      const k = await getKeys();
      if (!k.cron || req.headers.get('x-cron-secret') !== k.cron) return json({ error: 'forbidden' }, 403);
      return json({ sent: await deliver(await rpc('push_reminders')) });
    }

    // an event from the app: who is calling?
    const auth = req.headers.get('Authorization') || '';
    const u = await fetch(`${URL_}/auth/v1/user`, { headers: { apikey: ANON, Authorization: auth } });
    if (!u.ok) return json({ error: 'sign in first' }, 401);
    const user = await u.json();
    const types = ['entry', 'join', 'comment', 'reaction', 'split', 'challenge', 'test'];
    if (!types.includes(body.type) || typeof body.hoard !== 'string') return json({ error: 'bad request' }, 400);
    const rows = await rpc('push_compose', {
      p_actor: user.id, p_hoard: body.hoard, p_type: body.type,
      p_ref: typeof body.ref === 'string' ? body.ref : null, p_extra: typeof body.extra === 'string' ? body.extra.slice(0, 8) : ''
    });
    return json({ sent: await deliver(rows) });
  } catch (e) {
    console.log(String(e));
    return json({ error: 'could not send' }, 500);
  }
});
