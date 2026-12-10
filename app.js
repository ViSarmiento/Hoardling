/* Hoardling app */
(function () {
  const $ = id => document.getElementById(id);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const pick = a => a[Math.floor(Math.random() * a.length)];

  const SP = {
    dragon: { t: 'Dragon', nm: 'Ember', st: ['Pearl egg', 'Wyrmling', 'Drakelet', 'Young dragon', 'Great dragon', 'Elder wyrm'], blurb: 'Sits on gold. Grows antlers, wings and a crown.' },
    wolf: { t: 'Dire wolf', nm: 'Fenrick', st: ['Moonstone egg', 'Pup', 'Cub', 'Young wolf', 'Dire wolf', 'Frost alpha'], blurb: 'Loyal to the pack. Earns a scarf and a satchel.' },
    phoenix: { t: 'Phoenix', nm: 'Cinder', st: ['Cinder egg', 'Chick', 'Fledgling', 'Firebird', 'Phoenix', 'Sunborn phoenix'], blurb: 'Born of embers. Grows wings of living flame.' }
  };
  const CUR = { PHP: { l: 'Philippine peso (₱)', c: [20, 50, 100, 500], g: 10000 }, USD: { l: 'US dollar ($)', c: [1, 5, 10, 20], g: 500 }, EUR: { l: 'Euro (€)', c: [1, 5, 10, 20], g: 500 }, GBP: { l: 'Pound (£)', c: [1, 5, 10, 20], g: 500 }, JPY: { l: 'Yen (¥)', c: [100, 500, 1000, 5000], g: 50000 }, GP: { l: 'Gold pieces (gp)', c: [10, 50, 100, 500], g: 1000 } };
  const T = [0, .05, .2, .45, .75, 1], K = [0, .74, .86, .98, 1.1, 1.2];
  const COLORS = ['#e0533b', '#3f8fbf', '#5aa469', '#d99a2b', '#9b6ad1', '#d9668f', '#3fa59b', '#8c6b4f'];
  const SAY = {
    dragon: { 4: ['Shinies! The hoard grows.', '*curls around the chest, purring like a forge*', 'A fine haul. I approve.'], 3: ['A dragon is patient. Mostly.', '*counts the coins again, just to be sure*'], 2: ['The hoard looks lighter than I remember.', '*sniffs your coin purse*'], 1: ['*snoozing on the chest… zzz*', '*mumbles about coins in its sleep*'], pet: ['*a pleased rumble*', '*nudges your hand toward the jar*'] },
    wolf: { 4: ['Awoo! The pack is fed.', '*tail thumps the table*'], 3: ['*sniffs the jar hopefully*', 'A good hunt this week.'], 2: ['*stares at the jar. Then at you.*', 'The den is quiet. Too quiet.'], 1: ['*fast asleep, one ear twitching*', '*dreaming of a full jar*'], pet: ['*leans its whole weight on you*', '*a soft huff and a wag*'] },
    phoenix: { 4: ['My flames burn bright!', '*a happy trill that warms the room*'], 3: ['Warm embers, warm heart.', '*preens a glowing feather*'], 2: ['My fire flickers… a coin would help.', '*feathers dim to a low glow*'], 1: ['*dozing, embers turned down low*', '*a sleepy little peep*'], pet: ['*a warm trill*', '*tucks a wing over your hand*'] }
  };
  const MOOD = { 4: 'Overjoyed', 3: 'Content', 2: 'Peckish', 1: 'Sleepy' };

  const S = { store: null, uid: null, hoards: [], id: null, data: null, dir: 1, tab: 'ledger', filter: 'all', shown: 30, unsub: null, stageSeen: {}, species: 'dragon', sky: null };

  /* ---------- helpers ---------- */
  const cur = () => (S.data ? S.data.hoard.currency : 'PHP');
  function fmt(v, c = cur()) {
    if (c === 'GP') return Math.round(v).toLocaleString() + ' gp';
    const d = Math.abs(v % 1) < .005 ? 0 : 2;
    try { return new Intl.NumberFormat(undefined, { style: 'currency', currency: c, minimumFractionDigits: d, maximumFractionDigits: d }).format(v); } catch (e) { return v.toFixed(d); }
  }
  function sym(c) { if (c === 'GP') return 'gp'; try { return new Intl.NumberFormat(undefined, { style: 'currency', currency: c }).formatToParts(0).find(p => p.type === 'currency').value; } catch (e) { return c; } }
  const colorOf = uid => { let h = 0; for (const ch of String(uid)) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return COLORS[h % COLORS.length]; };
  const nameOf = uid => { const m = S.data.members.find(m => m.user_id === uid); return m ? m.display_name : 'Former member'; };
  const an = w => (/^[AEIOU]/i.test(w) ? 'an ' : 'a ') + w;
  const heart = on => `<svg viewBox="0 0 18 16" aria-hidden="true"><path d="M9 15C2 10 0 7 0 4.5A4.5 4.5 0 0 1 9 3A4.5 4.5 0 0 1 18 4.5C18 7 16 10 9 15Z" fill="${on ? '#e0473a' : 'var(--line)'}" stroke="#3d2a1f" stroke-width="1.5"/></svg>`;
  const dateTxt = iso => new Date(iso).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });

  function calc() {
    const { hoard, entries } = S.data, goal = Number(hoard.goal) || 1;
    let xp = 0, bal = 0, out = 0, last = 0, lastBy = null;
    const per = {};
    for (const e of entries) {
      bal += e.amount;
      if (e.amount > 0) { xp += e.amount; per[e.user_id] = (per[e.user_id] || 0) + e.amount; const t = Date.parse(e.created_at); if (t > last) { last = t; lastBy = e.user_id; } }
      else out -= e.amount;
    }
    const f = xp / goal; let st = 0; T.forEach((t, i) => { if (f >= t) st = i; });
    let mood = 2; if (last) { const d = (Date.now() - last) / 864e5; mood = d < 2 ? 4 : d < 5 ? 3 : d < 10 ? 2 : 1; }
    return { xp, bal, out, f, st, goal, last, lastBy, per, mood };
  }

  /* ---------- toast + modal ---------- */
  let tT;
  function toast(msg, undo) {
    $('tTxt').textContent = msg; $('tUndo').hidden = !undo;
    $('tUndo').onclick = async () => { $('toast').hidden = true; try { await undo(); } catch (e) { toast(e.message); } };
    $('toast').hidden = false; clearTimeout(tT); tT = setTimeout(() => { $('toast').hidden = true; }, 6000);
  }
  function grewModal(from, to, byOther) {
    const sp = S.data.hoard.species, st = SP[sp].st, pet = S.data.hoard.pet_name;
    $('lSvg').setAttribute('viewBox', '-125 -222 250 232');
    $('lSvg').innerHTML = Art.creature(sp, to, 'happy');
    $('lH').textContent = from === 0 ? 'The egg hatched!' : `${pet} grew!`;
    $('lP').textContent = (from === 0 ? `Meet ${pet} the ${st[to]}.` : `${pet} is now ${an(st[to])}.`) + (byOther ? ` Thanks to ${byOther}’s coins.` : '');
    setTimeout(() => { $('lvl').hidden = false; $('lOk').focus(); }, from === 0 ? 1700 : 500);
  }
  $('lOk').onclick = () => { $('lvl').hidden = true; };

  /* ---------- scene ---------- */
  const CHEST_EGG = 235, NEST_X = 430, CHEST_X = 330, creatureX = k => 100 + 72 * k;
  function renderScene(animate) {
    const h = S.data.hoard, c = calc(), sp = h.species, scene = $('scene');
    if (!animate) scene.classList.add('still');
    const sky = Art.skyMode(new Date().getHours());
    if (sky !== S.sky) { $('room').innerHTML = Art.room(sky); S.sky = sky; }
    if (!$('luteG').firstChild) $('luteG').innerHTML = `<g class="lute">${Art.lute()}</g>`;
    const mode = S.petUntil > Date.now() ? 'happy' : c.mood === 1 && !S.music ? 'sleep' : 'open';
    const port = c.st === 0 ? ['-56 -110 112 116', Art.egg(sp, 0)] : [Art.PORTRAIT[sp], Art.creature(sp, c.st, mode === 'sleep' ? 'sleep' : 'open')];
    $('poster').innerHTML = Art.poster('', [port[0], port[1], esc(h.pet_name) + ' ♡']);
    const nextPct = c.st < 5 ? Math.floor(clamp((c.xp - c.goal * T[c.st]) / (c.goal * (T[c.st + 1] - T[c.st])), 0, .99) * 100) + '%' : 'MAX';
    $('sign').innerHTML = Art.sign(nextPct, c.st < 5 ? 'to ' + esc(SP[sp].st[c.st + 1]) : 'legendary!');
    const nest = $('nestG');
    nest.innerHTML = `<g transform="translate(${NEST_X} 414)">${Art.nest()}<g transform="translate(0 -4) scale(1.25)"><g class="bob egg">${Art.egg(sp, clamp(c.f / .05, 0, 1))}</g></g></g>`;
    nest.style.opacity = c.st === 0 ? 1 : 0; nest.style.pointerEvents = c.st === 0 ? '' : 'none';
    $('chestG').style.transform = `translate(${c.st === 0 ? CHEST_EGG : CHEST_X}px, 414px)`;
    $('chestIn').innerHTML = Art.chest(c.bal / c.goal);
    if (c.st > 0) {
      const k = K[c.st], pop = animate === 'hatch' ? ' class="pop" style="animation-delay:1.1s;transform-box:fill-box;transform-origin:50% 100%"' : '';
      $('cBack').innerHTML = `<g${pop}><g transform="translate(${creatureX(k).toFixed(1)} -6) scale(${k})"><g class="bob">${Art.creature(sp, c.st, mode)}</g>${mode === 'sleep' ? '<text class="zzz" x="62" y="-196">z Z</text>' : ''}</g></g>`;
      $('cBack').setAttribute('aria-label', `Pet ${h.pet_name}`);
    } else $('cBack').innerHTML = '';
    if (!animate) requestAnimationFrame(() => requestAnimationFrame(() => scene.classList.remove('still')));
  }
  function hop() { document.querySelectorAll('#scene .bob').forEach(b => { b.classList.remove('hop'); void b.getBoundingClientRect(); b.classList.add('hop'); setTimeout(() => b.classList.remove('hop'), 650); }); }
  function coinDrop() {
    let s = ''; for (let i = 0; i < 6; i++) s += `<g class="drop" style="animation-delay:${i * 80}ms"><ellipse cx="${-30 + i * 14}" cy="-96" rx="8" ry="3.6" fill="#ffd966" stroke="#3d2a1f" stroke-width="2"/></g>`;
    $('fx').innerHTML = s; setTimeout(() => { $('fx').innerHTML = ''; }, 1600);
  }
  function headAt() { const c = calc(); return c.st ? [CHEST_X + creatureX(K[c.st]), 414 - 185 * K[c.st]] : [NEST_X, 300]; }
  function hearts() {
    const [x, y] = headAt();
    $('hearts').innerHTML = [0, 1, 2].map(i => `<g class="heartfx" style="animation-delay:${i * 150}ms"><path transform="translate(${x - 30 + i * 22} ${y - i * 8}) scale(1.1)" d="M9 15C2 10 0 7 0 4.5A4.5 4.5 0 0 1 9 3A4.5 4.5 0 0 1 18 4.5C18 7 16 10 9 15Z" fill="#f07b8a" stroke="#3d2a1f" stroke-width="2"/></g>`).join('');
    setTimeout(() => { $('hearts').innerHTML = ''; }, 1700);
  }
  // speech bubble inside the room, like a thought from the creature
  let bT;
  function bubble(text) {
    if (!S.data) return;
    $('bName').textContent = S.data.hoard.pet_name; $('bTxt').textContent = text;
    const b = $('bubble'); b.hidden = false; b.classList.remove('show'); void b.offsetWidth; b.classList.add('show');
    clearTimeout(bT); bT = setTimeout(() => { b.classList.remove('show'); bT = setTimeout(() => { b.hidden = true; }, 400); }, 4200);
  }
  // eyes follow the pointer
  let lookRaf = 0, lookAt = null;
  function aimEyes() {
    lookRaf = 0;
    document.querySelectorAll('#cBack .look').forEach(g => {
      if (!lookAt) { g.removeAttribute('transform'); return; }
      const r = g.getBoundingClientRect(), dx = lookAt[0] - (r.left + r.width / 2), dy = lookAt[1] - (r.top + r.height / 2), d = Math.hypot(dx, dy) || 1, m = Math.min(1, d / 160);
      g.setAttribute('transform', `translate(${(dx / d * 2.6 * m).toFixed(2)} ${(dy / d * 2 * m).toFixed(2)})`);
    });
  }
  window.addEventListener('pointermove', e => { lookAt = [e.clientX, e.clientY]; if (!lookRaf) lookRaf = requestAnimationFrame(aimEyes); }, { passive: true });
  document.addEventListener('pointerleave', () => { lookAt = null; if (!lookRaf) lookRaf = requestAnimationFrame(aimEyes); });

  /* ---------- render ---------- */
  function line(c) {
    const sp = S.data.hoard.species;
    if (c.st === 0) return pick(c.f / .05 > .5 ? ['*tap… tap… something stirs inside*', '*a crack glows in the lantern light*'] : ['*the egg sits warm in the nest*', '*the egg rocks, just a little*']);
    if (c.lastBy && c.lastBy !== S.uid && Date.now() - c.last < 2 * 864e5) return `${nameOf(c.lastBy)} dropped coins in! *happy wiggle*`;
    if (!c.last) return SAY[sp][3][0];
    return pick(SAY[sp][c.mood]);
  }
  function render(opts = {}) {
    const h = S.data.hoard, c = calc(), sp = h.species, info = SP[sp];
    renderScene(opts.animate);
    $('petName').textContent = h.pet_name;
    $('petStage').textContent = `${info.st[c.st]} · ${h.name}`;
    $('moodHearts').innerHTML = c.st ? [1, 2, 3, 4].map(i => heart(i <= c.mood)).join('') : '';
    $('moodTxt').textContent = c.st ? MOOD[c.mood] : 'Keeping warm';
    if (!opts.keepSay) $('say').textContent = opts.say || line(c);
    $('bal').textContent = fmt(Math.max(0, c.bal));
    $('barF').style.width = clamp(c.f, 0, 1) * 100 + '%';
    $('bar').querySelectorAll('b').forEach(b => b.remove());
    T.slice(1, 5).forEach(t => { const b = document.createElement('b'); b.style.left = t * 100 + '%'; $('bar').appendChild(b); });
    $('growTxt').textContent = c.st < 5 ? `${fmt(c.goal * T[c.st + 1] - c.xp)} more to become ${an(info.st[c.st + 1])}. Grown on ${fmt(c.xp)} of ${fmt(c.goal)}.` : `Fully grown on ${fmt(c.xp)}. Every coin now adds to its legend.`;
    $('sym').textContent = sym(h.currency);
    $('chips').innerHTML = CUR[h.currency].c.map(v => `<button type="button" data-v="${v}">+${esc(fmt(v))}</button>`).join('');
    $('dIn').setAttribute('aria-pressed', S.dir > 0); $('dOut').setAttribute('aria-pressed', S.dir < 0);
    $('go').textContent = S.dir > 0 ? 'Feed the hoard' : 'Take coins out'; $('go').className = 'cta' + (S.dir < 0 ? ' out' : '');
    renderTabs(); renderLedger(c); renderParty(c); renderBestiary(c); renderSettings();
    // switcher
    $('hoardPick').hidden = false;
    $('hoardSel').innerHTML = S.hoards.map(x => `<option value="${esc(x.id)}"${x.id === S.id ? ' selected' : ''}>${esc(x.pet_name)} · ${esc(x.name)}</option>`).join('') + '<option value="__new">Start or join another…</option>';
  }
  function renderTabs() {
    document.querySelectorAll('.tabs [data-tab]').forEach(b => b.setAttribute('aria-selected', b.dataset.tab === S.tab));
    ['ledger', 'party', 'bestiary', 'settings'].forEach(t => { $('p-' + t).hidden = t !== S.tab; });
  }
  const owner = () => S.data.hoard.created_by === S.uid;
  function renderLedger() {
    const all = S.data.entries.filter(e => S.filter === 'all' || e.user_id === S.uid), rows = all.slice(0, S.shown);
    $('fAll').setAttribute('aria-pressed', S.filter === 'all'); $('fMine').setAttribute('aria-pressed', S.filter === 'mine');
    $('ledger').innerHTML = rows.length ? rows.map(e => {
      const n = nameOf(e.user_id), can = e.user_id === S.uid || owner();
      return `<div class="le"><span class="av" style="background:${colorOf(e.user_id)}">${esc(n[0] || '?')}</span><div><b>${esc(e.note || (e.amount > 0 ? 'Coins in' : 'Coins out'))}</b><small>${esc(e.user_id === S.uid ? 'You' : n)} · ${esc(dateTxt(e.created_at))}</small></div><span class="a${e.amount < 0 ? ' o' : ''}">${e.amount > 0 ? '+' : '−'}${esc(fmt(Math.abs(e.amount)))}</span>${can ? `<button type="button" class="x" data-del="${esc(e.id)}" aria-label="Remove entry">×</button>` : '<span></span>'}</div>`;
    }).join('') : `<p class="empty">${S.filter === 'mine' ? 'You haven’t logged any coins yet.' : 'No coins logged yet. Drop some in the jar, then record them above.'}</p>`;
    $('more').hidden = all.length <= S.shown;
  }
  function renderParty(c) {
    const ms = [...S.data.members], tot = c.xp || 1;
    const ids = new Set(ms.map(m => m.user_id)); Object.keys(c.per).forEach(u => { if (!ids.has(u)) ms.push({ user_id: u, display_name: 'Former member', role: 'gone' }); });
    ms.sort((a, b) => (c.per[b.user_id] || 0) - (c.per[a.user_id] || 0));
    $('board').innerHTML = ms.map(m => {
      const v = c.per[m.user_id] || 0, me = m.user_id === S.uid, col = colorOf(m.user_id);
      const rm = owner() && !me && m.role === 'member' ? `<button type="button" class="x" data-rm="${esc(m.user_id)}" aria-label="Remove ${esc(m.display_name)}">×</button>` : '';
      return `<div class="pm"><span class="av" style="background:${col}">${esc(m.display_name[0] || '?')}</span><div><span class="nm">${esc(m.display_name)}</span>${me ? '<span class="tag">you</span>' : ''}${m.role === 'owner' ? '<span class="tag">owner</span>' : ''}</div><span class="end"><span class="amtv">${esc(fmt(v))} · ${Math.round(v / tot * 100)}%</span>${rm}</span><div class="track"><i style="width:${(v / tot * 100).toFixed(1)}%;background:${col}"></i></div></div>`;
    }).join('') + `<p class="small">Taken out so far: ${esc(fmt(c.out))}</p>`;
    $('invCode').textContent = S.data.hoard.invite_code;
    const demo = S.store.mode === 'demo';
    $('invHint').textContent = demo ? 'Invites work once the app is connected to Supabase. This is the code your friends would type:' : 'Friends open the app, choose “Join with a code” and type this:';
    $('newCode').hidden = !owner();
    const me = S.data.members.find(m => m.user_id === S.uid);
    if (document.activeElement !== $('myName')) $('myName').value = me ? me.display_name : '';
  }
  function renderBestiary(c) {
    const sp = S.data.hoard.species;
    $('best').innerHTML = SP[sp].st.map((nm, i) => `<div class="bc${c.st < i ? ' lock' : ''}${c.st === i ? ' now' : ''}"><svg viewBox="${i ? '-125 -222 250 232' : '-80 -122 160 130'}">${i ? Art.creature(sp, i, 'open') : Art.nest() + Art.egg(sp, 0)}</svg><b>${c.st < i ? '???' : esc(nm)}</b><span>${i ? 'at ' + esc(fmt(c.goal * T[i])) : 'start'}</span></div>`).join('');
  }
  function renderSettings() {
    const h = S.data.hoard;
    if (!$('p-settings').contains(document.activeElement)) {
      $('sName').value = h.name; $('sPet').value = h.pet_name; $('sGoal').value = h.goal;
      $('sCur').innerHTML = Object.entries(CUR).map(([k, o]) => `<option value="${k}"${k === h.currency ? ' selected' : ''}>${o.l}</option>`).join('');
    }
    $('leave').textContent = owner() ? 'Delete this hoard for everyone' : 'Leave this hoard';
    const st = S.store;
    if (st.mode === 'demo') $('acct').innerHTML = '<p class="small">Demo mode: saved in this browser only. Connect Supabase (README, step 1) to share hoards and keep them across devices.</p>';
    else if (st.isGuest()) $('acct').innerHTML = `<p class="small">You’re using a guest account tied to this device. Add your email to keep your hoards if you switch phones.</p><form class="inline" id="linkF" style="margin-top:10px"><input class="in" id="linkEmail" type="email" placeholder="you@example.com" required aria-label="Email"><button class="btn">Save account</button></form><p class="small" style="margin-top:12px">Already saved an account on another device?</p><form class="inline" id="signF" style="margin-top:6px"><input class="in" id="signEmail" type="email" placeholder="you@example.com" required aria-label="Email to sign in"><button class="btn">Email me a link</button></form>`;
    else $('acct').innerHTML = `<p class="small">Signed in as <b>${esc(st.email())}</b>.</p><div class="row-btns"><button class="ghost" id="signOut" type="button">Sign out</button></div>`;
    $('installBox').innerHTML = S.installEvt ? '<div class="row-btns"><button class="btn" id="install2" type="button">Install the app</button></div>' : (matchMedia('(display-mode: standalone)').matches ? '<p class="small" style="margin-top:14px">Running as an installed app.</p>' : '<p class="small" style="margin-top:14px">To install: on Android or desktop Chrome, use the menu’s “Install app”. On iPhone, tap Share, then “Add to Home Screen”.</p>');
  }

  /* ---------- data flow ---------- */
  async function refresh(opts = {}) {
    if (!S.id) return;
    const before = S.data && S.data.hoard.id === S.id ? calc() : null;
    const d = await S.store.load(S.id);
    if (!d) { toast('That hoard is gone, or you were removed from it.'); S.hoards = await S.store.listHoards(); return S.hoards.length ? open(S.hoards[0].id) : showWelcome(); }
    S.data = d;
    const after = calc(), hatch = before && before.st === 0 && after.st > 0;
    const friendFed = before && after.last > before.last && after.lastBy !== S.uid;
    render({ animate: hatch ? 'hatch' : opts.animate, keepSay: opts.keepSay && !friendFed, say: opts.say });
    if (friendFed && !hatch) bubble(`${nameOf(after.lastBy)} dropped coins in! *happy wiggle*`);
    if (before && after.st > before.st) grewModal(before.st, after.st, after.lastBy && after.lastBy !== S.uid ? nameOf(after.lastBy) : '');
  }
  let rT; const soon = () => { clearTimeout(rT); rT = setTimeout(() => refresh({ keepSay: true }).catch(() => { }), 400); };
  async function open(id) {
    if (S.unsub) { S.unsub(); S.unsub = null; }
    S.id = id; S.data = null; S.sky = null; $('cErr').textContent = ''; $('amt').value = ''; $('note').value = ''; S.dir = 1; S.filter = 'all'; S.shown = 30;
    try { localStorage.setItem('coin-hoard-last', id); } catch (e) { }
    await refresh();
    if (!S.data) return;
    show('app'); window.scrollTo(0, 0); luteHint();
    S.unsub = S.store.subscribe(id, soon);
  }
  function show(which) { ['boot', 'welcome', 'app'].forEach(s => { $(s).hidden = s !== which; }); }

  /* ---------- welcome ---------- */
  function speciesCards() {
    $('speciesPick').innerHTML = '<legend>Pick an egg</legend>' + Object.entries(SP).map(([k, o]) => `<button type="button" class="sp" data-sp="${k}" aria-pressed="${k === S.species}"><svg viewBox="-135 -210 270 222">${Art.creature(k, 4, 'happy')}<g transform="translate(96 0) scale(.55)">${Art.egg(k, 0)}</g></svg><div><b>${o.t}</b><span>${o.blurb}</span></div></button>`).join('');
    if (!$('cPet').value || Object.values(SP).some(o => o.nm === $('cPet').value)) $('cPet').value = SP[S.species].nm;
  }
  function wTab(join) {
    $('wtCreate').setAttribute('aria-selected', !join); $('wtJoin').setAttribute('aria-selected', join);
    $('createF').hidden = join; $('joinF').hidden = !join; $('wErr').textContent = '';
  }
  function showWelcome(join) {
    show('welcome'); $('hoardPick').hidden = !S.hoards.length; $('wBack').hidden = !S.hoards.length;
    $('demoNote').hidden = S.store.mode !== 'demo';
    if (S.hoards.length) $('hoardSel').innerHTML = '<option value="">Choose a hoard…</option>' + S.hoards.map(x => `<option value="${esc(x.id)}">${esc(x.pet_name)} · ${esc(x.name)}</option>`).join('');
    wTab(!!join);
  }
  $('cCur').innerHTML = Object.entries(CUR).map(([k, o]) => `<option value="${k}"${k === 'PHP' ? ' selected' : ''}>${o.l}</option>`).join('');
  $('cGoal').value = CUR.PHP.g;
  $('cCur').onchange = () => { $('cGoal').value = CUR[$('cCur').value].g; };
  $('speciesPick').onclick = e => { const b = e.target.closest('[data-sp]'); if (b) { S.species = b.dataset.sp; speciesCards(); } };
  $('wtCreate').onclick = () => wTab(false); $('wtJoin').onclick = () => wTab(true);
  $('wBack').onclick = () => S.id && S.data ? show('app') : S.hoards[0] && open(S.hoards[0].id);
  const busy = async (btn, fn) => { btn.disabled = true; try { await fn(); } catch (e) { $('wErr').textContent = e.message; } finally { btn.disabled = false; } };
  $('createF').onsubmit = e => {
    e.preventDefault(); const btn = e.submitter || $('createF').querySelector('button[type=submit]');
    busy(btn, async () => {
      const goal = parseFloat($('cGoal').value); if (!(goal > 0)) throw new Error('Set a goal above zero.');
      const id = await S.store.createHoard({ species: S.species, pet_name: $('cPet').value.trim() || SP[S.species].nm, name: $('cName').value.trim() || 'Our hoard', goal, currency: $('cCur').value, display_name: $('cMe').value.trim() || 'You' });
      try { localStorage.setItem('coin-hoard-me', $('cMe').value.trim()); } catch (er) { }
      S.hoards = await S.store.listHoards(); S.tab = 'ledger'; await open(id);
    });
  };
  $('joinF').onsubmit = e => {
    e.preventDefault(); const btn = $('joinF').querySelector('button');
    busy(btn, async () => {
      const id = await S.store.joinHoard($('jCode').value.trim(), $('jMe').value.trim() || 'Adventurer');
      try { localStorage.setItem('coin-hoard-me', $('jMe').value.trim()); } catch (er) { }
      history.replaceState(null, '', location.pathname);
      S.hoards = await S.store.listHoards(); S.tab = 'party'; await open(id); toast('You joined the party!');
    });
  };
  $('sampleBtn').onclick = () => busy($('sampleBtn'), async () => { const id = await S.store.sample($('cMe').value.trim()); S.hoards = await S.store.listHoards(); S.tab = 'party'; await open(id); });

  /* ---------- coin form ---------- */
  $('dIn').onclick = () => { S.dir = 1; render({ keepSay: true }); };
  $('dOut').onclick = () => { S.dir = -1; render({ keepSay: true }); };
  $('chips').onclick = e => { const b = e.target.closest('[data-v]'); if (!b) return; $('amt').value = Math.round(((parseFloat($('amt').value) || 0) + Number(b.dataset.v)) * 100) / 100; $('amt').focus(); };
  $('coinF').onsubmit = async e => {
    e.preventDefault(); $('cErr').textContent = '';
    const v = Math.round(parseFloat($('amt').value) * 100) / 100;
    if (!(v > 0)) { $('cErr').textContent = 'Enter an amount above zero.'; return; }
    const c = calc(); if (S.dir < 0 && v > c.bal + .001) { $('cErr').textContent = `Only ${fmt(Math.max(0, c.bal))} is in the jar.`; return; }
    const dir = S.dir; $('go').disabled = true;
    try {
      const en = await S.store.addEntry(S.id, dir * v, $('note').value.trim().slice(0, 80));
      $('amt').value = ''; $('note').value = '';
      const sp = S.data.hoard.species;
      if (dir > 0) { coinDrop(); setTimeout(hop, 700); }
      await refresh({ keepSay: true });
      const st2 = calc().st, said = dir > 0 ? (st2 ? (st2 > c.st && c.st === 0 ? '*blinks at you, brand new and very sleepy*' : pick(SAY[sp][4])) : '*the egg glows a little warmer*') : '*watches the coins leave the chest*';
      $('say').textContent = said; setTimeout(() => bubble(said), c.st === 0 && st2 > 0 ? 2600 : 700);
      toast(`${dir > 0 ? 'Added' : 'Took out'} ${fmt(v)}`, async () => { await S.store.deleteEntry(en.id); await refresh({ keepSay: true }); });
    } catch (er) { $('cErr').textContent = er.message; }
    finally { $('go').disabled = false; }
  };
  const MUCH = { dragon: ['*a grumpy smoke puff* Fine. FIVE more pets.', 'I am a fearsome dragon. *allows it anyway*'], wolf: ['*flops over for belly rubs*', 'Okay, okay! *happy zoomies*'], phoenix: ['*fluffs up like a toasty marshmallow*', 'Careful, I’m warm! *keeps leaning in*'] };
  let pets = [];
  const pet = () => {
    if (!S.data) return;
    const c = calc(), sp = S.data.hoard.species, now = Date.now();
    pets = pets.filter(t => now - t < 8000).concat(now);
    const said = c.st ? (pets.length >= 5 ? pick(MUCH[sp]) : pick(SAY[sp].pet)) : pick(['*the egg is warm to the touch*', '*something inside taps back*']);
    $('say').textContent = said; bubble(said);
    if (c.st) { S.petUntil = now + 1800; renderScene(); clearTimeout(S.petT); S.petT = setTimeout(() => S.data && renderScene(), 1900); }
    hop(); hearts();
  };
  const sceneAct = e => {
    if (e.target.closest('#luteG')) return openMusic();
    if (e.target.closest('#cBack') || e.target.closest('#nestG')) return pet();
  };
  $('scene').addEventListener('click', sceneAct);
  $('scene').addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.closest('#luteG,#cBack,#nestG')) { e.preventDefault(); sceneAct(e); } });

  /* ---------- tabs + panels ---------- */
  document.querySelector('.tabs').onclick = e => { const b = e.target.closest('[data-tab]'); if (b) { S.tab = b.dataset.tab; renderTabs(); } };
  $('fAll').onclick = () => { S.filter = 'all'; S.shown = 30; renderLedger(); };
  $('fMine').onclick = () => { S.filter = 'mine'; S.shown = 30; renderLedger(); };
  $('more').onclick = () => { S.shown += 50; renderLedger(); };
  let armed = null;
  $('ledger').onclick = async e => {
    const b = e.target.closest('[data-del]'); if (!b) return;
    if (armed !== b.dataset.del) { armed = b.dataset.del; document.querySelectorAll('#ledger .x').forEach(x => { x.classList.remove('arm'); x.textContent = '×'; }); b.classList.add('arm'); b.textContent = 'Sure?'; setTimeout(() => { if (armed === b.dataset.del) { armed = null; b.classList.remove('arm'); b.textContent = '×'; } }, 3500); return; }
    armed = null;
    try { await S.store.deleteEntry(b.dataset.del); await refresh({ keepSay: true }); toast('Entry struck from the ledger'); } catch (er) { toast(er.message); }
  };
  $('csv').onclick = () => {
    const q = s => '"' + String(s).replace(/"/g, '""') + '"';
    const t = 'date,who,note,amount\n' + [...S.data.entries].reverse().map(e => [new Date(e.created_at).toLocaleString(), q(nameOf(e.user_id)), q(e.note || ''), e.amount].join(',')).join('\n');
    navigator.clipboard.writeText(t).then(() => toast('Ledger copied as CSV'), () => toast('Copying was blocked by the browser'));
  };
  $('copyCode').onclick = () => navigator.clipboard.writeText(S.data.hoard.invite_code).then(() => toast('Code copied'), () => toast('Copying was blocked by the browser'));
  $('shareLink').onclick = async () => {
    const url = location.origin + location.pathname + '?join=' + encodeURIComponent(S.data.hoard.invite_code);
    const text = `Help me raise ${S.data.hoard.pet_name}! Join our Hoardling party with code ${S.data.hoard.invite_code}`;
    if (navigator.share) { try { await navigator.share({ title: 'Hoardling', text, url }); } catch (e) { } }
    else navigator.clipboard.writeText(text + ' ' + url).then(() => toast('Invite link copied'), () => toast('Copying was blocked by the browser'));
  };
  $('newCode').onclick = async () => { try { await S.store.newCode(S.id); await refresh({ keepSay: true }); toast('New code made. The old one no longer works.'); } catch (e) { toast(e.message); } };
  $('saveName').onclick = async () => { const n = $('myName').value.trim(); if (!n) return; try { await S.store.rename(S.id, n); $('myName').blur(); await refresh({ keepSay: true }); toast('Name saved'); } catch (e) { toast(e.message); } };
  let rmArm = null;
  $('board').onclick = async e => {
    const b = e.target.closest('[data-rm]'); if (!b) return;
    if (rmArm !== b.dataset.rm) { rmArm = b.dataset.rm; b.classList.add('arm'); b.textContent = 'Sure?'; setTimeout(() => { rmArm = null; b.classList.remove('arm'); b.textContent = '×'; }, 3500); return; }
    rmArm = null; try { await S.store.removeMember(S.id, b.dataset.rm); await refresh({ keepSay: true }); toast('Removed from the party. Their past coins stay in the ledger.'); } catch (er) { toast(er.message); }
  };
  $('sSave').onclick = async () => {
    const goal = parseFloat($('sGoal').value); if (!(goal > 0)) return toast('The goal must be above zero.');
    try { await S.store.updateHoard(S.id, { name: $('sName').value.trim() || 'Our hoard', pet_name: $('sPet').value.trim() || S.data.hoard.pet_name, goal, currency: $('sCur').value }); document.activeElement.blur(); S.hoards = await S.store.listHoards(); await refresh({ keepSay: true }); toast('Settings saved'); } catch (e) { toast(e.message); }
  };
  $('newHoard').onclick = () => showWelcome();
  let lvArm = 0;
  $('leave').onclick = async () => {
    if (!lvArm) { lvArm = setTimeout(() => { lvArm = 0; renderSettings(); }, 4000); $('leave').textContent = owner() ? `Tap again to delete ${S.data.hoard.pet_name} and the whole ledger` : 'Tap again to leave'; return; }
    clearTimeout(lvArm); lvArm = 0;
    try {
      if (owner()) await S.store.deleteHoard(S.id); else await S.store.removeMember(S.id, S.uid);
      if (S.unsub) { S.unsub(); S.unsub = null; }
      S.id = null; S.data = null; S.hoards = await S.store.listHoards();
      S.hoards.length ? open(S.hoards[0].id) : showWelcome();
    } catch (e) { toast(e.message); }
  };
  $('p-settings').addEventListener('submit', async e => {
    e.preventDefault();
    try {
      if (e.target.id === 'linkF') { await S.store.linkEmail($('linkEmail').value.trim()); toast('Check your email and tap the link to save your account.'); }
      if (e.target.id === 'signF') { await S.store.emailSignIn($('signEmail').value.trim()); toast('Check your email for a sign-in link.'); }
    } catch (er) { toast(er.message); }
  });
  $('p-settings').addEventListener('click', e => {
    if (e.target.id === 'signOut') S.store.signOut();
    if (e.target.id === 'install2') installNow();
  });
  $('hoardSel').onchange = () => { const v = $('hoardSel').value; if (v === '__new') { showWelcome(); return; } if (v) { S.tab = 'ledger'; open(v); } };

  /* ---------- lute: music from your files, YouTube or Spotify ---------- */
  const M = { tracks: [], i: 0, kind: null, notesT: 0 };
  const audio = $('audio');
  const store = (k, v) => { try { v === undefined ? (v = localStorage.getItem(k)) : localStorage.setItem(k, v); } catch (e) { } return v; };
  const JAM = { dragon: '*sways to the music, tail tapping*', wolf: '*howls along. Awooo~*', phoenix: '*trills along in harmony*' };
  function openMusic() {
    store('coin-hoard-lute', '1'); luteHint();
    $('mIntro').textContent = S.data ? `Play something while you count your coins. ${S.data.hoard.pet_name} likes a good tune.` : 'Play something while you count your coins.';
    $('mYt').value = store('coin-hoard-yt') || ''; $('mSp').value = store('coin-hoard-sp') || '';
    setSrc(store('coin-hoard-src') || 'files'); $('mErr').textContent = ''; $('music').hidden = false;
  }
  function setSrc(name) {
    document.querySelectorAll('#music [data-src]').forEach(b => b.setAttribute('aria-selected', b.dataset.src === name));
    ['files', 'youtube', 'spotify'].forEach(n => { $('src-' + n).hidden = n !== name; });
    store('coin-hoard-src', name); $('mErr').textContent = '';
  }
  document.querySelector('#music .pills').onclick = e => { const b = e.target.closest('[data-src]'); if (b) setSrc(b.dataset.src); };
  $('mClose').onclick = () => { $('music').hidden = true; };
  document.addEventListener('keydown', e => { if (e.key === 'Escape') { $('music').hidden = true; $('lvl').hidden = true; } });
  $('music').onclick = e => { if (e.target === $('music')) $('music').hidden = true; };
  function ytEmbed(u) {
    try {
      const x = new URL(u.trim()), host = x.hostname.replace(/^(www|m|music)\./, ''), list = x.searchParams.get('list');
      let id = '';
      if (host === 'youtu.be') id = x.pathname.slice(1).split('/')[0];
      else if (host === 'youtube.com' || host === 'youtube-nocookie.com') { if (x.pathname === '/watch') id = x.searchParams.get('v') || ''; else { const m = x.pathname.match(/^\/(shorts|embed|live)\/([\w-]+)/); if (m) id = m[2]; } }
      const okList = list && /^[\w-]+$/.test(list);
      if (/^[\w-]{6,20}$/.test(id)) return `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0${okList ? '&list=' + list : ''}`;
      if (okList) return `https://www.youtube-nocookie.com/embed/videoseries?list=${list}&autoplay=1`;
    } catch (e) { }
    return null;
  }
  function spEmbed(u) {
    u = u.trim();
    const uri = u.match(/^spotify:(track|album|playlist|episode|show|artist):([A-Za-z0-9]{10,40})$/);
    if (uri) return [`https://open.spotify.com/embed/${uri[1]}/${uri[2]}`, uri[1]];
    try {
      const x = new URL(u); if (x.hostname !== 'open.spotify.com') return null;
      const m = x.pathname.match(/^\/(?:intl-[a-z-]+\/)?(track|album|playlist|episode|show|artist)\/([A-Za-z0-9]{10,40})/);
      if (m) return [`https://open.spotify.com/embed/${m[1]}/${m[2]}`, m[1]];
    } catch (e) { }
    return null;
  }
  function showDock(title, local) {
    $('dTitle').textContent = title; $('dLocal').hidden = !local; $('dock').hidden = false; $('dock').classList.remove('min');
    document.body.classList.add('has-dock');
  }
  function playEmbed(src, title, height) {
    audio.pause(); M.kind = 'embed';
    $('dEmbed').innerHTML = `<iframe src="${esc(src)}" height="${height}" allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture" referrerpolicy="strict-origin-when-cross-origin" title="${esc(title)}"></iframe>`;
    showDock(title, false); setMusic(true); $('music').hidden = true;
  }
  $('src-youtube').onsubmit = e => {
    e.preventDefault(); const src = ytEmbed($('mYt').value);
    if (!src) { $('mErr').textContent = 'That doesn’t look like a YouTube video or playlist link.'; return; }
    store('coin-hoard-yt', $('mYt').value.trim()); playEmbed(src, 'YouTube', 190);
  };
  $('src-spotify').onsubmit = e => {
    e.preventDefault(); const r = spEmbed($('mSp').value);
    if (!r) { $('mErr').textContent = 'That doesn’t look like a Spotify song, album or playlist link.'; return; }
    store('coin-hoard-sp', $('mSp').value.trim()); playEmbed(r[0], 'Spotify', r[1] === 'track' || r[1] === 'episode' ? 152 : 352);
  };
  $('mFiles').onchange = () => {
    const files = [...$('mFiles').files].filter(f => f.type.startsWith('audio/') || /\.(mp3|m4a|aac|wav|ogg|oga|opus|flac|webm)$/i.test(f.name));
    if (!files.length) { $('mErr').textContent = 'Those files aren’t songs this browser can play.'; return; }
    M.tracks.forEach(t => URL.revokeObjectURL(t.url));
    M.tracks = files.map(f => ({ name: f.name.replace(/\.[^.]+$/, ''), url: URL.createObjectURL(f) }));
    $('mFiles').value = ''; playLocal(0); $('music').hidden = true;
  };
  function renderList() { $('mList').innerHTML = M.tracks.map((t, i) => `<li><button type="button" data-t="${i}" aria-current="${M.kind === 'local' && i === M.i}">${esc(t.name)}</button></li>`).join(''); }
  $('mList').onclick = e => { const b = e.target.closest('[data-t]'); if (b) { playLocal(+b.dataset.t); $('music').hidden = true; } };
  function playLocal(i) {
    if (!M.tracks.length) return;
    M.i = (i + M.tracks.length) % M.tracks.length; M.kind = 'local'; $('dEmbed').innerHTML = '';
    audio.src = M.tracks[M.i].url; audio.play().catch(() => { });
    showDock(M.tracks[M.i].name, true); renderList();
    if ('mediaSession' in navigator) {
      try { navigator.mediaSession.metadata = new MediaMetadata({ title: M.tracks[M.i].name, artist: 'Hoardling', artwork: [{ src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' }] }); } catch (e) { }
      [['previoustrack', () => playLocal(M.i - 1)], ['nexttrack', () => playLocal(M.i + 1)], ['play', () => audio.play()], ['pause', () => audio.pause()]].forEach(([a, f]) => { try { navigator.mediaSession.setActionHandler(a, f); } catch (e) { } });
    }
  }
  audio.onplay = () => { $('icPlay').hidden = true; $('icPause').hidden = false; setMusic(true); };
  audio.onpause = () => { $('icPlay').hidden = false; $('icPause').hidden = true; if (M.kind === 'local') setMusic(false); };
  audio.onended = () => playLocal(M.i + 1);
  audio.ontimeupdate = () => { if (audio.duration && !M.seeking) $('dSeek').value = Math.round(audio.currentTime / audio.duration * 1000); };
  $('dSeek').oninput = () => { M.seeking = true; };
  $('dSeek').onchange = () => { if (audio.duration) audio.currentTime = $('dSeek').value / 1000 * audio.duration; M.seeking = false; };
  $('dPlay').onclick = () => (audio.paused ? audio.play().catch(() => { }) : audio.pause());
  $('dPrev').onclick = () => playLocal(audio.currentTime > 3 ? M.i : M.i - 1);
  $('dNext').onclick = () => playLocal(M.i + 1);
  $('dMin').onclick = () => $('dock').classList.toggle('min');
  $('dStop').onclick = () => { audio.pause(); audio.removeAttribute('src'); $('dEmbed').innerHTML = ''; M.kind = null; $('dock').hidden = true; document.body.classList.remove('has-dock'); setMusic(false); renderList(); };
  function setMusic(on) {
    if (S.music === on) return;
    S.music = on; $('scene').classList.toggle('jam', on);
    clearInterval(M.notesT); $('notes').innerHTML = '';
    if (on) {
      M.notesT = setInterval(() => {
        const n = document.createElementNS('http://www.w3.org/2000/svg', 'text');
        n.setAttribute('class', 'note'); n.setAttribute('x', 650 + Math.random() * 60); n.setAttribute('y', 230 + Math.random() * 40);
        n.style.setProperty('--dx', (Math.random() * 60 - 40).toFixed(0) + 'px'); n.style.setProperty('--rot', (Math.random() * 40 - 20).toFixed(0) + 'deg');
        n.textContent = Math.random() < .5 ? '♪' : '♫'; $('notes').appendChild(n); setTimeout(() => n.remove(), 2900);
      }, 700);
      if (S.data && calc().st) setTimeout(() => bubble(JAM[S.data.hoard.species]), 600);
    }
    if (S.data) renderScene();
  }
  function luteHint() {
    const seen = store('coin-hoard-lute');
    $('notes').querySelectorAll('.hint').forEach(n => n.remove());
    if (!seen && !S.music) $('notes').insertAdjacentHTML('beforeend', '<g transform="translate(672 414)"><g class="hint"><rect x="0" y="0" width="104" height="28" rx="14"/><text x="52" y="19" text-anchor="middle">Tap the lute ♪</text></g></g>');
  }

  /* ---------- install ---------- */
  window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); S.installEvt = e; $('installBtn').hidden = false; if (S.data) renderSettings(); });
  async function installNow() { if (!S.installEvt) return; S.installEvt.prompt(); try { await S.installEvt.userChoice; } catch (e) { } S.installEvt = null; $('installBtn').hidden = true; if (S.data) renderSettings(); }
  $('installBtn').onclick = installNow;
  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) navigator.serviceWorker.register('sw.js').catch(() => { });

  /* ---------- boot ---------- */
  document.addEventListener('visibilitychange', () => { if (!document.hidden && S.data) refresh({ keepSay: true }).catch(() => { }); });
  setInterval(() => { if (!document.hidden && S.data && S.store.mode === 'online') refresh({ keepSay: true }).catch(() => { }); }, 60000);
  setInterval(() => { if (S.data && Art.skyMode(new Date().getHours()) !== S.sky) renderScene(); }, 300000);

  async function boot() {
    show('boot'); $('bootRetry').hidden = true; $('bootMsg').textContent = 'Lighting the lantern…';
    try {
      S.store = window.makeStore();
      S.uid = await S.store.init();
      S.hoards = await S.store.listHoards();
    } catch (e) {
      const m = String(e.message || e);
      $('bootMsg').textContent = /anonymous/i.test(m) ? 'Guest sign-ins are switched off in Supabase. Turn on “Allow anonymous sign-ins” (README, step 1).' : 'Couldn’t reach the hoard. Check your internet connection, then try again.';
      $('bootRetry').hidden = false; return;
    }
    const me = (() => { try { return localStorage.getItem('coin-hoard-me') || ''; } catch (e) { return ''; } })();
    $('cMe').value = me; $('jMe').value = me;
    speciesCards();
    const join = new URLSearchParams(location.search).get('join');
    if (join) { $('jCode').value = join.toUpperCase().slice(0, 6); showWelcome(true); return; }
    let last = null; try { last = localStorage.getItem('coin-hoard-last'); } catch (e) { }
    const id = (S.hoards.find(h => h.id === last) || S.hoards[0] || {}).id;
    if (id) { try { await open(id); } catch (e) { $('bootMsg').textContent = 'Couldn’t load your hoard. ' + e.message; $('bootRetry').hidden = false; } }
    else showWelcome();
  }
  $('bootRetry').onclick = boot;
  boot();
})();
