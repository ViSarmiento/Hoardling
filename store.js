/* Data layer. Online: Supabase. Without a config: demo mode saved in this browser. Both expose the same methods. */
(function () {
  const CFG = window.HOARD_CONFIG || {};
  const online = !!(CFG.supabaseUrl && CFG.supabaseAnonKey);
  const uuid = () => (crypto.randomUUID ? crypto.randomUUID() : 'id-' + Date.now().toString(36) + Math.random().toString(36).slice(2));
  const num = e => ({ ...e, amount: Number(e.amount) });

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
        return ok(await sb.rpc('create_hoard', { p_name: o.name, p_species: o.species, p_pet_name: o.pet_name, p_goal: o.goal, p_currency: o.currency, p_display_name: o.display_name }));
      },
      async joinHoard(code, name) { return ok(await sb.rpc('join_hoard', { p_code: code, p_display_name: name })); },
      async load(id) {
        const [h, m, e] = await Promise.all([
          sb.from('hoards').select('*').eq('id', id).maybeSingle(),
          sb.from('members').select('user_id,display_name,role,joined_at').eq('hoard_id', id),
          sb.from('entries').select('id,user_id,amount,note,created_at').eq('hoard_id', id).order('created_at', { ascending: false }).limit(5000)
        ]);
        const hoard = ok(h); if (!hoard) return null;
        return { hoard: { ...hoard, goal: Number(hoard.goal) }, members: ok(m), entries: ok(e).map(num) };
      },
      async addEntry(id, amount, note) { return num(ok(await sb.from('entries').insert({ hoard_id: id, amount, note }).select('id,user_id,amount,note,created_at').single())); },
      async deleteEntry(eid) { ok(await sb.from('entries').delete().eq('id', eid)); },
      async updateHoard(id, patch) { ok(await sb.from('hoards').update(patch).eq('id', id)); },
      async rename(id, name) { ok(await sb.from('members').update({ display_name: name }).eq('hoard_id', id).eq('user_id', this.uid)); },
      async removeMember(id, uid) { ok(await sb.from('members').delete().eq('hoard_id', id).eq('user_id', uid)); },
      async deleteHoard(id) { ok(await sb.from('hoards').delete().eq('id', id)); },
      async newCode(id) { return ok(await sb.rpc('new_code_for', { h: id })); },
      subscribe(id, cb) {
        const ch = sb.channel('hoard-' + id)
          .on('postgres_changes', { event: '*', schema: 'public', table: 'entries', filter: 'hoard_id=eq.' + id }, cb)
          .on('postgres_changes', { event: 'DELETE', schema: 'public', table: 'entries' }, cb)
          .on('postgres_changes', { event: '*', schema: 'public', table: 'members', filter: 'hoard_id=eq.' + id }, cb)
          .on('postgres_changes', { event: 'DELETE', schema: 'public', table: 'members' }, cb)
          .on('postgres_changes', { event: '*', schema: 'public', table: 'hoards', filter: 'id=eq.' + id }, cb)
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
    const save = () => { try { localStorage.setItem(K, JSON.stringify(db)); } catch (e) { } };
    const code = () => Array.from({ length: 6 }, () => 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'[Math.floor(Math.random() * 31)]).join('');
    const now = () => new Date().toISOString();
    const hoard = id => db.hoards.find(h => h.id === id);
    return {
      mode: 'demo', uid: 'me',
      async init() { return 'me'; },
      async listHoards() { return db.members.filter(m => m.user_id === 'me').map(m => ({ ...hoard(m.hoard_id), role: m.role })).filter(h => h.id); },
      async createHoard(o) {
        const id = uuid();
        db.hoards.push({ id, name: o.name || 'Our hoard', species: o.species, pet_name: o.pet_name, goal: Number(o.goal), currency: o.currency, invite_code: code(), created_by: 'me', created_at: now() });
        db.members.push({ hoard_id: id, user_id: 'me', display_name: o.display_name, role: 'owner', joined_at: now() });
        save(); return id;
      },
      async joinHoard() { throw new Error('Joining a friend’s hoard needs the online version. Add your Supabase keys to config.js (see the README).'); },
      async sample(myName) {
        const id = uuid(), day = 864e5, t0 = Date.now();
        db.hoards.push({ id, name: 'Barkada jar', species: 'dragon', pet_name: 'Ember', goal: 10000, currency: 'PHP', invite_code: code(), created_by: 'me', created_at: new Date(t0 - 30 * day).toISOString() });
        [['me', myName || 'You', 'owner'], ['mara', 'Mara', 'member'], ['theo', 'Theo', 'member'], ['jo', 'Jo', 'member']].forEach(([u, n, r]) => db.members.push({ hoard_id: id, user_id: u, display_name: n, role: r, joined_at: now() }));
        [[28, 'me', 500, 'Pocket change'], [25, 'mara', 1000, 'Tips from work'], [21, 'theo', 300, ''], [18, 'me', 800, 'Skipped milk tea'], [14, 'jo', 450, 'Sold old books'], [12, 'mara', 600, ''], [9, 'me', -250, 'Snacks for game night'], [6, 'theo', 700, 'Birthday money'], [3, 'me', 400, 'Coins from the couch'], [1, 'mara', 500, 'Weekly share']]
          .forEach(([d, u, a, n]) => db.entries.push({ id: uuid(), hoard_id: id, user_id: u, amount: a, note: n, created_at: new Date(t0 - d * day).toISOString() }));
        save(); return id;
      },
      async load(id) {
        const h = hoard(id); if (!h) return null;
        return { hoard: { ...h }, members: db.members.filter(m => m.hoard_id === id).map(m => ({ ...m })), entries: db.entries.filter(e => e.hoard_id === id).sort((a, b) => b.created_at.localeCompare(a.created_at)).map(e => ({ ...e })) };
      },
      async addEntry(id, amount, note) {
        const bal = db.entries.filter(e => e.hoard_id === id).reduce((a, e) => a + e.amount, 0);
        if (amount < 0 && bal + amount < -0.001) throw new Error('Not enough coins in the jar');
        const e = { id: uuid(), hoard_id: id, user_id: 'me', amount, note, created_at: now() };
        db.entries.push(e); save(); return { ...e };
      },
      async deleteEntry(eid) { db.entries = db.entries.filter(e => e.id !== eid); save(); },
      async updateHoard(id, patch) { Object.assign(hoard(id), patch); save(); },
      async rename(id, name) { const m = db.members.find(m => m.hoard_id === id && m.user_id === 'me'); if (m) m.display_name = name; save(); },
      async removeMember(id, uid) { db.members = db.members.filter(m => !(m.hoard_id === id && m.user_id === uid)); save(); },
      async deleteHoard(id) { db.hoards = db.hoards.filter(h => h.id !== id); db.members = db.members.filter(m => m.hoard_id !== id); db.entries = db.entries.filter(e => e.hoard_id !== id); save(); },
      async newCode(id) { const c = code(); hoard(id).invite_code = c; save(); return c; },
      subscribe() { return () => { }; },
      isGuest() { return false; }, email() { return ''; }
    };
  }

  window.makeStore = () => (online ? SupaStore() : LocalStore());
})();
