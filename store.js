/* Data layer. Online: Supabase. Without a config: demo mode saved in this browser. Both expose the same methods. */
(function () {
  const CFG = window.HOARD_CONFIG || {};
  const online = !!(CFG.supabaseUrl && CFG.supabaseAnonKey);
  const uuid = () => (crypto.randomUUID ? crypto.randomUUID() : 'id-' + Date.now().toString(36) + Math.random().toString(36).slice(2));
  const num = e => ({ ...e, amount: Number(e.amount), tag: e.tag || '' });
  const numH = h => ({ ...h, goal: Number(h.goal), split_amount: h.split_amount == null ? null : Number(h.split_amount), challenge_amount: h.challenge_amount == null ? null : Number(h.challenge_amount), goal_name: h.goal_name || '' });
  const ENTRY = 'id,user_id,amount,note,tag,created_at';

  function SupaStore() {
    if (!window.supabase) throw new Error('The Supabase library did not load. Check your internet connection.');
    const sb = window.supabase.createClient(CFG.supabaseUrl, CFG.supabaseAnonKey, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true } });
    const ok = r => { if (r.error) throw new Error(r.error.message || 'Something went wrong'); return r.data; };
    const back = () => location.origin + location.pathname;
    return {
      mode: 'online', uid: null, user: null,
      async init() {
        let { data: { session } } = await sb.auth.getSession();
        if (!session) session = ok(await sb.auth.signInAnonymously()).session;
        this.user = session.user; this.uid = session.user.id;
        sb.auth.onAuthStateChange((_e, s) => { if (s && s.user.id !== this.uid) location.reload(); });
        return this.uid;
      },
      async listHoards() {
        const rows = ok(await sb.from('members').select('role, hoards(id,name,pet_name,species)').eq('user_id', this.uid));
        return rows.filter(r => r.hoards).map(r => ({ ...r.hoards, role: r.role }));
      },
      async createHoard(o) {
        const id = ok(await sb.rpc('create_hoard', { p_name: o.name, p_species: o.species, p_pet_name: o.pet_name, p_goal: o.goal, p_currency: o.currency, p_display_name: o.display_name }));
        if (o.goal_name) await this.updateHoard(id, { goal_name: o.goal_name });
        return id;
      },
      async joinHoard(code, name) { return ok(await sb.rpc('join_hoard', { p_code: code, p_display_name: name })); },
      async load(id) {
        const [h, m, e, c, r] = await Promise.all([
          sb.from('hoards').select('*').eq('id', id).maybeSingle(),
          sb.from('members').select('user_id,display_name,role,joined_at').eq('hoard_id', id),
          sb.from('entries').select(ENTRY).eq('hoard_id', id).order('created_at', { ascending: false }).limit(5000),
          sb.from('comments').select('id,entry_id,user_id,body,created_at').eq('hoard_id', id).order('created_at').limit(3000),
          sb.from('reactions').select('entry_id,user_id,emoji').eq('hoard_id', id).limit(5000)
        ]);
        const hoard = ok(h); if (!hoard) return null;
        // comments and reactions arrive with the database update; before it, carry on without them
        return { hoard: numH(hoard), members: ok(m), entries: ok(e).map(num), comments: c.error ? [] : c.data, reactions: r.error ? [] : r.data };
      },
      async addEntry(id, amount, note, tag) {
        const row = { hoard_id: id, amount, note }; if (tag) row.tag = tag;
        return num(ok(await sb.from('entries').insert(row).select(ENTRY).single()));
      },
      async deleteEntry(eid) { ok(await sb.from('entries').delete().eq('id', eid)); },
      async updateHoard(id, patch) { ok(await sb.from('hoards').update(patch).eq('id', id)); },
      async rename(id, name) { ok(await sb.from('members').update({ display_name: name }).eq('hoard_id', id).eq('user_id', this.uid)); },
      async removeMember(id, uid) { ok(await sb.from('members').delete().eq('hoard_id', id).eq('user_id', uid)); },
      async deleteHoard(id) { ok(await sb.from('hoards').delete().eq('id', id)); },
      async newCode(id) { return ok(await sb.rpc('new_code_for', { h: id })); },
      async care(id, kind) { return ok(await sb.rpc('care_for', { h: id, kind })); },
      async addComment(id, entryId, body) { return ok(await sb.from('comments').insert({ hoard_id: id, entry_id: entryId, body }).select('id,entry_id,user_id,body,created_at').single()); },
      async deleteComment(cid) { ok(await sb.from('comments').delete().eq('id', cid)); },
      async react(id, entryId, emoji, on) {
        if (on) ok(await sb.from('reactions').insert({ hoard_id: id, entry_id: entryId, emoji }));
        else ok(await sb.from('reactions').delete().eq('entry_id', entryId).eq('user_id', this.uid).eq('emoji', emoji));
      },
      // tells the party's other devices; never blocks or fails the action itself
      notify(hoard, type, ref, extra) {
        sb.functions.invoke('notify', { body: { hoard, type, ref, extra } }).catch(() => { });
      },
      pushReady() { return !!CFG.vapidPublicKey; },
      vapidKey() { return CFG.vapidPublicKey; },
      async pushSave(sub, tz, prefs) {
        const j = sub.toJSON();
        ok(await sb.rpc('save_push_sub', { p_endpoint: j.endpoint, p_p256dh: j.keys.p256dh, p_auth: j.keys.auth, p_tz: tz, p_prefs: prefs }));
      },
      async pushDrop(endpoint) { ok(await sb.rpc('drop_push_sub', { p_endpoint: endpoint })); },
      async pushPrefs(endpoint) { const r = await sb.from('push_subs').select('prefs').eq('endpoint', endpoint).maybeSingle(); return r.data ? r.data.prefs : null; },
      async pushTest(hoard) { return sb.functions.invoke('notify', { body: { hoard, type: 'test' } }); },
      subscribe(id, cb) {
        const ch = sb.channel('hoard-' + id)
          .on('postgres_changes', { event: '*', schema: 'public', table: 'entries', filter: 'hoard_id=eq.' + id }, cb)
          .on('postgres_changes', { event: 'DELETE', schema: 'public', table: 'entries' }, cb)
          .on('postgres_changes', { event: '*', schema: 'public', table: 'members', filter: 'hoard_id=eq.' + id }, cb)
          .on('postgres_changes', { event: 'DELETE', schema: 'public', table: 'members' }, cb)
          .on('postgres_changes', { event: '*', schema: 'public', table: 'hoards', filter: 'id=eq.' + id }, cb)
          .on('postgres_changes', { event: '*', schema: 'public', table: 'comments', filter: 'hoard_id=eq.' + id }, cb)
          .on('postgres_changes', { event: 'DELETE', schema: 'public', table: 'comments' }, cb)
          .on('postgres_changes', { event: '*', schema: 'public', table: 'reactions', filter: 'hoard_id=eq.' + id }, cb)
          .on('postgres_changes', { event: 'DELETE', schema: 'public', table: 'reactions' }, cb)
          .subscribe();
        return () => sb.removeChannel(ch);
      },
      isGuest() { return !!(this.user && this.user.is_anonymous); },
      email() { return (this.user && this.user.email) || ''; },
      async linkEmail(email) { ok(await sb.auth.updateUser({ email }, { emailRedirectTo: back() })); },
      async emailSignIn(email) { ok(await sb.auth.signInWithOtp({ email, options: { shouldCreateUser: false, emailRedirectTo: back() } })); },
      async signOut() { await sb.auth.signOut(); location.reload(); }
    };
  }

  function LocalStore() {
    const K = 'coin-hoard-demo-v1';
    let db = null;
    try { db = JSON.parse(localStorage.getItem(K)); } catch (e) { }
    db = db || { hoards: [], members: [], entries: [] };
    db.comments = db.comments || []; db.reactions = db.reactions || [];
    const save = () => { try { localStorage.setItem(K, JSON.stringify(db)); } catch (e) { } };
    const code = () => Array.from({ length: 6 }, () => 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'[Math.floor(Math.random() * 31)]).join('');
    const now = () => new Date().toISOString();
    const hoard = id => db.hoards.find(h => h.id === id);
    const blank = { goal_name: '', challenge: null, challenge_amount: null, challenge_start: null, split_asked: false, split_on: false, split_amount: null, split_period: 'month', fed_at: null, fed_by: null, played_at: null, played_by: null };
    return {
      mode: 'demo', uid: 'me',
      async init() { return 'me'; },
      async listHoards() { return db.members.filter(m => m.user_id === 'me').map(m => ({ ...hoard(m.hoard_id), role: m.role })).filter(h => h.id); },
      async createHoard(o) {
        const id = uuid();
        db.hoards.push({ ...blank, id, name: o.name || 'Our hoard', species: o.species, pet_name: o.pet_name, goal: Number(o.goal), currency: o.currency, goal_name: o.goal_name || '', invite_code: code(), created_by: 'me', created_at: now() });
        db.members.push({ hoard_id: id, user_id: 'me', display_name: o.display_name, role: 'owner', joined_at: now() });
        save(); return id;
      },
      async joinHoard() { throw new Error('Joining a friend’s hoard needs the online version. Add your Supabase keys to config.js (see the README).'); },
      async sample(myName) {
        const id = uuid(), day = 864e5, t0 = Date.now();
        db.hoards.push({ ...blank, id, name: 'Barkada jar', species: 'dragon', pet_name: 'Ember', goal: 10000, currency: 'PHP', goal_name: 'Beach trip', invite_code: code(), created_by: 'me', created_at: new Date(t0 - 30 * day).toISOString(), fed_at: new Date(t0 - day).toISOString(), fed_by: 'mara' });
        [['me', myName || 'You', 'owner'], ['mara', 'Mara', 'member'], ['theo', 'Theo', 'member'], ['jo', 'Jo', 'member']].forEach(([u, n, r]) => db.members.push({ hoard_id: id, user_id: u, display_name: n, role: r, joined_at: now() }));
        const ids = [];
        [[58, 'me', 400, 'First coins', ''], [44, 'mara', 700, '', ''], [35, 'theo', 300, '', ''], [28, 'me', 500, 'Pocket change', ''], [25, 'mara', 1000, 'Tips from work', ''], [21, 'theo', 300, '', ''], [18, 'me', 800, 'Skipped milk tea', ''], [14, 'jo', 450, 'Sold old books', ''], [12, 'mara', 600, '', ''], [9, 'me', -250, 'Snacks for game night', 'treat'], [6, 'theo', 700, 'Birthday money', ''], [3, 'me', 400, 'Coins from the couch', ''], [2, 'jo', 150, '', ''], [1, 'mara', 500, 'Weekly share', ''], [0, 'theo', 120, 'Loose change', '']]
          .forEach(([d, u, a, n, t]) => { const eid = uuid(); ids.push(eid); db.entries.push({ id: eid, hoard_id: id, user_id: u, amount: a, note: n, tag: t, created_at: new Date(t0 - d * day - 3600e3).toISOString() }); });
        db.comments.push({ id: uuid(), hoard_id: id, entry_id: ids[4], user_id: 'theo', body: 'Big tips!', created_at: new Date(t0 - 24 * day).toISOString() });
        db.reactions.push({ hoard_id: id, entry_id: ids[4], user_id: 'jo', emoji: '🎉' }, { hoard_id: id, entry_id: ids[10], user_id: 'me', emoji: '❤️' });
        save(); return id;
      },
      async load(id) {
        const h = hoard(id); if (!h) return null;
        return {
          hoard: numH({ ...blank, ...h }), members: db.members.filter(m => m.hoard_id === id).map(m => ({ ...m })),
          entries: db.entries.filter(e => e.hoard_id === id).sort((a, b) => b.created_at.localeCompare(a.created_at)).map(num),
          comments: db.comments.filter(c => c.hoard_id === id).map(c => ({ ...c })), reactions: db.reactions.filter(r => r.hoard_id === id).map(r => ({ ...r }))
        };
      },
      async addEntry(id, amount, note, tag) {
        const bal = db.entries.filter(e => e.hoard_id === id).reduce((a, e) => a + e.amount, 0);
        if (amount < 0 && bal + amount < -0.001) throw new Error('Not enough coins in the jar');
        const e = { id: uuid(), hoard_id: id, user_id: 'me', amount, note, tag: tag || '', created_at: now() };
        db.entries.push(e); save(); return num(e);
      },
      async deleteEntry(eid) { db.entries = db.entries.filter(e => e.id !== eid); db.comments = db.comments.filter(c => c.entry_id !== eid); db.reactions = db.reactions.filter(r => r.entry_id !== eid); save(); },
      async updateHoard(id, patch) { Object.assign(hoard(id), patch); save(); },
      async rename(id, name) { const m = db.members.find(m => m.hoard_id === id && m.user_id === 'me'); if (m) m.display_name = name; save(); },
      async removeMember(id, uid) { db.members = db.members.filter(m => !(m.hoard_id === id && m.user_id === uid)); save(); },
      async deleteHoard(id) { db.hoards = db.hoards.filter(h => h.id !== id); db.members = db.members.filter(m => m.hoard_id !== id); db.entries = db.entries.filter(e => e.hoard_id !== id); db.comments = db.comments.filter(c => c.hoard_id !== id); db.reactions = db.reactions.filter(r => r.hoard_id !== id); save(); },
      async newCode(id) { const c = code(); hoard(id).invite_code = c; save(); return c; },
      async care(id, kind) {
        const h = hoard(id), t = Date.now();
        if (kind === 'feed') { if (h.fed_at && t - Date.parse(h.fed_at) < 4 * 3600e3) throw new Error('Already full! Try again in a little while.'); h.fed_at = new Date(t).toISOString(); h.fed_by = 'me'; }
        else { if (h.played_at && t - Date.parse(h.played_at) < 2 * 3600e3) throw new Error('Too tired to play again just yet.'); h.played_at = new Date(t).toISOString(); h.played_by = 'me'; }
        save(); return new Date(t).toISOString();
      },
      async addComment(id, entryId, body) { const c = { id: uuid(), hoard_id: id, entry_id: entryId, user_id: 'me', body, created_at: now() }; db.comments.push(c); save(); return { ...c }; },
      async deleteComment(cid) { db.comments = db.comments.filter(c => c.id !== cid); save(); },
      async react(id, entryId, emoji, on) {
        db.reactions = db.reactions.filter(r => !(r.entry_id === entryId && r.user_id === 'me' && r.emoji === emoji));
        if (on) db.reactions.push({ hoard_id: id, entry_id: entryId, user_id: 'me', emoji });
        save();
      },
      notify() { },
      pushReady() { return false; },
      subscribe() { return () => { }; },
      isGuest() { return false; }, email() { return ''; }
    };
  }

  window.makeStore = () => (online ? SupaStore() : LocalStore());
})();
