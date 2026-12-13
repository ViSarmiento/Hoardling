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
    // The sign-in is kept in IndexedDB as well as localStorage, so the service worker can send changes made offline
    // even after the app is closed. The first time, it's copied over from localStorage, so nobody is signed out.
    const AUTH_KEY = 'sb-' + new URL(CFG.supabaseUrl).hostname.split('.')[0] + '-auth-token';
    const authStore = {
      async getItem(k) {
        const v = await SHARED.get('auth:' + k); if (v !== null && v !== undefined) return v;
        let ls = null; try { ls = localStorage.getItem(k); } catch (e) { }
        if (ls !== null) await SHARED.set('auth:' + k, ls);
        return ls;
      },
      async setItem(k, v) { await SHARED.set('auth:' + k, v); try { localStorage.setItem(k, v); } catch (e) { } },
      async removeItem(k) { await SHARED.del('auth:' + k); try { localStorage.removeItem(k); } catch (e) { } }
    };
    const sb = window.supabase.createClient(CFG.supabaseUrl, CFG.supabaseAnonKey, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, storage: authStore, storageKey: AUTH_KEY } });
    SHARED.set('cfg', { url: CFG.supabaseUrl, key: CFG.supabaseAnonKey, authKey: AUTH_KEY });   // for the service worker
    const ok = r => { if (r.error) { const e = new Error(r.error.message || 'Something went wrong'); e.code = r.error.code || ''; throw e; } return r.data; };
    // a change sent twice (on a bad connection) comes back as "already there": that's a success
    const dup = e => e && (e.code === '23505' || /duplicate key/i.test(e.message));
    // before supabase/v6-offline.sql the phone may not choose ids or times; then send without them
    const legacyCols = e => e && (e.code === '42501' || /permission denied/i.test(e.message));
    let legacy = false, legacyPay = false;
    // the saved sign-in, read straight from this phone's storage (used when starting with no internet)
    const savedSession = async () => {
      try { const v = JSON.parse((await authStore.getItem(AUTH_KEY)) || 'null'); return v && v.user ? (v.currentSession || v) : null; }
      catch (e) { return null; }
    };
    // a wrong code comes back as null (so the database can count wrong tries); turn that into a friendly error
    const found = (v, msg) => { if (v == null) throw new Error(msg); return v; };
    const back = () => location.origin + location.pathname;
    return {
      mode: 'online', uid: null, user: null,
      async init() {
        let session = null;
        try { session = (await sb.auth.getSession()).data.session; } catch (e) { }
        if (!session) {
          // with no internet, carry on as the player saved on this phone; the sign-in is refreshed once back online
          try { session = ok(await sb.auth.signInAnonymously()).session; } catch (e) { session = await savedSession(); if (!session) throw e; }
        }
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
      // o.id and o.at: the id and time chosen on the phone (an entry made offline keeps when it was made)
      async addEntry(id, amount, note, tag, o = {}) {
        const row = { hoard_id: id, amount, note }; if (tag) row.tag = tag;
        if (!legacy && o.id) row.id = o.id;
        if (!legacy && o.at) row.created_at = o.at;
        try { return num(ok(await sb.from('entries').insert(row).select(ENTRY).single())); }
        catch (e) {
          if (dup(e)) return num({ id: o.id, user_id: this.uid, amount, note, tag: tag || '', created_at: o.at });
          if (!legacy && (o.id || o.at) && legacyCols(e)) { legacy = true; return this.addEntry(id, amount, note, tag); }
          throw e;
        }
      },
      async deleteEntry(eid) { ok(await sb.from('entries').delete().eq('id', eid)); },
      async updateHoard(id, patch) { ok(await sb.from('hoards').update(patch).eq('id', id)); },
      async rename(id, name) { ok(await sb.from('members').update({ display_name: name }).eq('hoard_id', id).eq('user_id', this.uid)); },
      async removeMember(id, uid) { ok(await sb.from('members').delete().eq('hoard_id', id).eq('user_id', uid)); },
      async deleteHoard(id) { ok(await sb.from('hoards').delete().eq('id', id)); },
      async newCode(id) { return ok(await sb.rpc('new_code_for', { h: id })); },
      async care(id, kind) { return ok(await sb.rpc('care_for', { h: id, kind })); },
      async addComment(id, entryId, body, o = {}) {
        const row = { hoard_id: id, entry_id: entryId, body }; if (!legacy && o.id) row.id = o.id;
        try { return ok(await sb.from('comments').insert(row).select('id,entry_id,user_id,body,created_at').single()); }
        catch (e) {
          if (dup(e)) return { id: o.id, entry_id: entryId, user_id: this.uid, body, created_at: new Date().toISOString() };
          if (!legacy && o.id && legacyCols(e)) { legacy = true; return this.addComment(id, entryId, body); }
          throw e;
        }
      },
      async deleteComment(cid) { ok(await sb.from('comments').delete().eq('id', cid)); },
      async react(id, entryId, emoji, on) {
        if (on) { try { ok(await sb.from('reactions').insert({ hoard_id: id, entry_id: entryId, emoji })); } catch (e) { if (!dup(e)) throw e; } }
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
      async addDebt(o) {
        const row = { name: o.name, note: o.note || '', currency: o.currency }; if (o.id) row.id = o.id;
        try { return ok(await sb.from('debts').insert(row).select('id').single()).id; } catch (e) { if (dup(e)) return o.id; throw e; }
      },
      async updateDebt(id, patch) { ok(await sb.from('debts').update(patch).eq('id', id)); },
      async deleteDebt(id) { ok(await sb.from('debts').delete().eq('id', id)); },
      async addDebtEntry(debtId, kind, amount, note, when, o = {}) {
        const row = { debt_id: debtId, kind, amount, note: note || '' }; if (when) row.created_at = when; if (o.id) row.id = o.id;
        try { ok(await sb.from('debt_entries').insert(row)); } catch (e) { if (!dup(e)) throw e; }
      },
      async deleteDebtEntry(id) { ok(await sb.from('debt_entries').delete().eq('id', id)); },
      /* ----- the Master of Coin's book (private to you): one document per person ----- */
      // before supabase/v7-coin.sql there's no table for it; then the book stays on this phone ({ local: true })
      async getBook() {
        const r = await sb.from('coin_books').select('book,updated_at').maybeSingle();
        if (r.error) { if (/does not exist|schema cache|PGRST205/i.test(r.error.message + ' ' + r.error.code)) return { local: true }; ok(r); }
        return r.data ? { book: r.data.book, at: r.data.updated_at } : { book: null, at: null };
      },
      async saveBook(book, at) {
        const r = await sb.from('coin_books').upsert({ user_id: this.uid, book, updated_at: at }, { onConflict: 'user_id' });
        if (r.error && /does not exist|schema cache|PGRST205/i.test(r.error.message + ' ' + r.error.code)) return { local: true };
        ok(r);
      },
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
      async addTabPayment(tabId, personId, amount, note, o = {}) {
        const row = { tab_id: tabId, person_id: personId, amount, note: note || '' }; if (o.id && !legacyPay) row.id = o.id;
        try { ok(await sb.from('tab_payments').insert(row)); }
        catch (e) {
          if (dup(e)) return;
          if (row.id && legacyCols(e)) { legacyPay = true; return this.addTabPayment(tabId, personId, amount, note); }
          throw e;
        }
      },
      async deleteTabPayment(id) { ok(await sb.from('tab_payments').delete().eq('id', id)); },
      async confirmTabPayment(id) { ok(await sb.from('tab_payments').update({ confirmed: true }).eq('id', id)); },
      subscribeTabs(cb) {
        const ch = sb.channel('tabs-' + this.uid);
        ['tabs', 'tab_people', 'tab_items', 'tab_payments'].forEach(t => ch.on('postgres_changes', { event: '*', schema: 'public', table: t }, cb));
        ch.subscribe();
        return () => sb.removeChannel(ch);
      },
      // make sure the sign-in is fresh before sending queued changes
      async wake() { const { data } = await sb.auth.getSession(); if (!data.session) await sb.auth.refreshSession(); },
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
      /* ----- the Master of Coin's book ----- */
      async getBook() { return { book: db.book || null, at: db.bookAt || null }; },
      async saveBook(book, at) { db.book = JSON.parse(JSON.stringify(book)); db.bookAt = at || now(); save(); },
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

  /* ---------- offline: a copy of your data on this phone, and a queue of changes made without internet ----------
     Reads come from Supabase when it can be reached, and are saved on the phone each time; with no connection the
     saved copy is shown instead. Coins in and out, comments, reactions, feeding and playing, and debt book changes
     made offline wait in a queue (the "outbox") and are sent, in order, as soon as the connection is back.
     Everything else (new jars, invites, settings) needs a connection and says so. */
  function KV(name) {   // a tiny key-value store in IndexedDB, with memory as a fallback
    const mem = new Map();
    let dbp = null;
    const open = () => dbp || (dbp = new Promise((ok, no) => {
      if (typeof indexedDB === 'undefined') return no(new Error('no IndexedDB'));
      const r = indexedDB.open(name, 1);
      r.onupgradeneeded = () => r.result.createObjectStore('kv');
      r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error);
    }).catch(() => null));
    const run = async (mode, fn) => {
      const db = await open(); if (!db) throw new Error('no IndexedDB');
      return new Promise((ok, no) => { const t = db.transaction('kv', mode), q = fn(t.objectStore('kv')); t.oncomplete = () => ok(q.result); t.onerror = () => no(t.error); });
    };
    return {
      async get(k) { try { const v = await run('readonly', st => st.get(k)); return v === undefined ? (mem.has(k) ? mem.get(k) : null) : v; } catch (e) { return mem.has(k) ? mem.get(k) : null; } },
      async set(k, v) { mem.set(k, v); try { await run('readwrite', st => st.put(v, k)); } catch (e) { } },
      async del(k) { mem.delete(k); try { await run('readwrite', st => st.delete(k)); } catch (e) { } }
    };
  }
  const SHARED = KV('hoardling');   // shared with the service worker (same database and store names in sw.js)
  // the outbox is shared with the service worker too, so only one of them works on it at a time
  const withLock = f => (navigator.locks && navigator.locks.request ? navigator.locks.request('hoardling-outbox', f) : f());
  const OFFLINE = 'You’re offline. This needs an internet connection; try again when you’re back online.';
  const isNet = e => typeof navigator !== 'undefined' && navigator.onLine === false
    || /failed to fetch|fetch failed|networkerror|network request failed|load failed|err_internet|err_network|internet connection appears|timed? ?out|aborted/i.test(String(e && (e.message || e)));
  const isAuth = e => /jwt|refresh token|invalid claim|not authenticated|401/i.test(String(e && (e.message || e)));
  const copy = v => JSON.parse(JSON.stringify(v));

  function OfflineStore(base) {
    const kv = SHARED, st = Object.create(base), subs = new Set(), inflight = {};
    let uid = null, outbox = [], syncing = false, netDown = false, waitUntil = 0, timer = 0, lastOk = 0;
    const key = k => uid + ':' + k;
    const persist = () => kv.set(key('outbox'), outbox);
    const reload = async () => { outbox = (await kv.get(key('outbox'))) || []; };
    const status = () => ({ online: navigator.onLine !== false && !netDown, pending: outbox.length, syncing, lastOk });
    const emit = ev => subs.forEach(f => { try { f(status(), ev || {}); } catch (e) { } });
    const seen = () => { lastOk = Date.now(); kv.set(key('lastOk'), lastOk); };
    const up = () => { seen(); if (netDown) { netDown = false; emit(); flush(); } };
    const down = () => { if (!netDown) { netDown = true; emit(); } };

    // ----- how each queued change is sent -----
    const RUN = {
      addEntry: a => base.addEntry(a.h, a.amount, a.note, a.tag, { id: a.id, at: a.at }),
      deleteEntry: a => base.deleteEntry(a.id),
      addComment: a => base.addComment(a.h, a.entry, a.body, { id: a.id }),
      deleteComment: a => base.deleteComment(a.id),
      react: a => base.react(a.h, a.entry, a.emoji, a.on),
      care: a => base.care(a.h, a.kind),
      addDebt: a => base.addDebt({ id: a.id, name: a.name, note: a.note, currency: a.currency }),
      addDebtEntry: a => base.addDebtEntry(a.debt, a.kind, a.amount, a.note, a.when, { id: a.id }),
      deleteDebtEntry: a => base.deleteDebtEntry(a.id),
      deleteDebt: a => base.deleteDebt(a.id),
      rename: a => base.rename(a.h, a.name),
      addTabPayment: a => base.addTabPayment(a.tab, a.person, a.amount, a.note, { id: a.id }),
      deleteTabPayment: a => base.deleteTabPayment(a.id),
      confirmTabPayment: a => base.confirmTabPayment(a.id),
      saveBook: a => base.saveBook(a.book, a.at)
    };
    // the changes that belong to an entry (or a debt) that never made it, or was taken back before it was sent
    const deps = (id, it) => it.a.entry === id || it.a.debt === id || (it.a.id === id && it.op !== 'addEntry' && it.op !== 'addDebt');
    function remap(from, to) { outbox.forEach(it => { ['id', 'entry', 'debt'].forEach(k => { if (it.a[k] === from) it.a[k] = to; }); }); }

    // change the outbox safely: take the lock, read the latest copy (the service worker may have sent some), change, save
    const mutate = fn => withLock(async () => { await reload(); const r = fn(); await persist(); emit(); return r; });
    async function enqueue(op, a) {
      await mutate(() => outbox.push({ k: uuid(), op, a, at: new Date().toISOString(), made: Date.now() }));
      kick();
      // ask the phone to wake the service worker when the connection is back, even if the app is closed by then
      try { if (navigator.serviceWorker) navigator.serviceWorker.ready.then(r => r.sync && r.sync.register('hoardling-outbox')).catch(() => { }); } catch (e) { }
    }
    // send now if the queue is empty and there's a connection; otherwise (or if the connection drops) queue it
    async function send(op, a) {
      if (!outbox.length && navigator.onLine !== false && !netDown) {
        try { const r = await RUN[op](a); up(); return r; }
        catch (e) { if (!isNet(e)) throw e; down(); }
      }
      await enqueue(op, a);
      return null;
    }
    function kick(ms = 0) { clearTimeout(timer); timer = setTimeout(flush, ms); }
    async function flush() {
      if (syncing || navigator.onLine === false || Date.now() < waitUntil) return;
      syncing = true;
      let synced = 0; const rejected = [];
      try { await withLock(async () => {
        await reload();
        if (!outbox.length) return;
        emit();
        try { await base.wake(); } catch (e) { if (isNet(e)) { down(); return; } }
        while (outbox.length) {
          const it = outbox[0];
          try {
            const r = await RUN[it.op](it.a);
            let ref = it.a.id;
            if (it.op === 'addEntry' && r && r.id && r.id !== it.a.id) { remap(it.a.id, r.id); ref = r.id; }   // before the v6 update the server picks the id
            outbox.shift(); synced++; await persist(); up();
            (it.notify || []).forEach(n => { try { base.notify(n[0], n[1], n[2] === it.a.id ? ref : n[2], n[3]); } catch (e) { } });
          } catch (e) {
            if (isNet(e)) { down(); break; }
            if (isAuth(e)) { try { await base.wake(); } catch (x) { } kick(15000); break; }       // keep it; try again shortly
            if (/slow down/i.test(e.message)) { waitUntil = Date.now() + 61000; kick(62000); break; }
            // the server said no (for example, not enough coins in the jar any more): drop it, and what hung on it
            outbox.shift();
            if (it.op === 'addEntry' || it.op === 'addDebt') outbox = outbox.filter(x => !deps(it.a.id, x));
            await persist();
            if (it.op !== 'care') rejected.push({ op: it.op, a: it.a, msg: e.message });
          }
        }
      }); } finally {
        syncing = false;
        emit(synced || rejected.length ? { synced, rejected } : null);
      }
    }
    // what the service worker sent (or couldn't) while the app was closed
    async function notices() {
      const n = await kv.get(key('notices'));
      if (n && (n.synced || (n.rejected && n.rejected.length))) { await kv.del(key('notices')); emit({ synced: n.synced || 0, rejected: n.rejected || [], background: true }); }
    }

    // ----- what the queue changes in the saved copy -----
    function overlayLoad(d, hid) {
      d = copy(d);
      outbox.forEach(it => {
        const a = it.a; if (a.h && a.h !== hid) return;
        if (it.op === 'addEntry' && !d.entries.some(e => e.id === a.id)) d.entries.push({ id: a.id, user_id: uid, amount: a.amount, note: a.note, tag: a.tag || '', created_at: a.at, pending: true });
        if (it.op === 'deleteEntry') { d.entries = d.entries.filter(e => e.id !== a.id); }
        if (it.op === 'addComment' && !d.comments.some(c => c.id === a.id)) d.comments.push({ id: a.id, entry_id: a.entry, user_id: uid, body: a.body, created_at: it.at, pending: true });
        if (it.op === 'deleteComment') d.comments = d.comments.filter(c => c.id !== a.id);
        if (it.op === 'react') {
          d.reactions = d.reactions.filter(r => !(r.entry_id === a.entry && r.user_id === uid && r.emoji === a.emoji));
          if (a.on) d.reactions.push({ entry_id: a.entry, user_id: uid, emoji: a.emoji });
        }
        if (it.op === 'care') { if (a.kind === 'feed') { d.hoard.fed_at = it.at; d.hoard.fed_by = uid; } else { d.hoard.played_at = it.at; d.hoard.played_by = uid; } }
        if (it.op === 'rename' && d.members) d.members.forEach(m => { if (m.user_id === uid) m.display_name = a.name; });
      });
      d.entries.sort((x, y) => String(y.created_at).localeCompare(String(x.created_at)));
      return d;
    }
    function overlayDebts(list) {
      list = copy(list);
      outbox.forEach(it => {
        const a = it.a;
        if (it.op === 'addDebt' && !list.some(d => d.id === a.id)) list.push({ id: a.id, owner: uid, name: a.name, note: a.note || '', currency: a.currency, created_at: it.at, entries: [], pending: true });
        if (it.op === 'addDebtEntry') { const d = list.find(x => x.id === a.debt); if (d && !d.entries.some(e => e.id === a.id)) d.entries.push({ id: a.id, debt_id: a.debt, kind: a.kind, amount: a.amount, note: a.note || '', created_at: a.when || it.at, pending: true }); }
        if (it.op === 'deleteDebtEntry') list.forEach(d => { d.entries = d.entries.filter(e => e.id !== a.id); });
        if (it.op === 'deleteDebt') list = list.filter(d => d.id !== a.id);
      });
      list.forEach(d => d.entries.sort((x, y) => String(x.created_at).localeCompare(String(y.created_at))));
      return list;
    }
    function overlayTabs(list) {
      list = copy(list);
      outbox.forEach(it => {
        const a = it.a, t = list.find(x => x.id === a.tab);
        if (it.op === 'addTabPayment' && t && !t.payments.some(p => p.id === a.id)) t.payments.push({ id: a.id, tab_id: a.tab, person_id: a.person, amount: a.amount, note: a.note || '', created_by: uid, confirmed: t.created_by === uid, created_at: it.at, pending: true });
        if (it.op === 'deleteTabPayment') list.forEach(x => { x.payments = x.payments.filter(p => p.id !== a.id); });
        if (it.op === 'confirmTabPayment') list.forEach(x => x.payments.forEach(p => { if (p.id === a.id) p.confirmed = true; }));
      });
      return list;
    }
    // Read from Supabase and save a copy; with no connection, use the copy. With `fast`, show the saved copy straight
    // away and update it quietly in the background (the app hears about it through a "fresh" event).
    function revalidate(name, fetcher) {
      if (inflight[name]) return inflight[name];
      return (inflight[name] = fetcher()
        .then(async v => { await kv.set(key('c:' + name), v); await kv.set(key('t:' + name), Date.now()); up(); emit({ fresh: name }); return v; })
        .catch(e => { if (isNet(e)) down(); return null; })
        .finally(() => { delete inflight[name]; }));
    }
    async function cached(name, fetcher, missing, fast) {
      if (fast) { const v = await kv.get(key('c:' + name)); if (v !== null && v !== undefined) { revalidate(name, fetcher); return v; } }
      try { const v = await fetcher(); await kv.set(key('c:' + name), v); await kv.set(key('t:' + name), Date.now()); up(); return v; }
      catch (e) {
        if (!isNet(e)) throw e;
        down();
        const v = await kv.get(key('c:' + name));
        if (v === null || v === undefined) throw new Error(missing || OFFLINE);
        return v;
      }
    }
    // if a change taken back is still in the queue, just remove it from the queue
    function unqueue(op, id) {
      return mutate(() => {
        const i = outbox.findIndex(it => it.op === op && it.a.id === id);
        if (i < 0) return false;
        outbox.splice(i, 1); outbox = outbox.filter(x => !deps(id, x)); return true;
      });
    }

    // everything else asks Supabase directly, and says plainly when there's no connection
    Object.keys(base).forEach(k => {
      const f = base[k];
      if (typeof f !== 'function' || f.constructor.name !== 'AsyncFunction') return;
      st[k] = async (...a) => { try { const r = await f.apply(base, a); up(); return r; } catch (e) { if (isNet(e)) { down(); throw new Error(OFFLINE); } throw e; } };
    });
    Object.assign(st, {
      async init() {
        uid = await base.init();
        await reload();
        lastOk = (await kv.get(key('lastOk'))) || 0;
        addEventListener('online', () => { netDown = false; emit(); kick(400); });
        addEventListener('offline', () => emit());
        document.addEventListener('visibilitychange', async () => { if (!document.hidden) { await reload(); emit(); notices(); kick(300); } });
        if (navigator.serviceWorker) navigator.serviceWorker.addEventListener('message', e => { if (e.data && e.data.type === 'hoardling-sync') kick(100); });
        setInterval(() => { if (outbox.length) flush(); }, 20000);
        kick(800); setTimeout(notices, 1500);
        // ask the phone not to clear the offline copy when it's short of space (granted by itself for installed apps)
        try { if (navigator.storage && navigator.storage.persist) navigator.storage.persisted().then(p => p || navigator.storage.persist()).catch(() => { }); } catch (e) { }
        // in the background: save the debt book, the tavern tabs and every jar you're in (not just the one you open),
        // so they all open offline later. A jar saved in the last 6 hours isn't downloaded again.
        setTimeout(async () => {
          if (!status().online) return;
          st.listDebts().catch(() => { }); st.listTabs().catch(() => { }); st.getBook().catch(() => { });
          try {
            for (const h of await base.listHoards()) {
              const t = await kv.get(key('t:load:' + h.id));
              if (!t || Date.now() - t > 6 * 3600e3) await cached('load:' + h.id, () => base.load(h.id)).catch(() => { });
            }
          } catch (e) { }
        }, 4000);
        return uid;
      },
      async listHoards(o = {}) {
        const list = await cached('hoards', () => base.listHoards(), null, o.fast);
        // forget the saved copies of jars you've left
        const was = (await kv.get(key('jars'))) || [], now = list.map(h => h.id);
        was.filter(id => !now.includes(id)).forEach(id => { kv.del(key('c:load:' + id)); kv.del(key('t:load:' + id)); });
        kv.set(key('jars'), now);
        return list;
      },
      // o.fast: show the saved copy now and update quietly; o.saved: only the saved copy (after a "fresh" event)
      async load(id, o = {}) {
        const d = o.saved ? await kv.get(key('c:load:' + id))
          : await cached('load:' + id, () => base.load(id), 'You’re offline, and this jar hasn’t been opened on this phone yet. Open it once with internet and it will work offline after that.', o.fast);
        return d ? overlayLoad(d, id) : d;
      },
      listDebts: async (o = {}) => overlayDebts(await cached('debts', () => base.listDebts(), 'You’re offline, and the debt book hasn’t been opened on this phone yet. Open it once with internet and it will work offline after that.', o.fast)),
      listTabs: async (o = {}) => overlayTabs(await cached('tabs', () => base.listTabs(), 'You’re offline, and your tavern tabs haven’t been loaded on this phone yet. Open them once with internet and they will work offline after that.', o.fast)),
      async rename(h, name) { await send('rename', { h, name }); },
      // The Master of Coin's book. The phone's own copy is always kept (key "book"), so it opens and changes offline;
      // the server copy wins only if it's newer (changed on another phone). Only the newest unsent change is queued.
      async getBook(o = {}) {
        const mine = await kv.get(key('book'));
        let srv = null;
        try { srv = await cached('book', () => base.getBook(), 'You’re offline, and the Master of Coin hasn’t been opened on this phone yet. Open it once with internet and it will work offline after that.', o.fast); }
        catch (e) { if (!mine) throw e; }
        const local = !!(srv && srv.local);
        if (srv && !local && srv.book && (!mine || !mine.at || Date.parse(srv.at) > Date.parse(mine.at))) {
          await kv.set(key('book'), { book: srv.book, at: srv.at });
          return { book: copy(srv.book), at: srv.at, local };
        }
        return mine ? { book: copy(mine.book), at: mine.at, local } : { book: null, at: null, local };
      },
      async saveBook(book) {
        const a = { book: copy(book), at: new Date().toISOString() };
        await kv.set(key('book'), a);
        await mutate(() => { outbox = outbox.filter(it => it.op !== 'saveBook'); });
        const r = await send('saveBook', a);
        return { local: !!(r && r.local) };
      },
      async addTabPayment(tab, person, amount, note) { await send('addTabPayment', { id: uuid(), tab, person, amount, note: note || '' }); },
      async deleteTabPayment(id) { if (await unqueue('addTabPayment', id)) return; await send('deleteTabPayment', { id }); },
      async confirmTabPayment(id) { await send('confirmTabPayment', { id }); },
      async addEntry(h, amount, note, tag) {
        const a = { h, amount, note: note || '', tag: tag || '', id: uuid(), at: new Date().toISOString() };
        const r = await send('addEntry', a);
        return r || num({ id: a.id, user_id: uid, amount, note: a.note, tag: a.tag, created_at: a.at, pending: true });
      },
      async deleteEntry(id) { if (await unqueue('addEntry', id)) return; await send('deleteEntry', { id }); },
      async addComment(h, entry, body) {
        const a = { h, entry, body, id: uuid() };
        return (await send('addComment', a)) || { id: a.id, entry_id: entry, user_id: uid, body, created_at: new Date().toISOString(), pending: true };
      },
      async deleteComment(id) { if (await unqueue('addComment', id)) return; await send('deleteComment', { id }); },
      async react(h, entry, emoji, on) {
        // taking back a reaction that hasn't been sent yet just cancels it
        const cancelled = await mutate(() => {
          const i = outbox.findIndex(it => it.op === 'react' && it.a.entry === entry && it.a.emoji === emoji);
          if (i >= 0 && outbox[i].a.on !== on) { outbox.splice(i, 1); return true; }
          return false;
        });
        if (!cancelled) await send('react', { h, entry, emoji, on });
      },
      async care(h, kind) {
        // the phone checks the timers too, so feeding twice offline is caught straight away
        const d = await kv.get(key('c:load:' + h)), last = d ? overlayLoad(d, h).hoard[kind === 'feed' ? 'fed_at' : 'played_at'] : null;
        if (last && Date.now() - Date.parse(last) < (kind === 'feed' ? 4 : 2) * 3600e3) throw new Error(kind === 'feed' ? 'Already full! Try again in a little while.' : 'Too tired to play again just yet.');
        const r = await send('care', { h, kind });
        return r || new Date().toISOString();
      },
      async addDebt(o) { const a = { id: uuid(), name: o.name, note: o.note || '', currency: o.currency }; await send('addDebt', a); return a.id; },
      async addDebtEntry(debt, kind, amount, note, when) { await send('addDebtEntry', { id: uuid(), debt, kind, amount, note: note || '', when: when || null }); },
      async deleteDebtEntry(id) { if (await unqueue('addDebtEntry', id)) return; await send('deleteDebtEntry', { id }); },
      async deleteDebt(id) { if (await unqueue('addDebt', id)) return; await send('deleteDebt', { id }); },
      // a push to the party about a change that's still queued goes out once the change is sent
      notify(hoard, type, ref, extra) {
        if (!outbox.length && status().online) return base.notify(hoard, type, ref, extra);
        mutate(() => {
          const last = outbox[outbox.length - 1];
          if (last && Date.now() - last.made < 3000) { (last.notify = last.notify || []).push([hoard, type, ref, extra]); return true; }
          return false;
        }).then(attached => { if (!attached && status().online) base.notify(hoard, type, ref, extra); }).catch(() => { });
      },
      async signOut() {
        if (outbox.length) throw new Error(`${outbox.length} change${outbox.length === 1 ? ' hasn’t' : 's haven’t'} reached the server yet. Connect to the internet first, so ${outbox.length === 1 ? 'it isn’t' : 'they aren’t'} lost.`);
        return base.signOut();
      },
      status, onStatus(f) { subs.add(f); return () => subs.delete(f); }, sync: () => flush()
    });
    return st;
  }

  window.makeStore = () => (online ? OfflineStore(SupaStore()) : LocalStore());
})();
