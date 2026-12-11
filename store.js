/* Data layer. Online: Supabase. Without a config: demo mode saved in this browser. Both expose the same methods. */
(function () {
  const CFG = window.HOARD_CONFIG || {};
  const online = !!(CFG.supabaseUrl && CFG.supabaseAnonKey);
  const uuid = () => (crypto.randomUUID ? crypto.randomUUID() : 'id-' + Date.now().toString(36) + Math.random().toString(36).slice(2));
  const num = e => ({ ...e, amount: Number(e.amount), tag: e.tag || '' });
  const numH = h => ({ ...h, goal: Number(h.goal), split_amount: h.split_amount == null ? null : Number(h.split_amount), challenge_amount: h.challenge_amount == null ? null : Number(h.challenge_amount), goal_name: h.goal_name || '' });
  const ENTRY = 'id,user_id,amount,note,tag,created_at';
  const numA = r => ({ ...r, amount: Number(r.amount) });
  const byDate = (a, b) => String(a.created_at).localeCompare(String(b.created_at));
  const shapeDebt = d => ({ ...d, entries: (d.entries || []).map(numA).sort(byDate) });
  const shapeTab = t => ({ ...t, people: (t.people || []).sort(byDate), items: (t.items || []).map(numA).sort(byDate), payments: (t.payments || []).map(numA).map(p => ({ ...p, confirmed: p.confirmed !== false })).sort(byDate) });
  const NEEDS_V3 = 'Debts and tavern tabs need the 1.3 database update (supabase/v3.sql). See the README.';

  function SupaStore() {
    if (!window.supabase) throw new Error('The Supabase library did not load. Check your internet connection.');
    const sb = window.supabase.createClient(CFG.supabaseUrl, CFG.supabaseAnonKey, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true } });
    const ok = r => { if (r.error) throw new Error(r.error.message || 'Something went wrong'); return r.data; };
    // a wrong code comes back as null (so the database can count wrong tries); turn that into a friendly error
    const found = (v, msg) => { if (v == null) throw new Error(msg); return v; };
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
      async joinHoard(code, name) { return found(ok(await sb.rpc('join_hoard', { p_code: code, p_display_name: name })), 'No hoard has that invite code. Check it and try again.'); },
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
      /* ----- debt book (private to you) ----- */
      async listDebts() {
        const r = await sb.from('debts').select('*, entries:debt_entries(*)').order('created_at');
        if (r.error) { if (/does not exist|schema cache/i.test(r.error.message)) throw new Error(NEEDS_V3); ok(r); }
        return r.data.map(shapeDebt);
      },
      async addDebt(o) { return ok(await sb.from('debts').insert({ name: o.name, note: o.note || '', currency: o.currency }).select('id').single()).id; },
      async updateDebt(id, patch) { ok(await sb.from('debts').update(patch).eq('id', id)); },
      async deleteDebt(id) { ok(await sb.from('debts').delete().eq('id', id)); },
      async addDebtEntry(debtId, kind, amount, note, when) {
        const row = { debt_id: debtId, kind, amount, note: note || '' }; if (when) row.created_at = when;
        ok(await sb.from('debt_entries').insert(row));
      },
      async deleteDebtEntry(id) { ok(await sb.from('debt_entries').delete().eq('id', id)); },
      /* ----- tavern tabs (shared bills) ----- */
      async listTabs() {
        const r = await sb.from('tabs').select('*, people:tab_people!tab_people_tab_id_fkey(*), items:tab_items(*), payments:tab_payments(*)').order('created_at', { ascending: false });
        if (r.error) { if (/does not exist|schema cache|relationship/i.test(r.error.message)) throw new Error(NEEDS_V3); ok(r); }
        return r.data.map(shapeTab);
      },
      async createTab(name, currency, myName) { return ok(await sb.rpc('create_tab', { p_name: name, p_currency: currency, p_my_name: myName })); },
      async hoardPreview(code) { return found(ok(await sb.rpc('hoard_preview', { p_code: code })), 'No hoard has that invite code.'); },
      async tabPreview(code) { return found(ok(await sb.rpc('tab_preview', { p_code: code })), 'No tavern tab has that code. Check it and try again.'); },
      async joinTab(code, personId, name) { return found(ok(await sb.rpc('join_tab', { p_code: code, p_person: personId || null, p_name: name || '' })), 'No tavern tab has that code. Check it and try again.'); },
      async leaveTab(id) { ok(await sb.rpc('leave_tab', { t: id })); },
      async newTabCode(id) { return ok(await sb.rpc('new_tab_code_for', { t: id })); },
      async updateTab(id, patch) { ok(await sb.from('tabs').update(patch).eq('id', id)); },
      async deleteTab(id) { ok(await sb.from('tabs').delete().eq('id', id)); },
      async addTabPerson(tabId, name) { ok(await sb.from('tab_people').insert({ tab_id: tabId, name })); },
      async removeTabPerson(id) { ok(await sb.from('tab_people').delete().eq('id', id)); },
      async addTabItem(tabId, label, amount) { ok(await sb.from('tab_items').insert({ tab_id: tabId, label, amount })); },
      async deleteTabItem(id) { ok(await sb.from('tab_items').delete().eq('id', id)); },
      async addTabPayment(tabId, personId, amount, note) { ok(await sb.from('tab_payments').insert({ tab_id: tabId, person_id: personId, amount, note: note || '' })); },
      async deleteTabPayment(id) { ok(await sb.from('tab_payments').delete().eq('id', id)); },
      async confirmTabPayment(id) { ok(await sb.from('tab_payments').update({ confirmed: true }).eq('id', id)); },
      subscribeTabs(cb) {
        const ch = sb.channel('tabs-' + this.uid);
        ['tabs', 'tab_people', 'tab_items', 'tab_payments'].forEach(t => ch.on('postgres_changes', { event: '*', schema: 'public', table: t }, cb));
        ch.subscribe();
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
    ['debts', 'debtEntries', 'tabs', 'tabPeople', 'tabItems', 'tabPayments'].forEach(k => { db[k] = db[k] || []; });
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
        db.hoards.push({ ...blank, id, name: 'Barkada jar', species: 'dragon', pet_name: 'Lilac', goal: 10000, currency: 'PHP', goal_name: 'Beach trip', invite_code: code(), created_by: 'me', created_at: new Date(t0 - 30 * day).toISOString(), fed_at: new Date(t0 - day).toISOString(), fed_by: 'mara' });
        [['me', myName || 'You', 'owner'], ['mara', 'Mara', 'member'], ['theo', 'Theo', 'member'], ['jo', 'Jo', 'member']].forEach(([u, n, r]) => db.members.push({ hoard_id: id, user_id: u, display_name: n, role: r, joined_at: now() }));
        const ids = [];
        [[58, 'me', 400, 'First coins', ''], [44, 'mara', 700, '', ''], [35, 'theo', 300, '', ''], [28, 'me', 500, 'Pocket change', ''], [25, 'mara', 1000, 'Tips from work', ''], [21, 'theo', 300, '', ''], [18, 'me', 800, 'Skipped milk tea', ''], [14, 'jo', 450, 'Sold old books', ''], [12, 'mara', 600, '', ''], [9, 'me', -250, 'Snacks for game night', 'treat'], [6, 'theo', 700, 'Birthday money', ''], [3, 'me', 400, 'Coins from the couch', ''], [2, 'jo', 150, '', ''], [1, 'mara', 500, 'Weekly share', ''], [0, 'theo', 120, 'Loose change', '']]
          .forEach(([d, u, a, n, t]) => { const eid = uuid(); ids.push(eid); db.entries.push({ id: eid, hoard_id: id, user_id: u, amount: a, note: n, tag: t, created_at: new Date(t0 - d * day - 3600e3).toISOString() }); });
        db.comments.push({ id: uuid(), hoard_id: id, entry_id: ids[4], user_id: 'theo', body: 'Big tips!', created_at: new Date(t0 - 24 * day).toISOString() });
        db.reactions.push({ hoard_id: id, entry_id: ids[4], user_id: 'jo', emoji: '🎉' }, { hoard_id: id, entry_id: ids[10], user_id: 'me', emoji: '❤️' });
        // a debt and a shared tab, so the 1.3 pages have something in them
        if (!db.debts.length) {
          const d = uuid(); db.debts.push({ id: d, owner: 'me', name: 'Theo', note: 'Concert ticket', currency: 'PHP', created_at: new Date(t0 - 20 * day).toISOString() });
          db.debtEntries.push({ id: uuid(), debt_id: d, kind: 'lend', amount: 1500, note: 'Concert ticket', created_at: new Date(t0 - 20 * day).toISOString() },
            { id: uuid(), debt_id: d, kind: 'repay', amount: 500, note: 'First half-ish', created_at: new Date(t0 - 6 * day).toISOString() });
        }
        if (!db.tabs.length) {
          const t = uuid(), ps = [['me', myName || 'You'], [null, 'Mara'], [null, 'Theo'], [null, 'Jo']].map(([u, n]) => ({ id: uuid(), tab_id: t, name: n, user_id: u, created_at: now() }));
          db.tabs.push({ id: t, name: 'Group project supplies', currency: 'PHP', created_by: 'me', invite_code: 'T' + code().slice(1), fronted_by: ps[1].id, closed: false, created_at: new Date(t0 - 3 * day).toISOString() });
          db.tabPeople.push(...ps);
          [['Illustration board', 640], ['Paint and brushes', 780], ['Snacks', 380]].forEach(([l, a]) => db.tabItems.push({ id: uuid(), tab_id: t, label: l, amount: a, created_at: now() }));
          db.tabPayments.push({ id: uuid(), tab_id: t, person_id: ps[2].id, amount: 450, note: 'GCash', created_by: 'me', confirmed: true, created_at: new Date(t0 - day).toISOString() });
          db.tabPayments.push({ id: uuid(), tab_id: t, person_id: ps[3].id, amount: 300, note: 'Cash', created_by: 'jo', confirmed: false, created_at: new Date(t0 - 3600e3).toISOString() });
        }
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
      /* ----- debt book ----- */
      async listDebts() { return db.debts.map(d => shapeDebt({ ...d, entries: db.debtEntries.filter(e => e.debt_id === d.id).map(e => ({ ...e })) })).sort(byDate); },
      async addDebt(o) { const id = uuid(); db.debts.push({ id, owner: 'me', name: o.name, note: o.note || '', currency: o.currency, created_at: now() }); save(); return id; },
      async updateDebt(id, patch) { Object.assign(db.debts.find(d => d.id === id) || {}, patch); save(); },
      async deleteDebt(id) { db.debts = db.debts.filter(d => d.id !== id); db.debtEntries = db.debtEntries.filter(e => e.debt_id !== id); save(); },
      async addDebtEntry(debtId, kind, amount, note, when) { db.debtEntries.push({ id: uuid(), debt_id: debtId, kind, amount, note: note || '', created_at: when || now() }); save(); },
      async deleteDebtEntry(id) { db.debtEntries = db.debtEntries.filter(e => e.id !== id); save(); },
      /* ----- tavern tabs ----- */
      async listTabs() {
        return db.tabs.map(t => shapeTab({ ...t, people: db.tabPeople.filter(p => p.tab_id === t.id).map(p => ({ ...p })), items: db.tabItems.filter(i => i.tab_id === t.id).map(i => ({ ...i })), payments: db.tabPayments.filter(p => p.tab_id === t.id).map(p => ({ ...p })) }))
          .sort((a, b) => byDate(b, a));
      },
      async createTab(name, currency, myName) {
        const id = uuid(); db.tabs.push({ id, name: name || 'Tavern tab', currency, created_by: 'me', invite_code: 'T' + code().slice(1), fronted_by: null, closed: false, created_at: now() });
        db.tabPeople.push({ id: uuid(), tab_id: id, name: myName || 'Me', user_id: 'me', created_at: now() }); save(); return id;
      },
      async hoardPreview() { throw new Error('Invites need the online version.'); },
      async tabPreview() { throw new Error('Joining a friend’s tab needs the online version. Add your Supabase keys to config.js (see the README).'); },
      async joinTab() { throw new Error('Joining a friend’s tab needs the online version.'); },
      async leaveTab(id) { db.tabPeople.forEach(p => { if (p.tab_id === id && p.user_id === 'me') p.user_id = null; }); save(); },
      async newTabCode(id) { const c = 'T' + code().slice(1); db.tabs.find(t => t.id === id).invite_code = c; save(); return c; },
      async updateTab(id, patch) { Object.assign(db.tabs.find(t => t.id === id) || {}, patch); save(); },
      async deleteTab(id) { db.tabs = db.tabs.filter(t => t.id !== id); ['tabPeople', 'tabItems', 'tabPayments'].forEach(k => { db[k] = db[k].filter(r => r.tab_id !== id); }); save(); },
      async addTabPerson(tabId, name) { db.tabPeople.push({ id: uuid(), tab_id: tabId, name, user_id: null, created_at: now() }); save(); },
      async removeTabPerson(id) {
        db.tabPeople = db.tabPeople.filter(p => p.id !== id); db.tabPayments = db.tabPayments.filter(p => p.person_id !== id);
        db.tabs.forEach(t => { if (t.fronted_by === id) t.fronted_by = null; }); save();
      },
      async addTabItem(tabId, label, amount) { db.tabItems.push({ id: uuid(), tab_id: tabId, label, amount, created_at: now() }); save(); },
      async deleteTabItem(id) { db.tabItems = db.tabItems.filter(i => i.id !== id); save(); },
      async addTabPayment(tabId, personId, amount, note) { db.tabPayments.push({ id: uuid(), tab_id: tabId, person_id: personId, amount, note: note || '', created_by: 'me', confirmed: true, created_at: now() }); save(); },
      async deleteTabPayment(id) { db.tabPayments = db.tabPayments.filter(p => p.id !== id); save(); },
      async confirmTabPayment(id) { const p = db.tabPayments.find(x => x.id === id); if (p) p.confirmed = true; save(); },
      subscribeTabs() { return () => { }; },
      notify() { },
      pushReady() { return false; },
      subscribe() { return () => { }; },
      isGuest() { return false; }, email() { return ''; }
    };
  }

  window.makeStore = () => (online ? SupaStore() : LocalStore());
})();
