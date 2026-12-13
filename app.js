/* Hoardling app */
(function () {
  const $ = id => document.getElementById(id);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const pick = a => a[Math.floor(Math.random() * a.length)];

  const SP = {
    dragon: { t: 'Dragon', nm: 'Lilac', st: ['Amethyst egg', 'Wyrmling', 'Drakelet', 'Young dragon', 'Great dragon', 'Elder wyrm'], blurb: 'A lilac dragon that sits on gold. Grows horns, wings and a crown.' },
    wolf: { t: 'Dire wolf', nm: 'Fenrick', st: ['Moonstone egg', 'Pup', 'Cub', 'Young wolf', 'Dire wolf', 'Frost alpha'], blurb: 'Loyal to the pack. Grows a thick silver mane.' },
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
  const REASONS = [['emergency', 'Emergency'], ['goal', 'Reached the goal'], ['bills', 'Bills'], ['treat', 'A treat'], ['oops', 'Oops'], ['other', 'Other']];
  const REASON = Object.fromEntries(REASONS);
  const EMOJIS = ['🎉', '💰', '🔥', '👏', '❤️', '😂'];
  const TREAT = { dragon: '🍖', wolf: '🦴', phoenix: '🫐' };
  const DENOMS = {
    PHP: [[.25, '25¢', 'c'], [1, '₱1', 'c'], [5, '₱5', 'c'], [10, '₱10', 'c'], [20, '₱20', 'c'], [50, '₱50', 'b'], [100, '₱100', 'b'], [200, '₱200', 'b'], [500, '₱500', 'b'], [1000, '₱1000', 'b']],
    USD: [[.01, '1¢', 'c'], [.05, '5¢', 'c'], [.1, '10¢', 'c'], [.25, '25¢', 'c'], [1, '$1', 'b'], [5, '$5', 'b'], [10, '$10', 'b'], [20, '$20', 'b'], [50, '$50', 'b'], [100, '$100', 'b']],
    EUR: [[.01, '1c', 'c'], [.02, '2c', 'c'], [.05, '5c', 'c'], [.1, '10c', 'c'], [.2, '20c', 'c'], [.5, '50c', 'c'], [1, '€1', 'c'], [2, '€2', 'c'], [5, '€5', 'b'], [10, '€10', 'b'], [20, '€20', 'b'], [50, '€50', 'b']],
    GBP: [[.01, '1p', 'c'], [.02, '2p', 'c'], [.05, '5p', 'c'], [.1, '10p', 'c'], [.2, '20p', 'c'], [.5, '50p', 'c'], [1, '£1', 'c'], [2, '£2', 'c'], [5, '£5', 'b'], [10, '£10', 'b'], [20, '£20', 'b'], [50, '£50', 'b']],
    JPY: [[1, '¥1', 'c'], [5, '¥5', 'c'], [10, '¥10', 'c'], [50, '¥50', 'c'], [100, '¥100', 'c'], [500, '¥500', 'c'], [1000, '¥1000', 'b'], [5000, '¥5000', 'b'], [10000, '¥10000', 'b']],
    GP: [[1, '1 gp', 'c'], [5, '5 gp', 'c'], [10, '10 gp', 'c'], [50, '50 gp', 'c'], [100, '100 gp', 'b']]
  };
  const H = 3600e3, DAY = 864e5;
  const dayKey = t => { const d = new Date(t); return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate(); };
  const ago = iso => { const m = Math.round((Date.now() - Date.parse(iso)) / 60000); return m < 1 ? 'just now' : m < 60 ? m + 'm ago' : m < 1440 ? Math.round(m / 60) + 'h ago' : Math.round(m / 1440) + 'd ago'; };

  const S = { store: null, uid: null, hoards: [], id: null, data: null, dir: 1, tab: 'ledger', unrolled: false, filter: 'all', shown: 30, unsub: null, stageSeen: {}, species: 'dragon', sky: null };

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
    const sk = streaks(entries), now = Date.now();
    const fedAgo = hoard.fed_at ? now - Date.parse(hoard.fed_at) : Infinity, playAgo = hoard.played_at ? now - Date.parse(hoard.played_at) : Infinity;
    const hungry = fedAgo > 36 * H;
    // mood: how recently coins came in, plus food, play and a running streak
    let mood = 2;
    if (last) {
      const d = (now - last) / DAY;
      mood = d < 2 ? 4 : d < 5 ? 3 : d < 10 ? 2 : 1;
      if (mood > 1) mood = clamp(mood + (playAgo < 24 * H ? 1 : 0) + (sk.party >= 3 ? 1 : 0) - (hungry ? 1 : 0), 2, 4);
    } else if (fedAgo < 24 * H || playAgo < 24 * H) mood = 3;
    return { xp, bal, out, f, st, goal, last, lastBy, per, mood, hungry, fedAgo, playAgo, streak: sk };
  }

  // days in a row (local time) with at least one deposit; still alive if the last one was today or yesterday
  function runOf(days) {
    const set = new Set(days); let n = 0, d = new Date(); d.setHours(12, 0, 0, 0);
    if (!set.has(dayKey(d))) d = new Date(d - DAY);
    while (set.has(dayKey(d))) { n++; d = new Date(d - DAY); }
    return n;
  }
  function bestRun(days) {
    const list = [...new Set(days)].sort((a, b) => a - b).map(k => new Date(Math.floor(k / 10000), Math.floor(k / 100) % 100 - 1, k % 100, 12).getTime());
    let best = 0, cur = 0, prev = null;
    for (const t of list) { cur = prev && Math.round((t - prev) / DAY) === 1 ? cur + 1 : 1; best = Math.max(best, cur); prev = t; }
    return best;
  }
  function streaks(entries) {
    const ins = entries.filter(e => e.amount > 0), all = ins.map(e => dayKey(Date.parse(e.created_at))), mine = ins.filter(e => e.user_id === S.uid).map(e => dayKey(Date.parse(e.created_at)));
    return { party: runOf(all), mine: runOf(mine), best: bestRun(all), today: all.includes(dayKey(Date.now())) };
  }

  /* ---------- toast + modal ---------- */
  let tT;
  function toast(msg, undo, label = 'Undo') {
    $('tTxt').textContent = msg; $('tUndo').hidden = !undo; $('tUndo').textContent = label;
    $('tUndo').onclick = async () => { $('toast').hidden = true; try { await undo(); } catch (e) { toast(e.message); } };
    $('toast').hidden = false; clearTimeout(tT); tT = setTimeout(() => { $('toast').hidden = true; }, 6000);
  }
  const modalQ = [];
  function showModal(m) { modalQ.push(m); if (modalQ.length === 1) nextModal(); }
  function nextModal() {
    const m = modalQ[0]; if (!m) return;
    setTimeout(() => {
      $('lSvg').setAttribute('viewBox', m.box); $('lSvg').innerHTML = m.svg; $('lH').textContent = m.h; $('lP').textContent = m.p; $('lOk').textContent = m.ok || 'Huzzah!';
      $('confetti').innerHTML = m.confetti ? Array.from({ length: 28 }, (_, i) => `<i style="left:${(i * 37) % 100}%;animation-delay:${(i % 7) * 120}ms;background:${['#e9a93a', '#ffd966', '#e0533b', '#5aa469', '#3f8fbf'][i % 5]}"></i>`).join('') : '';
      $('lvl').hidden = false; $('lOk').focus(); if (m.sound) SFX[m.sound]();
    }, m.delay || 0);
  }
  function grewModal(from, to, byOther) {
    const sp = S.data.hoard.species, st = SP[sp].st, pet = S.data.hoard.pet_name;
    showModal({ box: Art.BOX[sp], svg: Art.creature(sp, to, 'happy'), h: from === 0 ? 'The egg hatched!' : `${pet} grew!`,
      p: (from === 0 ? `Meet ${pet} the ${st[to]}.` : `${pet} is now ${an(st[to])}.`) + (byOther ? ` Thanks to ${byOther}’s coins.` : ''),
      delay: from === 0 ? 1700 : 500, sound: from === 0 ? 'crack' : 'chirp', confetti: to === 5 });
  }
  function goalModal() {
    const h = S.data.hoard, c = calc();
    showModal({ box: c.st ? Art.BOX[h.species] : '-70 -120 140 132', svg: c.st ? Art.creature(h.species, c.st, 'happy') : Art.egg(h.species, 1), h: 'Goal reached!',
      p: `${h.goal_name ? h.goal_name + ': ' : ''}${fmt(c.bal)} is in the jar. ${h.pet_name} is doing a happy dance.`, delay: 900, sound: 'fanfare', confetti: true, ok: 'We did it!' });
  }
  $('lOk').onclick = () => { $('lvl').hidden = true; modalQ.shift(); nextModal(); };

  /* ---------- scene ---------- */
  const CHEST_EGG = 235, NEST_X = 430, CHEST_X = 330, creatureX = k => 100 + 72 * k;
  function renderScene(animate) {
    const h = S.data.hoard, c = calc(), sp = h.species, scene = $('scene');
    if (!animate) scene.classList.add('still');
    const sky = Art.skyMode(new Date().getHours());
    if (sky !== S.sky) { $('room').innerHTML = Art.room(sky); $('light').innerHTML = lightLayer(sky); $('scene').closest('.scard').classList.toggle('night', sky === 'night'); S.sky = sky; }
    if (!$('luteG').firstChild) $('luteG').innerHTML = `<g class="lute">${Art.lute()}</g>`;
    const mode = S.petUntil > Date.now() ? 'happy' : c.mood === 1 && !S.music ? 'sleep' : 'open';
    Art.preload(sp);
    const port = c.st === 0 ? ['-62 -114 124 120', Art.egg(sp, 0)] : [Art.PORTRAIT[sp], Art.creature(sp, c.st, mode === 'sleep' ? 'sleep' : 'open')];
    $('poster').innerHTML = Art.poster('', [port[0], port[1], esc(h.pet_name) + ' ♡']);
    const nextPct = c.st < 5 ? Math.floor(clamp((c.xp - c.goal * T[c.st]) / (c.goal * (T[c.st + 1] - T[c.st])), 0, .99) * 100) + '%' : 'MAX';
    $('sign').innerHTML = Art.sign(nextPct, c.st < 5 ? 'to ' + esc(SP[sp].st[c.st + 1]) : 'legendary!');
    const nest = $('nestG');
    nest.innerHTML = `<g transform="translate(${NEST_X} 414)">${Art.nest()}<g transform="translate(0 -4) scale(1.25)"><g class="bob egg">${Art.egg(sp, clamp(c.f / .05, 0, 1))}</g></g></g>`;
    nest.style.opacity = c.st === 0 ? 1 : 0; nest.style.pointerEvents = c.st === 0 ? '' : 'none';
    $('chestG').style.transform = `translate(${c.st === 0 ? CHEST_EGG : CHEST_X}px, 414px)`;
    $('chestIn').innerHTML = Art.chest(c.bal / c.goal) + goalBanner(c);
    if (c.st > 0) {
      const k = K[c.st], pop = animate === 'hatch' ? ' class="pop" style="animation-delay:1.1s;transform-box:fill-box;transform-origin:50% 100%"' : '';
      $('cBack').innerHTML = `<g${pop}><g transform="translate(${creatureX(k).toFixed(1)} -6) scale(${k})"><g class="bob">${Art.creature(sp, c.st, mode)}</g>${mode === 'sleep' ? '<text class="zzz" x="62" y="-196">z Z</text>' : ''}</g></g>`;
      $('cBack').setAttribute('aria-label', `Pet ${h.pet_name}`);
    } else $('cBack').innerHTML = '';
    if (!animate) requestAnimationFrame(() => requestAnimationFrame(() => scene.classList.remove('still')));
  }
  function goalBanner(c) {
    const h = S.data.hoard, p = clamp(c.bal / c.goal, 0, 1), label = h.goal_name || 'Savings goal';
    const txt = esc(label.length > 16 ? label.slice(0, 15) + '…' : label);
    return `<g transform="translate(9 12)"><rect x="-68" y="0" width="136" height="36" rx="9" fill="#fffaf3" stroke="#3d2a1f" stroke-width="2.5"/><text x="0" y="14" text-anchor="middle" font-family="Nunito,sans-serif" font-weight="800" font-size="11.5" fill="#3d2a1f">${txt} · ${Math.floor(p * 100)}%</text><rect x="-56" y="20" width="112" height="9" rx="4.5" fill="#efe4d4" stroke="#3d2a1f" stroke-width="1.5"/>${p > 0 ? `<rect x="-56" y="20" width="${Math.max(9, 112 * p).toFixed(1)}" height="9" rx="4.5" fill="${p >= 1 ? '#5aa469' : '#e9a93a'}" stroke="#3d2a1f" stroke-width="1.5"/>` : ''}</g>`;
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
    $('moodTxt').textContent = c.st ? (c.hungry && c.mood <= 2 ? 'Hungry' : MOOD[c.mood]) : 'Keeping warm';
    if (!opts.keepSay) $('say').textContent = opts.say || line(c);
    $('bal').textContent = fmt(Math.max(0, c.bal));
    const gp = Math.floor(clamp(c.bal / c.goal, 0, 1) * 100);
    $('goalLine').textContent = `${h.goal_name ? 'Saving for ' + h.goal_name : 'Goal'}: ${fmt(c.goal)} · ${gp}% there`;
    $('feedTxt').textContent = c.fedAgo < 4 * H ? 'Full' : c.hungry ? 'Hungry!' : h.fed_at ? ago(h.fed_at) : 'Not yet';
    $('playTxt').textContent = c.playAgo < 2 * H ? 'Tired' : h.played_at ? ago(h.played_at) : 'Not yet';
    $('feedBtn').classList.toggle('want', c.hungry); $('feedBtn').classList.toggle('rest', c.fedAgo < 4 * H);
    $('playBtn').classList.toggle('rest', c.playAgo < 2 * H);
    $('streakChip').textContent = c.streak.party ? `🔥 ${c.streak.party}` : '';
    $('streakChip').title = c.streak.party ? `${c.streak.party}-day streak${c.streak.today ? '' : ' (add today to keep it)'}` : '';
    $('streakChip').classList.toggle('cold', c.streak.party > 0 && !c.streak.today);
    $('barF').style.width = clamp(c.f, 0, 1) * 100 + '%';
    $('bar').querySelectorAll('b').forEach(b => b.remove());
    T.slice(1, 5).forEach(t => { const b = document.createElement('b'); b.style.left = t * 100 + '%'; $('bar').appendChild(b); });
    $('growTxt').textContent = c.st < 5 ? `${fmt(c.goal * T[c.st + 1] - c.xp)} more to become ${an(info.st[c.st + 1])}. Grown on ${fmt(c.xp)} of ${fmt(c.goal)}.` : `Fully grown on ${fmt(c.xp)}. Every coin now adds to its legend.`;
    $('sym').textContent = sym(h.currency);
    $('chips').innerHTML = CUR[h.currency].c.map(v => `<button type="button" data-v="${v}">+${esc(fmt(v))}</button>`).join('');
    $('dIn').setAttribute('aria-pressed', S.dir > 0); $('dOut').setAttribute('aria-pressed', S.dir < 0);
    $('go').textContent = S.dir > 0 ? 'Feed the hoard' : 'Take coins out'; $('go').className = 'cta' + (S.dir < 0 ? ' out' : '');
    $('reasons').hidden = S.dir > 0;
    $('reasons').innerHTML = '<span class="lbl">Why?</span>' + REASONS.map(([k, l]) => `<button type="button" data-r="${k}" aria-pressed="${S.reason === k}">${l}</button>`).join('');
    renderTabs(); renderLedger(c); renderParty(c); renderGoals(c); if (S.tab === 'stats') renderStats(); renderBestiary(c); renderSettings();
    // switcher
    $('hoardPick').hidden = false; $('newJarBtn').hidden = false;
    $('hoardSel').innerHTML = S.hoards.map(x => `<option value="${esc(x.id)}"${x.id === S.id ? ' selected' : ''}>${esc(x.pet_name)} · ${esc(x.name)}</option>`).join('') + '<option value="__new">Start or join another…</option>';
  }
  const TABS = ['ledger', 'party', 'goals', 'coin', 'stats', 'debts', 'tavern', 'bestiary', 'settings'];
  function renderTabs(animate) {
    document.querySelectorAll('.tabs [data-tab]').forEach(b => b.setAttribute('aria-selected', b.dataset.tab === S.tab));
    buildRack();
    TABS.forEach(t => { const p = $('p-' + t); makeScroll(p); p.hidden = !(S.unrolled && t === S.tab) && !p.classList.contains('moving'); });
    placeTabs(); tabEnds();
    document.querySelectorAll('#rack .slot').forEach(b => { const out = S.unrolled && b.dataset.tab === S.tab; b.classList.toggle('out', out); b.setAttribute('aria-pressed', out); });
    $('rackHint').hidden = S.unrolled || !!document.querySelector('.panel.moving');
  }
  // phone carousel: centre the current section; its neighbours peek in, blurred
  function placeTabs() {
    const nav = document.querySelector('.tabbar .tabs'), track = nav && nav.querySelector('.track');
    if (!track) return;
    if (!matchMedia('(max-width:640px)').matches) { track.style.transform = ''; return; }
    const W = nav.clientWidth, i = TABS.indexOf(S.tab);
    if (!W) return;  // not laid out yet (hidden screen): the resize observer places it once it has a width
    const tw = Math.round(W * .46);
    nav.style.setProperty('--tw', tw + 'px');
    nav.scrollLeft = 0;
    track.style.transform = `translateX(${Math.round(W / 2 - (i * (tw + 4) + tw / 2))}px)`;
  }
  function goTab(t) { if (t === S.tab && S.unrolled) return; pickScroll(t); }
  // ---------- lighting over the tavern: sunlight through the window by day, lanterns and candles at dusk and night ----------
  // positions are in scene units, measured from the Blender camera (chandelier, wall lanterns, lit windows, the table)
  function lightLayer(sky) {
    const warm = sky === 'night' ? .95 : sky === 'dusk' ? .6 : 0, dark = sky === 'night' ? .55 : sky === 'dusk' ? .22 : 0;
    const L = [[250, 175, 75], [550, 175, 75], [174, 222, 60], [626, 222, 60]];
    const glow = (id, c, a) => `<radialGradient id="${id}"><stop offset="0" stop-color="${c}" stop-opacity="${a}"/><stop offset=".45" stop-color="${c}" stop-opacity="${a * .45}"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></radialGradient>`;
    const hole = id => `<radialGradient id="${id}"><stop offset="0" stop-color="#000"/><stop offset=".55" stop-color="#000" stop-opacity=".7"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient>`;
    let out = `<defs>${glow('lgW', '#ffb04a', .55)}${glow('lgC', '#ffc96b', .5)}${hole('lgH')}
      <filter id="lgBlur" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="8"/></filter>
      <filter id="lgSoft" x="-30%" y="-10%" width="160%" height="120%"><feGaussianBlur stdDeviation="3.5"/></filter>
      <linearGradient id="lgRay" gradientUnits="userSpaceOnUse" x1="0" y1="150" x2="0" y2="446"><stop offset="0" stop-color="${sky === 'dusk' ? '#ffb066' : '#fff6da'}" stop-opacity=".05"/><stop offset=".18" stop-color="${sky === 'dusk' ? '#ffb066' : '#fff6da'}" stop-opacity=".42"/><stop offset=".75" stop-color="${sky === 'dusk' ? '#ff9a4a' : '#fff1c4'}" stop-opacity=".22"/><stop offset="1" stop-color="${sky === 'dusk' ? '#ff9a4a' : '#fff1c4'}" stop-opacity=".08"/></linearGradient>
      <linearGradient id="lgSun" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${sky === 'dusk' ? '#ffb46a' : '#fff6d8'}" stop-opacity="${sky === 'dusk' ? .42 : .5}"/><stop offset="1" stop-color="${sky === 'dusk' ? '#ff9a4a' : '#fff1c4'}" stop-opacity="0"/></linearGradient>
      <mask id="lgM" maskUnits="userSpaceOnUse" x="-200" y="-300" width="1200" height="1000"><rect x="-200" y="-300" width="1200" height="1000" fill="#fff"/>
        ${L.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r * 1.6}" fill="url(#lgH)"/>`).join('')}
        <ellipse cx="400" cy="-10" rx="230" ry="200" fill="url(#lgH)"/><ellipse cx="400" cy="430" rx="330" ry="120" fill="url(#lgH)"/></mask></defs>`;
    // the room gets darker at dusk and night, except where the lights reach
    if (dark) out += `<rect class="lg-dark" x="-200" y="-300" width="1200" height="1000" fill="#0d0714" opacity="${dark}" mask="url(#lgM)"/>`;
    // a shaft of sun (or low orange evening sun) through the big window onto the table
    if (sky === 'dusk') out += `<rect x="-200" y="-300" width="1200" height="1000" fill="#ff7a2e" opacity=".13" class="lg-tint"/>`;
    if (sky !== 'night') {
      // sunlight through the two halves of the big window, slanting down to the left and landing on the platform as a window-shaped patch;
      // the gap between the beams is the shadow of the window's centre bar. Evening sun comes in lower and longer.
      const dusk = sky === 'dusk', k = dusk ? 1.25 : .62, c1 = dusk ? '#ffb066' : '#fff4d2', y0 = 150, y1 = 446;
      const shift = y => -(y - y0) * k;
      const panes = [[344, 394], [406, 456]];
      const beam = ([a, b], i) => `<polygon points="${a},${y0} ${b},${y0} ${b + shift(y1)},${y1} ${a + shift(y1)},${y1}" fill="url(#lgRay)"/>`;
      const patch = ([a, b]) => { const x0 = a + shift(y1) - 6, x1 = b + shift(y1) + 6; return `<polygon points="${x0 + 10},${y1 - 22} ${x1 + 10},${y1 - 22} ${x1},${y1 + 4} ${x0},${y1 + 4}" fill="${c1}"/>`; };
      out += `<g class="lg-sun" style="--o:${dusk ? .75 : .9}"><g filter="url(#lgSoft)">${panes.map(beam).join('')}</g>
        <g filter="url(#lgBlur)" opacity="${dusk ? .4 : .5}">${panes.map(patch).join('')}</g>
        ${sky === 'day' ? Array.from({ length: 10 }, (_, i) => { const y = 190 + (i * 41) % 240, x = 360 + (i * 29) % 80 + shift(y); return `<circle class="mote" cx="${x.toFixed(0)}" cy="${y}" r="${1.1 + (i % 3) * .5}" fill="#fff8e1" style="--d:${6 + i % 4}s;--x:${(i % 2 ? 1 : -1) * (6 + i)}px"/>`; }).join('') : ''}</g>`;
    }
    // lantern and candle glow, gently flickering
    if (warm) out += `<g class="lg-warm" style="--a:${warm}">${L.map(([x, y, r], i) => `<circle class="flick" style="--f:${2.1 + i * .37}s" cx="${x}" cy="${y}" r="${r}" fill="url(#lgW)"/>`).join('')}
      <ellipse class="flick" style="--f:2.7s" cx="400" cy="-30" rx="190" ry="120" fill="url(#lgC)"/>
      <ellipse class="flick" style="--f:3.3s" cx="400" cy="432" rx="300" ry="60" fill="url(#lgC)" opacity="${sky === 'night' ? .75 : .45}"/></g>`;
    return out;
  }
  // ---------- the scroll shelf: every section is a rolled-up scroll; tap one and it unrolls into the reading area ----------
  const ICON = { ledger: '🪙', party: '👥', goals: '🎯', coin: '💰', stats: '📊', debts: '🪶', tavern: '🍺', bestiary: '📖', settings: '⚙️' };
  const tabName = t => ((document.querySelector(`.tabs [data-tab="${t}"]`) || {}).textContent || t).trim();
  const rollHTML = bow => `<div class="rollx${bow ? '' : ' plain'}" aria-hidden="true"><i class="k"></i><i class="b"></i><i class="k"></i>${bow ? '<i class="bow"></i>' : ''}</div>`;
  const RATIO = 5.38;   // a closed scroll is 5.38 times as long as it is thick
  function buildRack() {
    const r = $('rack'); if (r.childElementCount) return;
    r.innerHTML = TABS.map(t => `<button type="button" class="slot" data-tab="${t}" aria-pressed="false"><span class="sc"><img src="art3d/scroll-closed.webp" alt=""></span><span class="plq"><span aria-hidden="true">${ICON[t]}</span>${esc(tabName(t))}</span></button>`).join('');
    r.onclick = e => { const b = e.target.closest('.slot'); if (b) pickScroll(b.dataset.tab); };
  }
  function makeScroll(p) {
    if (p.querySelector(':scope > .sheet')) return;
    const sheet = document.createElement('div'), inner = document.createElement('div');
    sheet.className = 'sheet'; inner.className = 'sheet-in';
    while (p.firstChild) inner.appendChild(p.firstChild);
    const name = tabName(p.id.slice(2));
    inner.insertAdjacentHTML('afterbegin', `<h2 class="sheet-title">${esc(name)}</h2>`);
    // the section's own heading would repeat the name written at the top of the paper
    const dup = [...inner.querySelectorAll('h2:not(.sheet-title)')].find(h => h.textContent.trim() === name); if (dup) dup.classList.add('dupe');
    sheet.appendChild(inner); p.appendChild(sheet);
    p.insertAdjacentHTML('beforeend', rollHTML(false).replace('rollx', 'rollx rtop') + rollHTML(false).replace('rollx', 'rollx rbot'));
  }
  const motionOK = () => !matchMedia('(prefers-reduced-motion: reduce)').matches;
  const wait = ms => new Promise(r => setTimeout(r, ms));
  // a loose roll that flies between the shelf and the reading area
  function flyer() { document.body.insertAdjacentHTML('beforeend', rollHTML(true).replace('rollx', 'rollx flyer')); return document.body.lastElementChild; }
  const upright = img => { const r = img.getBoundingClientRect(), W = r.height, H = W / RATIO; return { left: r.left + r.width / 2 - W / 2 + 'px', top: r.top + r.height / 2 - H / 2 + 'px', width: W + 'px', height: H + 'px', transform: 'rotate(90deg)' }; };
  const flatAt = el => { const r = el.getBoundingClientRect(); return { left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px', transform: 'rotate(0deg)' }; };
  async function intoView() {
    const a = $('rack').getBoundingClientRect();
    if (a.top < 0 || a.top > innerHeight * .35) { $('rack').scrollIntoView({ behavior: motionOK() ? 'smooth' : 'auto', block: 'start' }); await wait(motionOK() ? 420 : 0); }
  }
  // Each pick gets a number. A newer pick cancels an older one that is still moving: the moving scroll snaps
  // shut where it is, and the new one starts at once, so you can change your mind mid-animation.
  let BUSY = false, GEN = 0, MOV = null;   // MOV: which scroll is moving and which way ('open' or 'close')
  const done = a => a.finished.catch(() => { });            // a cancelled animation rejects; that's expected here
  const live = g => g === GEN;
  function snapShut() {
    document.querySelectorAll('.rollx.flyer').forEach(f => f.remove());
    document.querySelectorAll('.panel.moving,.panel.unrolling,.panel.gone').forEach(p => {
      p.getAnimations({ subtree: true }).forEach(a => a.cancel()); p.classList.remove('moving', 'unrolling', 'gone');
    });
    S.unrolled = false; MOV = null; renderTabs();
  }
  async function pickScroll(t) {
    const g = ++GEN, hurry = BUSY || S.unrolled;   // switching or changing your mind: everything moves a little faster
    if (BUSY) {
      const was = MOV; snapShut();
      if (was && was.t === t && was.dir === 'open') { BUSY = false; return; }   // tapping the scroll that's opening closes it
    } else if (S.unrolled && S.tab === t) {                                          // tapping the open scroll's spot rolls it back up
      BUSY = true; try { await rollUp(g); } finally { if (live(g)) BUSY = false; } return;
    }
    BUSY = true; SFX.tick();
    try {
      if (S.unrolled) await rollUp(g, true);   // switching scrolls: the open one rolls up quickly first
      if (!live(g)) return;
      S.tab = t; S.unrolled = false; sectionData();
      await unroll(t, g, hurry);
    } finally { if (live(g)) { BUSY = false; MOV = null; } }
  }
  async function unroll(t, g = GEN, quick = false) {
    const p = $('p-' + t), slot = document.querySelector(`#rack .slot[data-tab="${t}"]`), img = slot.querySelector('img');
    p.querySelector('.sheet-in').scrollTop = 0;
    if (!motionOK()) { S.unrolled = true; renderTabs(); return; }
    MOV = { t, dir: 'open' };
    await intoView(); if (!live(g)) return;
    p.classList.add('moving'); p.hidden = false; $('rackHint').hidden = true;
    const top = p.querySelector('.rollx.rtop'), bot = p.querySelector('.rollx.rbot'), sheet = p.querySelector('.sheet');
    const f = flyer(), from = upright(img), to = flatAt(top);
    Object.assign(f.style, from); slot.classList.add('out');
    // 1. the bow comes undone, 2. the scroll lifts off the shelf, twists flat and lands at the top of the reading area
    f.querySelector('.bow').animate([{ opacity: 1, transform: 'translate(-50%,-50%) scale(1)' }, { opacity: 0, transform: 'translate(-50%,-80%) scale(1.5) rotate(20deg)' }], { duration: 260, easing: 'ease-in', fill: 'forwards' });
    const lift = { ...from, top: parseFloat(from.top) - 26 + 'px', transform: 'rotate(80deg)', offset: .22 };
    await done(f.animate([from, lift, { ...to, top: parseFloat(to.top) - 14 + 'px', transform: 'rotate(-2deg)', offset: .85 }, to],
      { duration: quick ? 560 : 720, delay: quick ? 40 : 120, easing: 'cubic-bezier(.45,0,.25,1)', fill: 'forwards' }));
    if (!live(g)) return;
    f.remove(); p.classList.add('unrolling'); SFX.clink();
    // 3. it unrolls downward: the bottom roller slides down and the paper shows behind it
    const H = p.clientHeight, dur = quick ? 600 : 760, ease = 'cubic-bezier(.33,.55,.25,1)';
    sheet.animate([{ clipPath: 'inset(0 0 100% 0)' }, { clipPath: 'inset(0 0 0% 0)' }], { duration: dur, easing: ease });
    p.querySelector('.sheet-in').animate([{ opacity: .2 }, { opacity: 1 }], { duration: dur, easing: 'ease-out' });
    await done(bot.animate([{ transform: `translateY(${-H}px)` }, { transform: 'translateY(0)' }], { duration: dur, easing: ease }));
    if (!live(g)) return;
    p.classList.remove('moving', 'unrolling'); S.unrolled = true; MOV = null; renderTabs();
  }
  async function rollUp(g = GEN, quick = false) {
    const t = S.tab, p = $('p-' + t), slot = document.querySelector(`#rack .slot[data-tab="${t}"]`), img = slot.querySelector('img');
    if (!motionOK()) { S.unrolled = false; renderTabs(); return; }
    MOV = { t, dir: 'close' };
    await intoView(); if (!live(g)) return;
    p.classList.add('moving', 'unrolling');
    const top = p.querySelector('.rollx.rtop'), bot = p.querySelector('.rollx.rbot'), sheet = p.querySelector('.sheet'), H = p.clientHeight;
    const d1 = quick ? 260 : 420, d2 = quick ? 380 : 520;
    // the paper rolls back up into the top roller…
    sheet.animate([{ clipPath: 'inset(0 0 0% 0)' }, { clipPath: 'inset(0 0 100% 0)' }], { duration: d1, easing: 'ease-in', fill: 'forwards' });
    await done(bot.animate([{ transform: 'translateY(0)' }, { transform: `translateY(${-H}px)` }], { duration: d1, easing: 'ease-in', fill: 'forwards' }));
    if (!live(g)) return;
    // …and the roll goes back on the shelf, standing up, with its bow tied again
    const f = flyer(), from = flatAt(top), to = upright(img);
    f.querySelector('.bow').animate([{ opacity: 0 }, { opacity: 1 }], { duration: 200, delay: d2 * .55, fill: 'both' });
    p.classList.add('gone');
    await done(f.animate([from, { ...to, top: parseFloat(to.top) - 20 + 'px', transform: 'rotate(84deg)', offset: .8 }, to], { duration: d2, easing: 'cubic-bezier(.45,0,.3,1)', fill: 'forwards' }));
    if (!live(g)) return;
    f.remove(); p.getAnimations({ subtree: true }).forEach(a => a.cancel()); p.classList.remove('moving', 'unrolling', 'gone');
    S.unrolled = false; MOV = null; renderTabs();
  }
  // ---------- the welcome guide: a one-time tour for new players, with a spotlight on each part it explains ----------
  const GUIDE_KEY = 'hoardling-guide-done';
  const slotSel = (...t) => t.map(x => `#rack .slot[data-tab="${x}"]`);
  const GUIDE = [
    { title: 'Welcome to Hoardling!', art: 'pet', body: c => `<p>A savings jar you share with your friends, guarded by a little beast that grows as the jar fills up.</p><p>Here’s a quick look around. It takes about a minute.</p>` },
    { title: 'Your beast', at: ['.scard'], body: c => `<p>This is <b>${esc(S.data.hoard.pet_name)}</b>. It starts as an egg, hatches, and grows through five stages as your party gets closer to the goal.</p><p>Tap it to give it a pat. Tap the lute to call the bard and his band.</p>` },
    { title: 'Feed it and play', at: ['#care'], body: c => `<p>Your beast gets hungry and bored. Feed it every few hours and play with it now and then to keep it happy.</p><p>Anyone in the party can do it, so take turns!</p>` },
    { title: 'Drop coins in', at: ['#coinF .bal', '#go'], body: c => `<p>Saved some money? Type the amount and tap <b>Feed the hoard</b>. Took some out? Switch to <b>Coins out</b> first.</p><p>Everyone in your party sees every entry. The <b>Count coins</b> button helps you add up a pile of bills and coins.</p>` },
    { title: 'The scroll shelf', at: ['#rack'], body: c => `<p>Everything else lives on these scrolls. Tap one to unroll it; tap its empty spot to roll it back up.</p><ul><li><b>Ledger:</b> every coin in and out</li><li><b>Party:</b> who’s in, and your invite code</li><li><b>Goals:</b> your goal, streaks and challenges</li><li><b>Stats:</b> charts of your saving</li></ul>` },
    { title: 'Your Master of Coin', at: slotSel('coin'), body: c => `<p>Got paid, or got your allowance? Tell the <b>Master of Coin</b> how much. It covers your bills first, feeds your hoard, fills a rainy-day chest, and tells you how much is safe to spend each day.</p><p>It works for students and people between jobs too. Only you can see it.</p>` },
    { title: 'Money between friends', at: slotSel('debts', 'tavern'), body: c => `<ul><li><b>Debts:</b> your private list of who borrowed from you and what they’ve paid back. Only you can see it.</li><li><b>Tavern tab:</b> split a group bill. Whoever paid up front can see what everyone owes, and each person logs what they paid.</li></ul>` },
    { title: 'Bestiary and Settings', at: slotSel('bestiary', 'settings'), body: c => `<ul><li><b>Bestiary:</b> every beast and stage you’ve unlocked.</li><li><b>Settings:</b> notifications, light or dark, sounds, and saving your account.</li></ul>` },
    { title: 'Bring your party!', art: 'pet', body: c => `<p>Share your invite code from the <b>Party</b> scroll so friends can join your jar.</p>${S.store.mode === 'demo' || S.store.isGuest() ? '<p>Playing as a guest? Save your hoard with your email (on the title screen or in Settings) so you never lose it.</p>' : ''}<p>You can see this guide again any time from <b>Settings → App</b>.</p>` },
  ];
  let G = null;
  function guideRect(sels) {
    const rs = sels.map(q => document.querySelector(q)).filter(Boolean).map(e => e.getBoundingClientRect()).filter(r => r.width || r.height);
    if (!rs.length) return null;
    const l = Math.min(...rs.map(r => r.left)), t = Math.min(...rs.map(r => r.top)), R = Math.max(...rs.map(r => r.right)), B = Math.max(...rs.map(r => r.bottom));
    return { left: l - 8, top: t - 8, width: R - l + 16, height: B - t + 16 };
  }
  function guidePlace() {
    if (!G) return;
    const step = GUIDE[G.i], hole = $('gHole'), card = $('gCard'), r = step.at && guideRect(step.at), phone = matchMedia('(max-width:640px)').matches;
    if (r) Object.assign(hole.style, { left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px', opacity: 1 });
    else Object.assign(hole.style, { left: innerWidth / 2 + 'px', top: innerHeight / 2 + 'px', width: '0px', height: '0px', opacity: 1 });
    card.style.left = card.style.top = card.style.bottom = card.style.right = '';
    card.classList.toggle('centre', !r);
    if (!r) return;
    const ch = card.offsetHeight, cw = card.offsetWidth;
    if (phone) {   // a sheet at the bottom of the screen, or at the top when the spotlight is down low
      if (r.top > innerHeight - r.top - r.height) card.style.top = '12px'; else card.style.bottom = '12px';
      return;
    }
    const below = r.top + r.height + 14, above = r.top - ch - 14;
    let top = below + ch < innerHeight - 8 ? below : above > 8 ? above : Math.max(8, innerHeight - ch - 8);
    let left = Math.min(Math.max(12, r.left + r.width / 2 - cw / 2), innerWidth - cw - 12);
    if (top !== below && top !== above) {   // no room above or below: sit beside it
      left = r.left + r.width + 14 + cw < innerWidth ? r.left + r.width + 14 : Math.max(12, r.left - cw - 14);
      top = Math.min(Math.max(8, r.top), innerHeight - ch - 8);
    }
    card.style.left = left + 'px'; card.style.top = top + 'px';
  }
  async function guideShow(i) {
    G.i = i; const step = GUIDE[i], c = calc();
    $('gStep').textContent = `Step ${i + 1} of ${GUIDE.length}`;
    $('gTitle').textContent = step.title; $('gBody').innerHTML = step.body(c);
    $('gArt').innerHTML = step.art ? beastStage(S.data.hoard.species, c.st) : ''; $('gArt').hidden = !step.art;
    $('gDots').innerHTML = GUIDE.map((_, j) => `<i class="${j === i ? 'on' : j < i ? 'past' : ''}"></i>`).join('');
    $('gBack').hidden = i === 0; $('gNext').textContent = i === GUIDE.length - 1 ? 'Start hoarding' : 'Next';
    $('gSkip').hidden = i === GUIDE.length - 1;
    const b = step.at && guideRect(step.at);
    if (b) {
      // phones: put the lit part near the top, leaving the bottom of the screen for the window; desktop: centre it
      const phone = matchMedia('(max-width:640px)').matches, ch = $('gCard').offsetHeight, room = innerHeight - ch - 40;
      // a spot near the top that leaves the rest of the screen for the window
      const y = scrollY + b.top - 16 - Math.max(0, (room - b.height) / 2 - 10);
      const fits = b.top >= 8 && b.top + b.height <= innerHeight - 8 && (b.top - ch - 22 > 8 || b.top + b.height + ch + 22 < innerHeight - 8);
      const need = phone ? b.top < 8 || b.top + b.height > room : !fits;
      if (need) { scrollTo({ top: Math.max(0, y), behavior: motionOK() ? 'smooth' : 'auto' }); await wait(motionOK() ? 500 : 30); }
    }
    guidePlace(); $('gNext').focus({ preventScroll: true });
  }
  function guideEnd() {
    if (!G) return;
    try { localStorage.setItem(GUIDE_KEY, '1'); } catch (e) { }
    const g = $('guide'); g.classList.add('out');
    setTimeout(() => { g.hidden = true; g.classList.remove('out'); }, 350);
    removeEventListener('scroll', guidePlace); removeEventListener('resize', guidePlace); document.removeEventListener('keydown', G.key);
    G = null;
  }
  function guideStart() {
    if (G || !S.data) return;
    G = { i: 0, key: e => { if (e.key === 'Escape') guideEnd(); else if (e.key === 'ArrowRight') $('gNext').click(); else if (e.key === 'ArrowLeft' && G.i) $('gBack').click(); } };
    $('guide').hidden = false; addEventListener('scroll', guidePlace, { passive: true }); addEventListener('resize', guidePlace); document.addEventListener('keydown', G.key);
    guideShow(0);
  }
  $('gNext').onclick = () => { if (!G) return; if (G.i === GUIDE.length - 1) { SFX.fanfare(); guideEnd(); } else { SFX.tick(); guideShow(G.i + 1); } };
  $('gBack').onclick = () => { if (G && G.i) { SFX.tick(); guideShow(G.i - 1); } };
  $('gSkip').onclick = () => guideEnd();
  $('guideAgain').onclick = () => { window.scrollTo(0, 0); guideStart(); };
  // a new player sees the guide once, after the title screen and any popup have gone
  function maybeGuide() {
    try { if (localStorage.getItem(GUIDE_KEY)) return; } catch (e) { return; }
    const t = setInterval(() => {
      if (!S.data || $('app').hidden) return;
      if (!$('title').hidden || document.querySelector('.modal:not([hidden])') || BUSY) return;
      clearInterval(t); setTimeout(guideStart, 500);
    }, 400);
  }
  function sectionData() { if (S.tab === 'coin') coinUI().show(); if (S.tab === 'stats') renderStats(); if (S.tab === 'settings') renderPush(); if (S.tab === 'debts') loadDebts(); if (S.tab === 'tavern') { if (TT.mode === 'join' && TT.preview) renderTavern(); else loadTabs(); } }
  // the carousel stops at the ends instead of wrapping round
  const stepTab = d => { const j = TABS.indexOf(S.tab) + d; if (j >= 0 && j < TABS.length) goTab(TABS[j]); };
  function tabEnds() { const i = TABS.indexOf(S.tab); $('tabPrev').disabled = i <= 0; $('tabNext').disabled = i >= TABS.length - 1; }
  $('tabPrev').onclick = () => stepTab(-1); $('tabNext').onclick = () => stepTab(1);
  { let x0 = null; const nav = document.querySelector('.tabbar .tabs');
    nav.addEventListener('pointerdown', e => { x0 = e.clientX; });
    nav.addEventListener('pointerup', e => { if (x0 != null && Math.abs(e.clientX - x0) > 40) { stepTab(e.clientX < x0 ? 1 : -1); e.preventDefault(); } x0 = null; });
    nav.addEventListener('pointercancel', () => { x0 = null; });
    // tapping or focusing a tab makes the browser scroll the strip; the carousel does its own positioning
    nav.addEventListener('scroll', () => { if (nav.scrollLeft && matchMedia('(max-width:640px)').matches) nav.scrollLeft = 0; });
    if (window.ResizeObserver) new ResizeObserver(placeTabs).observe(nav); else window.addEventListener('resize', placeTabs); }
  const owner = () => S.data.hoard.created_by === S.uid;
  function renderLedger() {
    const all = S.data.entries.filter(e => S.filter === 'all' || e.user_id === S.uid), rows = all.slice(0, S.shown);
    $('fAll').setAttribute('aria-pressed', S.filter === 'all'); $('fMine').setAttribute('aria-pressed', S.filter === 'mine');
    const reacts = {}, notes = {};
    S.data.reactions.forEach(r => { ((reacts[r.entry_id] = reacts[r.entry_id] || {})[r.emoji] = reacts[r.entry_id][r.emoji] || []).push(r.user_id); });
    S.data.comments.forEach(c => { (notes[c.entry_id] = notes[c.entry_id] || []).push(c); });
    $('ledger').innerHTML = rows.length ? rows.map(e => {
      const n = nameOf(e.user_id), can = e.user_id === S.uid || owner(), rx = reacts[e.id] || {}, cm = notes[e.id] || [], open = S.openEntry === e.id;
      const tag = e.amount < 0 && e.tag ? `<span class="rtag">${esc(REASON[e.tag] || e.tag)}</span>` : '';
      const pills = Object.entries(rx).map(([em, us]) => `<button type="button" class="rx${us.includes(S.uid) ? ' on' : ''}" data-rx="${esc(e.id)}" data-em="${em}" title="${esc(us.map(u => u === S.uid ? 'You' : nameOf(u)).join(', '))}">${em} ${us.length}</button>`).join('');
      const thread = open ? `<div class="thread"><div class="pick">${EMOJIS.map(em => `<button type="button" data-rx="${esc(e.id)}" data-em="${em}" aria-label="React ${em}" aria-pressed="${!!(rx[em] && rx[em].includes(S.uid))}">${em}</button>`).join('')}</div>${cm.map(c => `<div class="cm"><span class="av sm" style="background:${colorOf(c.user_id)}">${esc(nameOf(c.user_id)[0] || '?')}</span><p><b>${esc(c.user_id === S.uid ? 'You' : nameOf(c.user_id))}</b> ${esc(c.body)} <small>${esc(ago(c.created_at))}</small></p>${c.user_id === S.uid || owner() ? `<button type="button" class="x sm" data-dc="${esc(c.id)}" aria-label="Delete comment">×</button>` : ''}</div>`).join('')}<form class="inline cmf" data-cf="${esc(e.id)}"><input class="in" maxlength="120" placeholder="Say something nice…" aria-label="Comment" required><button class="btn">Send</button></form></div>` : '';
      return `<div class="le${open ? ' open' : ''}"><span class="av" style="background:${colorOf(e.user_id)}">${esc(n[0] || '?')}</span><div><b>${esc(e.note || (e.amount > 0 ? 'Coins in' : 'Coins out'))}</b><small>${esc(e.user_id === S.uid ? 'You' : n)} · ${esc(dateTxt(e.created_at))}${e.pending ? ' · <span class="pend">waiting to sync</span>' : ''}</small>${tag}</div><span class="a${e.amount < 0 ? ' o' : ''}">${e.amount > 0 ? '+' : '−'}${esc(fmt(Math.abs(e.amount)))}</span>${can ? `<button type="button" class="x" data-del="${esc(e.id)}" aria-label="Remove entry">×</button>` : '<span></span>'}<div class="social">${pills}<button type="button" class="rx add" data-open="${esc(e.id)}" aria-expanded="${open}">${cm.length ? '💬 ' + cm.length : '💬 ☺'}</button></div>${thread}</div>`;
    }).join('') : `<p class="empty">${S.filter === 'mine' ? 'You haven’t logged any coins yet.' : 'No coins logged yet. Drop some in the jar, then record them above.'}</p>`;
    $('more').hidden = all.length <= S.shown;
  }
  function renderParty(c) {
    const ms = [...S.data.members], tot = c.xp || 1;
    const ids = new Set(ms.map(m => m.user_id)); Object.keys(c.per).forEach(u => { if (!ids.has(u)) ms.push({ user_id: u, display_name: 'Former member', role: 'gone' }); });
    ms.sort((a, b) => (c.per[b.user_id] || 0) - (c.per[a.user_id] || 0));
    const h = S.data.hoard, sp = splitNow();
    $('board').innerHTML = ms.map(m => {
      const v = c.per[m.user_id] || 0, me = m.user_id === S.uid, col = colorOf(m.user_id);
      const rm = owner() && !me && m.role === 'member' ? `<button type="button" class="x" data-rm="${esc(m.user_id)}" aria-label="Remove ${esc(m.display_name)}">×</button>` : '';
      let share = '';
      if (sp && m.role !== 'gone') {
        const got = sp.per[m.user_id] || 0, done = got >= h.split_amount, onTrack = got >= h.split_amount * sp.frac;
        share = `<p class="share ${done ? 'done' : onTrack ? 'ok' : 'behind'}">${esc(fmt(got))} of ${esc(fmt(h.split_amount))} this ${h.split_period} · ${done ? '✓ Done' : onTrack ? 'On track' : 'Behind'}</p>`;
      }
      return `<div class="pm"><span class="av" style="background:${col}">${esc(m.display_name[0] || '?')}</span><div><span class="nm">${esc(m.display_name)}</span>${me ? '<span class="tag">you</span>' : ''}${m.role === 'owner' ? '<span class="tag">owner</span>' : ''}</div><span class="end"><span class="amtv">${esc(fmt(v))} · ${Math.round(v / tot * 100)}%</span>${rm}</span><div class="track"><i style="width:${(v / tot * 100).toFixed(1)}%;background:${col}"></i></div>${share}</div>`;
    }).join('') + `<p class="small">Taken out so far: ${esc(fmt(c.out))}</p>`;
    $('splitBox').innerHTML = `<h3>Contribution split</h3>` + (h.split_on && h.split_amount
      ? `<p class="small">Everyone adds <b>${esc(fmt(h.split_amount))}</b> a ${esc(h.split_period)}. ${sp ? `${sp.left} day${sp.left === 1 ? '' : 's'} left in this ${esc(h.split_period)}.` : ''}</p><div class="row-btns"><button class="btn" type="button" id="splitEdit">Change</button><button class="ghost" type="button" id="splitOff">Turn off</button></div>`
      : `<p class="small">Off: everyone adds what they can.</p><div class="row-btns"><button class="btn" type="button" id="splitEdit">Set up a split</button></div>`);
    $('invCode').textContent = S.data.hoard.invite_code;
    const demo = S.store.mode === 'demo';
    $('invHint').textContent = demo ? 'Invites work once the app is connected to Supabase. This is the code your friends would type:' : 'Friends open the app, choose “Join with a code” and type this:';
    $('newCode').hidden = !owner();
    const me = S.data.members.find(m => m.user_id === S.uid);
    if (document.activeElement !== $('myName')) $('myName').value = me ? me.display_name : '';
  }
  function renderBestiary(c) {
    const sp = S.data.hoard.species;
    $('best').innerHTML = SP[sp].st.map((nm, i) => `<div class="bc${c.st < i ? ' lock' : ''}${c.st === i ? ' now' : ''}"><svg viewBox="${i ? Art.BOX[sp] : '-85 -125 170 160'}">${i ? Art.creature(sp, i, 'open') : Art.nest() + Art.egg(sp, 0)}</svg><b>${c.st < i ? '???' : esc(nm)}</b><span>${i ? 'at ' + esc(fmt(c.goal * T[i])) : 'start'}</span></div>`).join('');
  }
  function renderSettings() {
    const h = S.data.hoard;
    if (!$('p-settings').contains(document.activeElement)) {
      $('sName').value = h.name; $('sPet').value = h.pet_name; $('sGoal').value = h.goal;
      $('sCur').innerHTML = Object.entries(CUR).map(([k, o]) => `<option value="${k}"${k === h.currency ? ' selected' : ''}>${o.l}</option>`).join('');
    }
    $('leave').textContent = owner() ? 'Delete this hoard for everyone' : 'Leave this hoard';
    $('sfxSwitch').checked = SFX.on; $('bgmSwitch2').checked = BGM.want;
    const st = S.store;
    if (st.mode === 'demo') $('acct').innerHTML = '<p class="small">Demo mode: saved in this browser only. Connect Supabase (README, step 1) to share hoards and keep them across devices.</p>';
    else if (st.isGuest()) $('acct').innerHTML = `<p class="small">You’re using a guest account tied to this device. Add your email to keep your hoards if you switch phones.</p><form class="inline" id="linkF" style="margin-top:10px"><input class="in" id="linkEmail" type="email" placeholder="you@example.com" required aria-label="Email"><button class="btn">Save account</button></form><p class="small" style="margin-top:12px">Already saved an account on another device?</p><form class="inline" id="signF" style="margin-top:6px"><input class="in" id="signEmail" type="email" placeholder="you@example.com" required aria-label="Email to sign in"><button class="btn">Email me a link</button></form>`;
    else $('acct').innerHTML = `<p class="small">Signed in as <b>${esc(st.email())}</b>.</p><div class="row-btns"><button class="ghost" id="signOut" type="button">Sign out</button></div>`;
    $('installBox').innerHTML = S.installEvt ? '<div class="row-btns"><button class="btn" id="install2" type="button">Install the app</button></div>' : (matchMedia('(display-mode: standalone)').matches ? '<p class="small" style="margin-top:14px">Running as an installed app.</p>' : '<p class="small" style="margin-top:14px">To install: on Android or desktop Chrome, use the menu’s “Install app”. On iPhone, tap Share, then “Add to Home Screen”.</p>');
  }

  /* ---------- contribution split ---------- */
  function periodStart(kind, t = new Date()) {
    const d = new Date(t); d.setHours(0, 0, 0, 0);
    if (kind === 'week') { const wd = (d.getDay() + 6) % 7; d.setDate(d.getDate() - wd); } else d.setDate(1);
    return d;
  }
  function splitNow() {
    const h = S.data.hoard; if (!h.split_on || !h.split_amount) return null;
    const a = periodStart(h.split_period), b = new Date(a); h.split_period === 'week' ? b.setDate(b.getDate() + 7) : b.setMonth(b.getMonth() + 1);
    const per = {}; S.data.entries.forEach(e => { const t = Date.parse(e.created_at); if (e.amount > 0 && t >= a && t < b) per[e.user_id] = (per[e.user_id] || 0) + e.amount; });
    return { per, frac: clamp((Date.now() - a) / (b - a), 0, 1), left: Math.max(1, Math.ceil((b - Date.now()) / DAY)) };
  }
  function openSplit(mode) {
    const h = S.data.hoard; S.splitMode = mode;
    $('splitF').querySelector('h2').textContent = mode === 'prompt' ? 'Split the saving?' : 'Contribution split';
    $('splitF').querySelector('p').textContent = mode === 'prompt' ? 'Your party has grown. Do you want everyone to chip in the same amount? Hoardling shows who’s on track and reminds people near the end of each period.' : 'Everyone chips in the same amount each week or month.';
    $('spNo').textContent = mode === 'prompt' ? 'No thanks' : 'Cancel';
    $('spAmt').value = h.split_amount || Math.max(1, Math.round(h.goal / 10 / Math.max(2, S.data.members.length)));
    $('spPer').value = h.split_period || 'month';
    $('splitM').hidden = false; $('spAmt').focus();
  }
  $('splitF').onsubmit = async e => {
    e.preventDefault(); const v = parseFloat($('spAmt').value); if (!(v > 0)) return;
    $('splitM').hidden = true;
    try { await S.store.updateHoard(S.id, { split_asked: true, split_on: true, split_amount: Math.round(v * 100) / 100, split_period: $('spPer').value }); S.store.notify(S.id, 'split'); await refresh({ keepSay: true }); toast('Split saved. Everyone can see their share on the Party tab.'); } catch (er) { toast(er.message); }
  };
  $('spNo').onclick = async () => {
    $('splitM').hidden = true;
    if (S.splitMode === 'prompt') { try { await S.store.updateHoard(S.id, { split_asked: true }); await refresh({ keepSay: true }); } catch (er) { toast(er.message); } }
  };
  function maybeAskSplit() {
    const h = S.data.hoard;
    if (!h.split_asked && S.data.members.length >= 2 && !S.splitAskedOnce && $('lvl').hidden) { S.splitAskedOnce = true; setTimeout(() => S.data && !S.data.hoard.split_asked && openSplit('prompt'), 900); }
  }

  /* ---------- goals, streaks, challenges, badges ---------- */
  const CH_BASE = { PHP: 20, USD: 1, EUR: 1, GBP: 1, JPY: 100, GP: 1 };
  function challengeState() {
    const h = S.data.hoard; if (!h.challenge || !h.challenge_start || !h.challenge_amount) return null;
    const weekly = h.challenge === '52week', n = weekly ? 52 : 30, len = weekly ? 7 : 1;
    const [y, m, d] = h.challenge_start.split('-').map(Number), start = new Date(y, m - 1, d);
    const at = i => { const x = new Date(start); x.setDate(x.getDate() + i * len); return x; };
    const sums = new Array(n).fill(0);
    S.data.entries.forEach(e => { if (e.amount <= 0) return; const t = new Date(e.created_at); const i = Math.floor(Math.round((new Date(t.getFullYear(), t.getMonth(), t.getDate()) - start) / DAY) / len); if (i >= 0 && i < n) sums[i] += e.amount; });
    const today = new Date(); today.setHours(0, 0, 0, 0);
    const now = Math.floor(Math.round((today - start) / DAY) / len);
    const cells = sums.map((v, i) => { const target = weekly ? (i + 1) * h.challenge_amount : h.challenge_amount; return { i, v, target, done: v >= target - .001, state: v >= target - .001 ? 'done' : i < now ? 'missed' : i === now ? 'now' : 'later', from: at(i) }; });
    const total = cells.reduce((a, c) => a + c.target, 0);
    return { weekly, n, cells, now, done: cells.filter(c => c.done).length, total, over: now >= n, complete: cells.every(c => c.done) };
  }
  function badges(c) {
    const h = S.data.hoard, mine = S.data.entries.filter(e => e.user_id === S.uid && e.amount > 0).length, unit = CUR[h.currency].g / 10, ch = challengeState();
    const list = [
      ['first', '🪙', 'First coin', 'Drop the first coin in the jar', c.xp > 0],
      ['hatch', '🐣', 'Hatched', `${h.pet_name} came out of the egg`, c.st >= 1],
      ['grown', '👑', 'Fully grown', `${h.pet_name} reached the final form`, c.st >= 5],
      ['m1', '💰', `${fmt(unit)} hoard`, `Add ${fmt(unit)} in total`, c.xp >= unit],
      ['m2', '💎', `${fmt(unit * 5)} hoard`, `Add ${fmt(unit * 5)} in total`, c.xp >= unit * 5],
      ['m3', '🏰', `${fmt(unit * 10)} hoard`, `Add ${fmt(unit * 10)} in total`, c.xp >= unit * 10],
      ['goal', '🏆', 'Goal reached', 'Have the whole goal in the jar at once', c.bal >= c.goal || !!S.goalHit],
      ['s3', '🔥', '3-day streak', 'Add coins 3 days in a row', c.streak.best >= 3],
      ['s7', '☄️', '7-day streak', 'Add coins 7 days in a row', c.streak.best >= 7],
      ['s30', '🌋', '30-day streak', 'Add coins 30 days in a row', c.streak.best >= 30],
      ['chal', '📅', 'Challenger', 'Finish a savings challenge', !!(ch && ch.complete)],
      ['p3', '🛡️', 'Party of three', 'Have 3 people in the hoard', S.data.members.length >= 3],
      ['p5', '⚔️', 'Full party', 'Have 5 people in the hoard', S.data.members.length >= 5],
      ['d10', '✍️', 'Regular', 'Log 10 deposits yourself', mine >= 10],
      ['d50', '📜', 'Ledger keeper', 'Log 50 deposits yourself', mine >= 50],
      ['fed', TREAT[h.species], 'First meal', `Feed ${h.pet_name}`, !!h.fed_at],
      ['play', '🧶', 'Playtime', `Play with ${h.pet_name}`, !!h.played_at],
      ['talk', '💬', 'Chatterbox', 'Comment on a ledger entry', S.data.comments.some(x => x.user_id === S.uid)]
    ];
    return list.map(([id, icon, name, desc, got]) => ({ id, icon, name, desc, got }));
  }
  function checkBadges(c, quiet) {
    const key = 'hoardling-badges-' + S.id, got = badges(c).filter(b => b.got);
    let seen = null; try { seen = JSON.parse(localStorage.getItem(key)); } catch (e) { }
    const fresh = seen ? got.filter(b => !seen.includes(b.id)) : [];
    try { localStorage.setItem(key, JSON.stringify(got.map(b => b.id))); } catch (e) { }
    if (!quiet && fresh.length) { setTimeout(() => { SFX.chirp(); toast(`Badge earned: ${fresh.map(b => b.icon + ' ' + b.name).join(', ')}`); }, 1200); }
  }
  function checkGoal(c, before) {
    const key = 'hoardling-goal-' + S.id; let hit = null; try { hit = localStorage.getItem(key); } catch (e) { }
    if (c.bal >= c.goal) {
      S.goalHit = true;
      if (hit !== String(c.goal)) { try { localStorage.setItem(key, String(c.goal)); } catch (e) { } if (before) goalModal(); }
    } else if (hit && c.bal < c.goal * .9) { try { localStorage.removeItem(key); } catch (e) { } }
  }
  function renderGoals(c) {
    const h = S.data.hoard, p = clamp(c.bal / c.goal, 0, 1);
    $('goalCard').innerHTML = `<div class="gc"><span class="gicon" aria-hidden="true">🎯</span><div><b>${esc(h.goal_name || 'Name your goal below')}</b><p class="small">${esc(fmt(Math.max(0, c.bal)))} of ${esc(fmt(c.goal))}${c.bal >= c.goal ? ' · reached!' : ` · ${esc(fmt(c.goal - Math.max(0, c.bal)))} to go`}</p></div><b class="gpct">${Math.floor(p * 100)}%</b></div><div class="bar big"><i style="width:${p * 100}%${p >= 1 ? ';background:#5aa469' : ''}"></i></div>`;
    if (!$('goalF').contains(document.activeElement)) { $('gName').value = h.goal_name || ''; $('gAmt').value = h.goal; }
    const sk = c.streak;
    $('streaks').innerHTML = `<div class="tile"><b>${sk.party ? '🔥 ' + sk.party : '—'}</b><span>Party streak${sk.party && !sk.today ? ' · add today to keep it' : ''}</span></div><div class="tile"><b>${sk.mine || '—'}</b><span>Your streak</span></div><div class="tile"><b>${sk.best || '—'}</b><span>Best ever</span></div>`;
    const ch = challengeState(), base = CH_BASE[h.currency] || 1;
    if (!ch || ch.over) {
      $('challenge').innerHTML = (ch ? `<p class="done-note">${ch.complete ? '🎉 Challenge complete!' : `Last challenge: ${ch.done} of ${ch.n} ${ch.weekly ? 'weeks' : 'days'} done.`}</p>` : '') +
        `<p class="small">Pick one for the whole party. It ticks itself off as coins come in.</p>
        <form class="chopt" data-ch="52week"><b>52-week challenge</b><p class="small">Week 1 add one step, week 2 two steps… up to 52 steps in week 52.</p><label>Step<input class="in" type="number" min="1" step="any" inputmode="decimal" value="${base}"></label><p class="small chsum"></p><button class="btn">Start</button></form>
        <form class="chopt" data-ch="daily"><b>Daily challenge</b><p class="small">Add the same amount every day for 30 days.</p><label>Each day<input class="in" type="number" min="1" step="any" inputmode="decimal" value="${base}"></label><p class="small chsum"></p><button class="btn">Start</button></form>`;
      chSums();
    } else {
      const cur = ch.cells[Math.min(ch.now, ch.n - 1)];
      $('challenge').innerHTML = `<div class="chhead"><b>${ch.weekly ? '52-week challenge' : `${esc(fmt(h.challenge_amount))} a day for 30 days`}</b><span class="small">${ch.weekly ? 'Week' : 'Day'} ${ch.now + 1} of ${ch.n} · ${ch.done} done</span></div>
        <p class="small">This ${ch.weekly ? 'week' : 'day'}: ${esc(fmt(cur.v))} of ${esc(fmt(cur.target))}${cur.done ? ' ✓' : ''}. Whole challenge: ${esc(fmt(ch.total))}.</p>
        <div class="cells ${ch.weekly ? 'w' : 'd'}">${ch.cells.map(x => `<span class="cell ${x.state}" title="${ch.weekly ? 'Week' : 'Day'} ${x.i + 1}: ${esc(fmt(x.v))} of ${esc(fmt(x.target))}">${x.done ? '✓' : x.i + 1}</span>`).join('')}</div>
        <div class="row-btns"><button class="ghost danger" type="button" id="chStop">Stop the challenge</button></div>`;
    }
    $('badges').innerHTML = badges(c).map(b => `<div class="bd${b.got ? '' : ' lock'}" title="${esc(b.desc)}"><span aria-hidden="true">${b.icon}</span><b>${esc(b.name)}</b><small>${esc(b.got ? 'Earned' : b.desc)}</small></div>`).join('');
  }
  function chSums() {
    document.querySelectorAll('#challenge .chopt').forEach(f => {
      const v = parseFloat(f.querySelector('input').value) || 0;
      f.querySelector('.chsum').textContent = v > 0 ? `Total: ${fmt(f.dataset.ch === '52week' ? v * 1378 : v * 30)}` : '';
    });
  }
  $('challenge').addEventListener('input', chSums);
  $('challenge').addEventListener('submit', async e => {
    e.preventDefault(); const f = e.target.closest('.chopt'); if (!f) return;
    const v = parseFloat(f.querySelector('input').value); if (!(v > 0)) return toast('Pick an amount above zero.');
    const d = new Date(), start = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    try { await S.store.updateHoard(S.id, { challenge: f.dataset.ch, challenge_amount: Math.round(v * 100) / 100, challenge_start: start }); S.store.notify(S.id, 'challenge'); await refresh({ keepSay: true }); SFX.chirp(); toast('Challenge started. Good luck!'); } catch (er) { toast(er.message); }
  });
  let chArm = 0;
  $('challenge').addEventListener('click', async e => {
    if (e.target.id !== 'chStop') return;
    if (!chArm) { chArm = setTimeout(() => { chArm = 0; if (S.data) renderGoals(calc()); }, 3500); e.target.textContent = 'Tap again to stop'; return; }
    clearTimeout(chArm); chArm = 0;
    try { await S.store.updateHoard(S.id, { challenge: null, challenge_amount: null, challenge_start: null }); await refresh({ keepSay: true }); } catch (er) { toast(er.message); }
  });
  $('goalF').onsubmit = async e => {
    e.preventDefault(); const goal = parseFloat($('gAmt').value); if (!(goal > 0)) return toast('The goal must be above zero.');
    try { await S.store.updateHoard(S.id, { goal_name: $('gName').value.trim().slice(0, 40), goal }); document.activeElement.blur(); await refresh({ keepSay: true }); toast('Goal saved'); } catch (er) { toast(er.message); }
  };

  /* ---------- stats ---------- */
  const SVGNS = 'http://www.w3.org/2000/svg';
  function tip(el, html, x, y) {
    let t = el.querySelector('.tip'); if (!t) { t = document.createElement('div'); t.className = 'tip'; el.appendChild(t); }
    if (html == null) { t.hidden = true; return; }
    t.hidden = false; t.innerHTML = html; const w = el.clientWidth;
    t.style.left = clamp(x - t.offsetWidth / 2, 0, w - t.offsetWidth) + 'px'; t.style.top = Math.max(0, y - t.offsetHeight - 10) + 'px';
  }
  // a round top for the y axis, split into 4 even steps
  function niceTop(v) { const raw = Math.max(v, 1) / 4, mag = Math.pow(10, Math.floor(Math.log10(raw))), step = [1, 2, 2.5, 5, 10].map(m => m * mag).find(s => s >= raw); return step * 4; }
  function renderStats() {
    if (!S.data) return;
    const es = [...S.data.entries].reverse(), ins = es.filter(e => e.amount > 0), outs = es.filter(e => e.amount < 0), c = calc();
    const now = new Date(), mStart = new Date(now.getFullYear(), now.getMonth(), 1);
    const thisMonth = ins.filter(e => Date.parse(e.created_at) >= mStart).reduce((a, e) => a + e.amount, 0);
    const big = ins.reduce((a, e) => Math.max(a, e.amount), 0);
    $('tiles').innerHTML = [[fmt(c.xp), 'Added in total'], [fmt(c.out), 'Taken out'], [fmt(thisMonth), 'Added this month'], [String(ins.length), 'Deposits'], [fmt(ins.length ? c.xp / ins.length : 0), 'Average deposit'], [fmt(big), 'Biggest deposit']]
      .map(([v, l]) => `<div class="tile"><b>${esc(v)}</b><span>${esc(l)}</span></div>`).join('');
    // balance over time
    const box = $('balChart'), W = Math.max(280, box.clientWidth || 600), Hh = 220, P = { l: 56, r: 14, t: 14, b: 28 };
    if (!es.length) { box.innerHTML = '<p class="empty">No coins logged yet.</p>'; } else {
      let run = 0; const pts = es.map(e => { run += e.amount; return [Date.parse(e.created_at), run, e]; });
      const t0 = pts[0][0], t1 = Math.max(Date.now(), t0 + DAY), vmax = niceTop(Math.max(...pts.map(p => p[1]), c.goal * .1));
      const X = t => P.l + (t - t0) / (t1 - t0) * (W - P.l - P.r), Y = v => Hh - P.b - v / vmax * (Hh - P.t - P.b);
      let d = `M${X(t0).toFixed(1)} ${Y(0).toFixed(1)}`; pts.forEach(([t, v], i) => { d += ` L${X(t).toFixed(1)} ${Y(i ? pts[i - 1][1] : 0).toFixed(1)} L${X(t).toFixed(1)} ${Y(v).toFixed(1)}`; });
      d += ` L${X(t1).toFixed(1)} ${Y(run).toFixed(1)}`;
      const grid = [0, .25, .5, .75, 1].map(f => { const v = vmax * f, y = Y(v).toFixed(1); return `<line x1="${P.l}" x2="${W - P.r}" y1="${y}" y2="${y}" class="gl"/><text x="${P.l - 8}" y="${+y + 4}" text-anchor="end" class="ax">${esc(fmt(Math.round(v)))}</text>`; }).join('');
      const goalY = c.goal <= vmax ? `<line x1="${P.l}" x2="${W - P.r}" y1="${Y(c.goal).toFixed(1)}" y2="${Y(c.goal).toFixed(1)}" class="goal"/><text x="${W - P.r}" y="${(Y(c.goal) - 6).toFixed(1)}" text-anchor="end" class="ax">Goal</text>` : '';
      const lbl = t => new Date(t).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
      box.innerHTML = `<svg viewBox="0 0 ${W} ${Hh}" width="${W}" height="${Hh}" role="img" aria-label="Amount in the jar over time, now ${esc(fmt(run))}"><defs><pattern id="hatch" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="7" height="7" fill="#e9a93a" opacity=".16"/><line x1="0" y1="0" x2="0" y2="7" stroke="#c98a1f" stroke-width="2" opacity=".55"/></pattern></defs>${grid}${goalY}<path d="${d} L${X(t1).toFixed(1)} ${Y(0)} Z" class="area"/><path d="${d}" class="line"/><text x="${P.l}" y="${Hh - 8}" class="ax">${lbl(t0)}</text><text x="${W - P.r}" y="${Hh - 8}" text-anchor="end" class="ax">Today</text><line class="xh" y1="${P.t}" y2="${Hh - P.b}" x1="-10" x2="-10"/><circle class="dot" r="5" cx="-10" cy="-10"/></svg>`;
      const svg = box.querySelector('svg');
      svg.onpointermove = ev => {
        const r = svg.getBoundingClientRect(), x = (ev.clientX - r.left) * W / r.width, t = t0 + (x - P.l) / (W - P.l - P.r) * (t1 - t0);
        let k = 0; pts.forEach((p, i) => { if (p[0] <= t) k = i; });
        const [pt, pv, pe] = pts[k]; svg.querySelector('.xh').setAttribute('x1', X(pt)); svg.querySelector('.xh').setAttribute('x2', X(pt));
        svg.querySelector('.dot').setAttribute('cx', X(pt)); svg.querySelector('.dot').setAttribute('cy', Y(pv));
        tip(box, `<b>${esc(fmt(pv))}</b><br>${esc(lbl(pt))} · ${esc(nameOf(pe.user_id))} ${pe.amount > 0 ? '+' : '−'}${esc(fmt(Math.abs(pe.amount)))}`, X(pt) * r.width / W, Y(pv) * r.height / Hh);
      };
      svg.onpointerleave = () => { tip(box, null); svg.querySelector('.xh').setAttribute('x1', -10); svg.querySelector('.xh').setAttribute('x2', -10); svg.querySelector('.dot').setAttribute('cx', -10); };
    }
    // added each month, stacked by person
    const mb = $('monthChart'), MW = Math.max(280, mb.clientWidth || 600), MH = 230, MP = { l: 56, r: 10, t: 12, b: 30 };
    if (!ins.length) { mb.innerHTML = ''; $('monthLegend').innerHTML = ''; } else {
      const first = new Date(ins[0].created_at), months = [];
      for (let d = new Date(now.getFullYear(), now.getMonth(), 1), i = 0; i < 6; i++, d = new Date(d.getFullYear(), d.getMonth() - 1, 1)) { months.unshift(d); if (d <= first) break; }
      const people = Object.entries(c.per).sort((a, b) => b[1] - a[1]).map(p => p[0]);
      const vals = months.map(m => { const n = new Date(m.getFullYear(), m.getMonth() + 1, 1), o = {}; ins.forEach(e => { const t = Date.parse(e.created_at); if (t >= m && t < n) o[e.user_id] = (o[e.user_id] || 0) + e.amount; }); return o; });
      const vmax = niceTop(Math.max(1, ...vals.map(o => Object.values(o).reduce((a, b) => a + b, 0))));
      const slot = (MW - MP.l - MP.r) / months.length, bw = Math.min(46, slot * .56), Y = v => MH - MP.b - v / vmax * (MH - MP.t - MP.b);
      let bars = '';
      vals.forEach((o, i) => {
        let acc = 0; const x = MP.l + slot * i + (slot - bw) / 2, segs = people.filter(u => o[u]);
        segs.forEach((u, j) => {
          const y0 = Y(acc), y1 = Y(acc + o[u]); acc += o[u];
          const top = j === segs.length - 1, hgt = Math.max(1, y0 - y1 - 2);
          bars += `<path class="seg" data-i="${i}" data-u="${esc(u)}" fill="${colorOf(u)}" d="M${x} ${(y1 + hgt).toFixed(1)} V${(y1 + (top ? 4 : 0)).toFixed(1)} ${top ? `Q${x} ${y1.toFixed(1)} ${x + 4} ${y1.toFixed(1)} H${x + bw - 4} Q${x + bw} ${y1.toFixed(1)} ${x + bw} ${(y1 + 4).toFixed(1)}` : `H${x + bw}`} V${(y1 + hgt).toFixed(1)} Z"/>`;
        });
        bars += `<text x="${x + bw / 2}" y="${MH - 10}" text-anchor="middle" class="ax">${esc(months[i].toLocaleDateString(undefined, { month: 'short' }))}</text>`;
      });
      const grid = [0, .5, 1].map(f => { const v = vmax * f, y = Y(v).toFixed(1); return `<line x1="${MP.l}" x2="${MW - MP.r}" y1="${y}" y2="${y}" class="gl"/><text x="${MP.l - 8}" y="${+y + 4}" text-anchor="end" class="ax">${esc(fmt(Math.round(v)))}</text>`; }).join('');
      mb.innerHTML = `<svg viewBox="0 0 ${MW} ${MH}" width="${MW}" height="${MH}" role="img" aria-label="Coins added each month, by person">${grid}${bars}</svg>`;
      $('monthLegend').innerHTML = people.map(u => `<span><i style="background:${colorOf(u)}"></i>${esc(u === S.uid ? 'You' : nameOf(u))}</span>`).join('');
      const svg = mb.querySelector('svg');
      svg.onpointermove = ev => {
        const seg = ev.target.closest('.seg'); if (!seg) return tip(mb, null);
        const r = svg.getBoundingClientRect(), i = +seg.dataset.i, u = seg.dataset.u, b = seg.getBBox();
        tip(mb, `<b>${esc(u === S.uid ? 'You' : nameOf(u))}</b><br>${esc(months[i].toLocaleDateString(undefined, { month: 'long' }))}: ${esc(fmt(vals[i][u]))}`, (b.x + b.width / 2) * r.width / MW, b.y * r.height / MH);
      };
      svg.onpointerleave = () => tip(mb, null);
    }
    // reasons
    const rs = {}; outs.forEach(e => { rs[e.tag || ''] = (rs[e.tag || ''] || 0) - e.amount; });
    const rl = Object.entries(rs).sort((a, b) => b[1] - a[1]), rmax = Math.max(1, ...rl.map(r => r[1]));
    $('reasonList').innerHTML = rl.length ? rl.map(([k, v]) => `<div class="rrow"><span>${esc(REASON[k] || 'No reason given')}</span><div class="track"><i style="width:${(v / rmax * 100).toFixed(1)}%"></i></div><b>${esc(fmt(v))}</b></div>`).join('') : '<p class="empty">Nothing has been taken out yet.</p>';
  }
  let rsT; window.addEventListener('resize', () => { clearTimeout(rsT); rsT = setTimeout(() => { if (S.data && S.tab === 'stats') renderStats(); }, 200); });

  /* ---------- coin counter ---------- */
  const CNT = {};
  function renderCount() {
    const list = DENOMS[cur()] || DENOMS.PHP;
    $('denoms').innerHTML = list.map(([v, l, k]) => `<div class="dn ${k}"><span class="face">${esc(l)}</span><button type="button" class="rb" data-dn="${v}" data-d="-1" aria-label="One fewer ${esc(l)}">−</button><b>${CNT[v] || 0}</b><button type="button" class="rb" data-dn="${v}" data-d="1" aria-label="One more ${esc(l)}">+</button></div>`).join('');
    const tot = list.reduce((a, [v]) => a + v * (CNT[v] || 0), 0);
    $('cTotal').textContent = fmt(Math.round(tot * 100) / 100); return tot;
  }
  $('countBtn').onclick = () => { renderCount(); $('countM').hidden = false; };
  $('denoms').onclick = e => { const b = e.target.closest('[data-dn]'); if (!b) return; const v = +b.dataset.dn; CNT[v] = Math.max(0, (CNT[v] || 0) + +b.dataset.d); if (+b.dataset.d > 0) SFX.tick(); renderCount(); };
  $('cReset').onclick = () => { Object.keys(CNT).forEach(k => delete CNT[k]); renderCount(); };
  $('cClose').onclick = () => { $('countM').hidden = true; };
  $('cUse').onclick = () => { const t = renderCount(); if (t > 0) { $('amt').value = Math.round(t * 100) / 100; Object.keys(CNT).forEach(k => delete CNT[k]); } $('countM').hidden = true; $('amt').focus(); };

  /* ---------- feeding and playing ---------- */
  async function care(kind) {
    if (!S.data) return;
    const c = calc(), sp = S.data.hoard.species;
    if (c.st === 0) { bubble('*the egg doesn’t eat yet… but it’s warm*'); return; }
    try {
      await S.store.care(S.id, kind);
      if (kind === 'feed') {
        const [x, y] = headAt();
        $('fx2').innerHTML = `<text class="treat" x="${x}" y="${y - 20}" text-anchor="middle" font-size="40">${TREAT[sp]}</text>`;
        SFX.munch(); setTimeout(() => { hop(); hearts(); $('fx2').innerHTML = ''; }, 900);
        const said = pick({ dragon: ['*CHOMP* …more?', '*happy smoke rings*'], wolf: ['*crunch crunch* Awoo!', '*buries half for later*'], phoenix: ['*nibbles daintily* Delicious!', '*a warm, full trill*'] }[sp]);
        $('say').textContent = said; setTimeout(() => bubble(said), 900);
      } else {
        const [x, y] = headAt();
        $('fx2').innerHTML = `<g class="ball" style="--x:${x - 120}px"><circle cx="${x - 120}" cy="${y + 120}" r="14" fill="#e0533b" stroke="#3d2a1f" stroke-width="2.5"/><path d="M${x - 134} ${y + 120}h28" stroke="#fffaf3" stroke-width="3"/></g>`;
        SFX.boing(); $('scene').classList.add('jam'); setTimeout(() => { $('scene').classList.remove('jam'); $('fx2').innerHTML = ''; if (!S.music) renderScene(); }, 2400);
        const said = pick({ dragon: ['*pounces on the ball, tail wagging*', 'Again! AGAIN!'], wolf: ['*zoomies around the table*', '*brings the ball back, very proud*'], phoenix: ['*bats the ball with a wing*', '*does a tiny loop-the-loop*'] }[sp]);
        $('say').textContent = said; bubble(said);
      }
      await refresh({ keepSay: true });
    } catch (e) { toast(e.message); }
  }
  $('feedBtn').onclick = () => care('feed');
  $('playBtn').onclick = () => care('play');

  /* ---------- sound effects (made on the fly, no files) ---------- */
  const SFX = (() => {
    let on = (() => { try { return localStorage.getItem('hoardling-sfx') !== 'off'; } catch (e) { return true; } })();
    const ctx = () => { const c = bgmCtx(); if (c && c.state !== 'running') c.resume().catch(() => { }); return c; };
    function tone(f, t, len, type = 'sine', vol = .2, slide) {
      const c = ctx(); if (!c || !on) return;
      const o = c.createOscillator(), g = c.createGain(), s = c.currentTime + t;
      o.type = type; o.frequency.setValueAtTime(f, s); if (slide) o.frequency.exponentialRampToValueAtTime(slide, s + len);
      g.gain.setValueAtTime(0, s); g.gain.linearRampToValueAtTime(vol, s + .008); g.gain.exponentialRampToValueAtTime(.0008, s + len);
      o.connect(g); g.connect(c.destination); o.start(s); o.stop(s + len + .02);
    }
    function noise(t, len, vol = .25, hp = 1500) {
      const c = ctx(); if (!c || !on) return;
      const b = c.createBuffer(1, Math.ceil(c.sampleRate * len), c.sampleRate), d = b.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 3);
      const src = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); src.buffer = b; f.type = 'highpass'; f.frequency.value = hp; g.gain.value = vol;
      src.connect(f); f.connect(g); g.connect(c.destination); src.start(c.currentTime + t);
    }
    return {
      get on() { return on; }, set(v) { on = v; try { localStorage.setItem('hoardling-sfx', v ? 'on' : 'off'); } catch (e) { } },
      clink() { [0, .09, .2].forEach((t, i) => { tone(2400 + i * 380, t, .25, 'triangle', .12); tone(3700 + i * 300, t, .12, 'sine', .05); }); },
      out() { tone(900, 0, .18, 'triangle', .12, 500); tone(700, .12, .2, 'triangle', .1, 380); },
      tick() { tone(2800, 0, .07, 'triangle', .08); },
      crack() { noise(0, .12, .35, 900); noise(.22, .1, .3, 1200); noise(.5, .25, .4, 700); tone(523, .8, .2, 'triangle', .14); tone(784, .92, .3, 'triangle', .14); },
      chirp() { tone(880, 0, .12, 'sine', .14, 1320); tone(1175, .14, .16, 'sine', .14, 1760); },
      munch() { [0, .16, .32].forEach(t => noise(t, .08, .3, 600)); tone(330, .55, .15, 'sine', .1, 440); },
      boing() { tone(220, 0, .35, 'sine', .2, 660); tone(330, .4, .3, 'sine', .14, 880); },
      fanfare() { [[523, 0], [659, .14], [784, .28], [1047, .44]].forEach(([f, t]) => { tone(f, t, .4, 'triangle', .14); tone(f / 2, t, .4, 'sine', .08); }); tone(1047, .62, .9, 'triangle', .12); }
    };
  })();

  /* ---------- theme ---------- */
  function applyTheme() {
    let pref = 'auto'; try { pref = localStorage.getItem('hoardling-theme') || 'auto'; } catch (e) { }
    const hr = new Date().getHours(), mode = pref === 'auto' ? (hr >= 19 || hr < 6 ? 'dark' : 'light') : pref;
    document.documentElement.dataset.theme = mode;
    const meta = document.querySelector('meta[name=theme-color]:not([media])') || Object.assign(document.head.appendChild(document.createElement('meta')), { name: 'theme-color' });
    document.querySelectorAll('meta[name=theme-color][media]').forEach(m => m.remove());
    meta.content = mode === 'dark' || (mode === 'system' && matchMedia('(prefers-color-scheme: dark)').matches) ? '#1c1612' : '#f6efe4';
    if ($('themeSel')) $('themeSel').value = pref;
  }
  applyTheme(); setInterval(applyTheme, 600000);
  $('themeSel').onchange = () => { try { localStorage.setItem('hoardling-theme', $('themeSel').value); } catch (e) { } applyTheme(); };
  $('sfxSwitch').onchange = () => { SFX.set($('sfxSwitch').checked); if (SFX.on) SFX.chirp(); };

  /* ---------- push notifications ---------- */
  const PUSH_TYPES = [['money', 'Coins added or taken out'], ['growth', 'Hatching, growing and goals'], ['party', 'New members, splits and challenges'], ['comments', 'Comments and reactions on your entries'], ['reminders', 'Reminders: streaks, your share, a hungry pet']];
  const pushOk = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
  async function pushSub() { try { const r = await navigator.serviceWorker.ready; return await r.pushManager.getSubscription(); } catch (e) { return null; } }
  function urlKey(b64) { const s = (b64 + '='.repeat((4 - b64.length % 4) % 4)).replace(/-/g, '+').replace(/_/g, '/'); return Uint8Array.from(atob(s), c => c.charCodeAt(0)); }
  async function renderPush() {
    const box = $('pushBox'), st = S.store;
    if (st.mode === 'demo') { box.innerHTML = '<p class="small">Notifications work once the app is connected to Supabase.</p>'; return; }
    if (!st.pushReady()) { box.innerHTML = '<p class="small">Notifications need the push key in config.js (see README).</p>'; return; }
    const ios = /iphone|ipad/i.test(navigator.userAgent), installed = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
    if (!pushOk()) { box.innerHTML = `<p class="small">${ios && !installed ? 'On iPhone, add Hoardling to your Home Screen first (Share → Add to Home Screen), then open it from there to turn on notifications.' : 'This browser can’t show notifications.'}</p>`; return; }
    if (Notification.permission === 'denied') { box.innerHTML = '<p class="small">Notifications are blocked for this site. Allow them in your browser or phone settings, then come back.</p>'; return; }
    const sub = await pushSub(), prefs = (sub && await st.pushPrefs(sub.endpoint).catch(() => null)) || null;
    if (!sub || !prefs) { box.innerHTML = '<p class="small">Get a buzz when your party adds coins, when your pet grows, and gentle reminders to keep your streak.</p><div class="row-btns"><button class="btn" type="button" id="pushOn">Turn on notifications</button></div>'; return; }
    box.innerHTML = `<p class="small">On for this device. Choose what you hear about:</p><div class="switches">${PUSH_TYPES.map(([k, l]) => `<label class="switch"><input type="checkbox" data-pp="${k}"${prefs[k] !== false ? ' checked' : ''}><span>${l}</span></label>`).join('')}</div><div class="row-btns"><button class="btn" type="button" id="pushTest">Send a test</button><button class="ghost" type="button" id="pushOff">Turn off on this device</button></div>`;
  }
  async function pushOn() {
    try {
      const perm = await Notification.requestPermission(); if (perm !== 'granted') { renderPush(); return; }
      const reg = await navigator.serviceWorker.ready;
      const sub = (await reg.pushManager.getSubscription()) || await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: urlKey(S.store.vapidKey()) });
      await S.store.pushSave(sub, Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC', {});
      await renderPush(); S.store.pushTest(S.id); toast('Notifications are on. A test is on its way.');
    } catch (e) { toast('Couldn’t turn on notifications: ' + (e.message || e)); }
  }
  $('pushBox').addEventListener('click', async e => {
    if (e.target.id === 'pushOn') pushOn();
    if (e.target.id === 'pushTest') { const r = await S.store.pushTest(S.id); toast(r && r.error ? 'The test didn’t send. Try again in a minute.' : 'Test sent. It can take a few seconds.'); }
    if (e.target.id === 'pushOff') { const sub = await pushSub(); if (sub) { try { await S.store.pushDrop(sub.endpoint); } catch (er) { } await sub.unsubscribe().catch(() => { }); } renderPush(); toast('Notifications turned off on this device'); }
  });
  $('pushBox').addEventListener('change', async e => {
    if (!e.target.dataset.pp) return;
    const sub = await pushSub(); if (!sub) return;
    const prefs = {}; document.querySelectorAll('#pushBox [data-pp]').forEach(i => { prefs[i.dataset.pp] = i.checked; });
    try { await S.store.pushSave(sub, Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC', prefs); } catch (er) { toast(er.message); }
  });
  // keep this device's subscription and time zone fresh
  async function pushRefresh() {
    if (S.store.mode !== 'online' || !S.store.pushReady() || !pushOk() || Notification.permission !== 'granted') return;
    const sub = await pushSub(); if (!sub) return;
    const prefs = await S.store.pushPrefs(sub.endpoint).catch(() => null);
    if (prefs) await S.store.pushSave(sub, Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC', prefs).catch(() => { });
  }
  const clearBadge = () => { try { navigator.clearAppBadge && navigator.clearAppBadge(); } catch (e) { } };

  /* ---------- offline: a badge in the header, and a refresh once queued changes reach the server ---------- */
  let NET = { online: true, pending: 0, syncing: false };
  function netStatus(st, ev) {
    const wasOff = !NET.online; NET = st;
    const chip = $('netChip'), n = st.pending;
    chip.hidden = st.online && !n;
    chip.classList.toggle('off', !st.online);
    chip.textContent = !st.online ? (n ? `Offline · ${n} waiting` : 'Offline') : st.syncing ? `Syncing ${n}…` : `${n} waiting to sync`;
    chip.setAttribute('aria-label', !st.online ? `Offline. ${n ? n + ' change' + (n === 1 ? '' : 's') + ' will sync when you’re back online.' : 'Showing what was saved on this phone.'}` : `${n} change${n === 1 ? '' : 's'} waiting to sync`);
    const say = ev.rejected && ev.rejected.length ? `${ev.rejected.length === 1 ? 'A change made offline' : ev.rejected.length + ' changes made offline'} couldn’t be saved: ${ev.rejected[0].msg}`
      : ev.synced ? (ev.background ? `While the app was closed, ${ev.synced} change${ev.synced === 1 ? '' : 's'} made offline reached the server.` : `Synced ${ev.synced} change${ev.synced === 1 ? '' : 's'} made offline`) : '';
    // not over the title or loading screen: keep it until you're in the tavern
    if (say) { if ($('app').hidden || !$('boot').hidden || !$('title').hidden) S.later = say; else toast(say); }
    // the saved copy was updated in the background: show it
    if (ev.fresh && S.data && ev.fresh === 'load:' + S.id) refresh({ keepSay: true, saved: true }).catch(() => { });
    if (ev.fresh && ((ev.fresh === 'debts' && S.tab === 'debts') || (ev.fresh === 'tabs' && S.tab === 'tavern')) && S.unrolled) sectionData();
    if (ev.fresh === 'book' && COIN && S.tab === 'coin' && S.unrolled) COIN.refresh({ book: true });
    if (ev.fresh) return;
    if ((ev.synced || ev.rejected && ev.rejected.length || (wasOff && st.online)) && S.data) {
      refresh({ keepSay: true }).catch(() => { });
      if (S.tab === 'debts' || S.tab === 'tavern') sectionData();
    }
  }
  const sinceTxt = t => { if (!t) return 'earlier'; const m = Math.round((Date.now() - t) / 60000); return m < 1 ? 'just now' : m < 60 ? `${m} min ago` : m < 1440 ? `${Math.round(m / 60)} h ago` : `${Math.round(m / 1440)} day${m < 2880 ? '' : 's'} ago`; };
  $('netChip').onclick = () => toast(!NET.online
    ? `No internet right now. You’re seeing what was saved on this phone (last updated ${sinceTxt(NET.lastOk)}). Coins, comments, feeding, debts and tab payments you add are kept, and sync by themselves when you’re back online, even if you close the app.`
    : NET.pending ? 'Sending the changes you made offline…' : 'All synced.');
  // a new version was downloaded in the background: offer to switch to it now
  if (navigator.serviceWorker) {
    const had = !!navigator.serviceWorker.controller;
    navigator.serviceWorker.addEventListener('controllerchange', () => { if (had) toast('A new version of Hoardling is ready.', () => location.reload(), 'Update'); });
  }

  /* ---------- data flow ---------- */
  async function refresh(opts = {}) {
    if (!S.id) return;
    const before = S.data && S.data.hoard.id === S.id ? calc() : null;
    // fast: show the copy saved on this phone straight away (it updates itself a moment later); saved: just that copy
    const d = await S.store.load(S.id, { fast: opts.fast, saved: opts.saved });
    if (!d) { toast('That hoard is gone, or you were removed from it.'); S.hoards = await S.store.listHoards(); return S.hoards.length ? open(S.hoards[0].id) : showWelcome(); }
    S.data = d;
    const after = calc(), hatch = before && before.st === 0 && after.st > 0;
    const friendFed = before && after.last > before.last && after.lastBy !== S.uid;
    render({ animate: hatch ? 'hatch' : opts.animate, keepSay: opts.keepSay && !friendFed, say: opts.say });
    if (friendFed && !hatch) { bubble(`${nameOf(after.lastBy)} dropped coins in! *happy wiggle*`); SFX.clink(); }
    if (before && after.st > before.st) grewModal(before.st, after.st, after.lastBy && after.lastBy !== S.uid ? nameOf(after.lastBy) : '');
    checkGoal(after, before); checkBadges(after, !before); maybeAskSplit();
    if (COIN && S.tab === 'coin' && S.unrolled) COIN.refresh();
  }
  // ---------- the Master of Coin (coin.js): a private planner that splits money as it comes in ----------
  let COIN = null;
  function coinUI() {
    if (COIN) return COIN;
    COIN = window.MasterOfCoin({
      root: $('mc'), store: S.store, esc, fmt, sym, toast,
      jars: () => S.hoards, currentJar: () => S.id,
      // your own coins in a jar (in minus out), its goal and party size, from the copy on this phone when there is one
      async jarInfo(id) {
        const d = id === S.id && S.data ? S.data : await S.store.load(id, { fast: true });
        if (!d) throw new Error('That jar is gone.');
        const mine = d.entries.filter(e => e.user_id === S.uid).reduce((a, e) => a + e.amount, 0);
        return { name: d.hoard.name, mine, goal: Number(d.hoard.goal) || 0, members: (d.members || []).length || 1, cur: d.hoard.currency };
      },
      // dropping the hoard's share into a jar is an ordinary entry, so the party sees it (and it queues offline)
      async drop(id, amount, note) {
        const v = Math.round(amount * 100) / 100;
        const en = await S.store.addEntry(id, v, String(note || '').slice(0, 80), '');
        S.store.notify(id, 'entry', en.id); SFX.clink();
        if (id === S.id) { coinDrop(); setTimeout(hop, 700); await refresh({ keepSay: true }); }
        return en;
      }
    });
    return COIN;
  }
  let rT; const soon = () => { clearTimeout(rT); rT = setTimeout(() => refresh({ keepSay: true }).catch(() => { }), 400); };
  async function open(id, o = {}) {
    if (S.unsub) { S.unsub(); S.unsub = null; }
    S.id = id; S.data = null; S.sky = null; $('cErr').textContent = ''; $('amt').value = ''; $('note').value = ''; S.dir = 1; S.filter = 'all'; S.shown = 30; S.reason = ''; S.openEntry = null; S.goalHit = false; S.splitAskedOnce = false;
    try { localStorage.setItem('coin-hoard-last', id); } catch (e) { }
    await refresh({ fast: o.fast });
    if (!S.data) return;
    show('app'); window.scrollTo(0, 0); luteHint(); maybeGuide(); sayLater(); if (S.tab === 'settings' || S.tab === 'debts' || S.tab === 'tavern') sectionData();
    pendingBill();
    S.unsub = S.store.subscribe(id, soon);
  }
  function sayLater() { if (S.later && $('title').hidden && $('boot').hidden) { const m = S.later; S.later = ''; setTimeout(() => toast(m), 600); } }
  function show(which) { ['boot', 'welcome', 'app'].forEach(s => { $(s).hidden = s !== which; }); }

  /* ---------- welcome ---------- */
  function speciesCards() {
    $('speciesPick').innerHTML = '<legend>Pick an egg</legend>' + Object.entries(SP).map(([k, o]) => `<button type="button" class="sp" data-sp="${k}" aria-pressed="${k === S.species}"><svg viewBox="-170 -250 340 262">${Art.creature(k, 4, 'happy')}<g transform="translate(128 0) scale(.55)">${Art.egg(k, 0)}</g></svg><div><b>${o.t}</b><span>${o.blurb}</span></div></button>`).join('');
    if (!$('cPet').value || Object.values(SP).some(o => o.nm === $('cPet').value)) $('cPet').value = SP[S.species].nm;
  }
  function wTab(join) {
    $('wtCreate').setAttribute('aria-selected', !join); $('wtJoin').setAttribute('aria-selected', join);
    $('createF').hidden = join; $('joinF').hidden = !join; $('wErr').textContent = '';
  }
  function showWelcome(join) {
    show('welcome'); $('hoardPick').hidden = !S.hoards.length; $('newJarBtn').hidden = true; $('wBack').hidden = !S.hoards.length;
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
      const id = await S.store.createHoard({ species: S.species, pet_name: $('cPet').value.trim() || SP[S.species].nm, name: $('cName').value.trim() || 'Our hoard', goal, goal_name: $('cGoalName').value.trim().slice(0, 40), currency: $('cCur').value, display_name: $('cMe').value.trim() || 'You' });
      try { localStorage.setItem('coin-hoard-me', $('cMe').value.trim()); } catch (er) { }
      S.hoards = await S.store.listHoards(); S.unrolled = true; S.tab = 'ledger'; await open(id);
    });
  };
  $('joinF').onsubmit = e => {
    e.preventDefault(); const btn = $('joinF').querySelector('button');
    busy(btn, async () => {
      const id = await S.store.joinHoard($('jCode').value.trim(), $('jMe').value.trim() || 'Adventurer');
      try { localStorage.setItem('coin-hoard-me', $('jMe').value.trim()); } catch (er) { }
      history.replaceState(null, '', location.pathname);
      S.store.notify(id, 'join');
      S.hoards = await S.store.listHoards(); S.unrolled = true; S.tab = 'party'; await open(id); toast('You joined the party!');
    });
  };
  $('sampleBtn').onclick = () => busy($('sampleBtn'), async () => { const id = await S.store.sample($('cMe').value.trim()); S.hoards = await S.store.listHoards(); S.unrolled = true; S.tab = 'party'; await open(id); });

  /* ---------- coin form ---------- */
  $('reasons').onclick = e => { const b = e.target.closest('[data-r]'); if (!b) return; S.reason = S.reason === b.dataset.r ? '' : b.dataset.r; document.querySelectorAll('#reasons [data-r]').forEach(x => x.setAttribute('aria-pressed', x.dataset.r === S.reason)); };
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
      const en = await S.store.addEntry(S.id, dir * v, $('note').value.trim().slice(0, 80), dir < 0 ? S.reason || '' : '');
      $('amt').value = ''; $('note').value = ''; S.reason = '';
      S.store.notify(S.id, 'entry', en.id);
      dir > 0 ? SFX.clink() : SFX.out();
      if (dir > 0 && M.kind === 'bard' && BD.band) BD.band.flourish();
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
  document.querySelector('.tabs').onclick = e => { const b = e.target.closest('[data-tab]'); if (b) goTab(b.dataset.tab); };
  $('fAll').onclick = () => { S.filter = 'all'; S.shown = 30; renderLedger(); };
  $('fMine').onclick = () => { S.filter = 'mine'; S.shown = 30; renderLedger(); };
  $('more').onclick = () => { S.shown += 50; renderLedger(); };
  let armed = null;
  $('ledger').addEventListener('submit', async e => {
    e.preventDefault(); const f = e.target.closest('[data-cf]'); if (!f) return;
    const inp = f.querySelector('input'), body = inp.value.trim(); if (!body) return;
    inp.disabled = true;
    try { const cm = await S.store.addComment(S.id, f.dataset.cf, body.slice(0, 120)); S.store.notify(S.id, 'comment', cm.id); await refresh({ keepSay: true }); const n = document.querySelector('#ledger .cmf input'); if (n) n.focus(); } catch (er) { toast(er.message); inp.disabled = false; }
  });
  $('ledger').onclick = async e => {
    const o = e.target.closest('[data-open]'); if (o) { S.openEntry = S.openEntry === o.dataset.open ? null : o.dataset.open; renderLedger(); return; }
    const rx = e.target.closest('[data-rx]');
    if (rx) {
      const eid = rx.dataset.rx, em = rx.dataset.em, on = !S.data.reactions.some(r => r.entry_id === eid && r.user_id === S.uid && r.emoji === em);
      try { await S.store.react(S.id, eid, em, on); if (on) { S.store.notify(S.id, 'reaction', eid, em); SFX.tick(); } await refresh({ keepSay: true }); } catch (er) { toast(er.message); }
      return;
    }
    const dc = e.target.closest('[data-dc]');
    if (dc) { try { await S.store.deleteComment(dc.dataset.dc); await refresh({ keepSay: true }); } catch (er) { toast(er.message); } return; }
    const b = e.target.closest('[data-del]'); if (!b) return;
    if (armed !== b.dataset.del) { armed = b.dataset.del; document.querySelectorAll('#ledger .x').forEach(x => { x.classList.remove('arm'); x.textContent = '×'; }); b.classList.add('arm'); b.textContent = 'Sure?'; setTimeout(() => { if (armed === b.dataset.del) { armed = null; b.classList.remove('arm'); b.textContent = '×'; } }, 3500); return; }
    armed = null;
    try { await S.store.deleteEntry(b.dataset.del); await refresh({ keepSay: true }); toast('Entry struck from the ledger'); } catch (er) { toast(er.message); }
  };
  const isoDay = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  function csvText() {
    const q = s => { s = String(s); if (/^[=+\-@\t\r]/.test(s)) s = "'" + s; return '"' + s.replace(/"/g, '""') + '"'; };
    const rc = {}, cc = {}; S.data.reactions.forEach(r => { rc[r.entry_id] = (rc[r.entry_id] || '') + r.emoji; }); S.data.comments.forEach(c => { cc[c.entry_id] = (cc[c.entry_id] || 0) + 1; });
    return 'date,time,who,type,reason,note,amount,currency,reactions,comments\n' + [...S.data.entries].reverse().map(e => { const d = new Date(e.created_at); return [isoDay(d), d.toTimeString().slice(0, 5), q(nameOf(e.user_id)), e.amount > 0 ? 'in' : 'out', q(e.amount < 0 ? REASON[e.tag] || '' : ''), q(e.note || ''), e.amount, cur(), q(rc[e.id] || ''), cc[e.id] || 0].join(','); }).join('\n');
  }
  $('csv').onclick = () => navigator.clipboard.writeText(csvText()).then(() => toast('Ledger copied as CSV'), () => toast('Copying was blocked by the browser'));
  $('csvDl').onclick = () => {
    const name = (S.data.hoard.name || 'hoard').replace(/[^\p{L}\p{N} _-]+/gu, '').trim() || 'hoard';
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['\ufeff' + csvText()], { type: 'text/csv;charset=utf-8' }));
    a.download = `${name} ledger ${isoDay(new Date())}.csv`; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    toast('Ledger downloaded');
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
  $('p-party').addEventListener('click', async e => {
    if (e.target.id === 'splitEdit') openSplit('edit');
    if (e.target.id === 'splitOff') { try { await S.store.updateHoard(S.id, { split_on: false, split_asked: true }); await refresh({ keepSay: true }); toast('Split turned off'); } catch (er) { toast(er.message); } }
  });
  $('newJarBtn').onclick = () => showWelcome();
  $('p-settings').addEventListener('click', e => {
    if (e.target.id === 'signOut') S.store.signOut();
    if (e.target.id === 'install2') installNow();
  });
  $('hoardSel').onchange = () => { const v = $('hoardSel').value; if (v === '__new') { showWelcome(); return; } if (v) { S.unrolled = false; S.tab = 'ledger'; open(v); } };

  /* ---------- lute: music from your files, YouTube or Spotify ---------- */
  const M = { tracks: [], i: 0, kind: null, notesT: 0 };
  const audio = $('audio');
  const store = (k, v) => { try { v === undefined ? (v = localStorage.getItem(k)) : localStorage.setItem(k, v); } catch (e) { } return v; };
  const JAM = { dragon: '*sways to the music, tail tapping*', wolf: '*howls along. Awooo~*', phoenix: '*trills along in harmony*' };
  function openMusic() {
    store('coin-hoard-lute', '1'); luteHint();
    $('mYt').value = store('coin-hoard-yt') || ''; $('mSp').value = store('coin-hoard-sp') || '';
    if ($('bard').hidden) setSrc(store('coin-hoard-src') || 'bard');
    renderBard();
    $('mErr').textContent = ''; renderNow(); $('bard').hidden = false;
    const r = $('bard').getBoundingClientRect();
    if (r.top < 0 || r.bottom > innerHeight) $('bard').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'nearest' });
  }
  function setSrc(name) {
    if (!['bard', 'files', 'youtube', 'spotify'].includes(name)) name = 'bard';
    document.querySelectorAll('#bard [data-src]').forEach(b => b.setAttribute('aria-selected', b.dataset.src === name));
    ['bard', 'files', 'youtube', 'spotify'].forEach(n => { $('src-' + n).hidden = n !== name; });
    store('coin-hoard-src', name); $('mErr').textContent = '';
  }
  document.querySelector('#bard .pills').onclick = e => { const b = e.target.closest('[data-src]'); if (b) setSrc(b.dataset.src); };
  // closing the card keeps your own songs playing; a YouTube or Spotify player can't play hidden, so it stops
  $('bHide').onclick = () => { if (M.kind === 'embed') stopAll(); $('bard').hidden = true; };
  document.addEventListener('keydown', e => { if (e.key === 'Escape') $('lvl').hidden = true; });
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
  const mmss = s => (isFinite(s) && s > 0 ? Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0') : '');
  function renderNow() {
    const t = M.kind === 'local' ? M.tracks[M.i] : null;
    const bd = M.kind === 'bard';
    $('npLabel').textContent = bd ? (BD.paused ? 'The bard is resting' : 'The bard is playing') : M.kind ? 'Now on the lute' : 'Bard’s corner';
    $('npTitle').textContent = bd ? (BD.info ? BD.info.title : 'Tuning up…') : t ? t.name : M.kind === 'embed' ? M.title : 'Pick a tune';
    $('npSub').textContent = bd ? (BD.info ? BD.info.sub : 'Making up a tune') : t ? `Your songs · ${M.i + 1} of ${M.tracks.length}` : M.kind === 'embed' ? (M.title === 'Spotify' ? 'From Spotify' : 'From YouTube') : 'Let the bard play, or pick your own songs';
    $('npLocal').hidden = M.kind !== 'local'; $('npStop').hidden = !M.kind;
    $('bHide').setAttribute('aria-label', M.kind === 'embed' ? 'Stop and close Bard’s corner' : 'Close Bard’s corner');
    $('bgmSwitch').checked = BGM.want;
  }
  function stopAll() {
    stopBard(); audio.pause(); audio.removeAttribute('src'); $('dEmbed').innerHTML = ''; M.kind = null;
    setMusic(false); renderList(); renderNow(); renderBard();
  }
  function playEmbed(src, title, height) {
    stopBard(); audio.pause(); M.kind = 'embed'; M.title = title;
    const yt = title === 'YouTube';
    // the class is "spot", not "sp": .sp already styles the beast picker cards, which gave this player a border, padding and a grid on phones
    $('dEmbed').innerHTML = `<iframe class="${yt ? 'yt' : 'spot'}" src="${esc(src)}" ${yt ? '' : `height="${height}"`} allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture" allowfullscreen referrerpolicy="strict-origin-when-cross-origin" title="${esc(title)} player"></iframe>`;
    setMusic(true); renderNow(); renderList(); renderBard();
  }
  $('src-youtube').onsubmit = e => {
    e.preventDefault(); const src = ytEmbed($('mYt').value);
    if (!src) { $('mErr').textContent = 'That doesn’t look like a YouTube video or playlist link.'; return; }
    store('coin-hoard-yt', $('mYt').value.trim()); playEmbed(src, 'YouTube');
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
    M.tracks = files.map(f => ({ name: f.name.replace(/\.[^.]+$/, ''), kind: (f.name.match(/\.([a-z0-9]+)$/i) || [, 'audio'])[1].toUpperCase(), url: URL.createObjectURL(f), dur: 0 }));
    M.tracks.forEach(t => { const a = new Audio(); a.preload = 'metadata'; a.onloadedmetadata = () => { t.dur = a.duration; renderList(); a.removeAttribute('src'); }; a.src = t.url; });
    $('mFiles').value = ''; playLocal(0);
  };
  function renderList() {
    $('mList').innerHTML = M.tracks.length ? M.tracks.map((t, i) => `<li><button type="button" data-t="${i}" aria-current="${M.kind === 'local' && i === M.i}"><i>${i + 1}</i><span><b>${esc(t.name)}</b><small>${esc(t.kind)}</small></span><em>${mmss(t.dur)}</em></button></li>`).join('') : '<li class="empty">No songs yet. Choose some from your device.</li>';
  }
  $('mList').onclick = e => { const b = e.target.closest('[data-t]'); if (b) playLocal(+b.dataset.t); };
  function playLocal(i) {
    if (!M.tracks.length) return;
    stopBard(); M.i = (i + M.tracks.length) % M.tracks.length; M.kind = 'local'; $('dEmbed').innerHTML = '';
    audio.src = M.tracks[M.i].url; audio.play().catch(() => { });
    renderList(); renderNow(); renderBard();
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
  $('npStop').onclick = stopAll;
  renderList();

  /* ---------- the improvising bard: a medieval band made up live in bard.js, no files, works offline ---------- */
  const BAND = [['lyre', 'Lyre'], ['lute', 'Lute'], ['dulcimer', 'Dulcimer'], ['ocarina', 'Ocarina'], ['recorder', 'Recorder'], ['gurdy', 'Hurdy-gurdy'], ['drum', 'Drums']];
  const HOUR = { day: 'lively', dusk: 'gentle', night: 'night' };
  const BD = { band: null, ctx: null, el: null, dest: null, info: null, paused: false, mood: store('hoardling-bard-mood') || 'auto', inst: {} };
  try { BD.inst = JSON.parse(store('hoardling-bard-band') || '{}') || {}; } catch (e) { BD.inst = {}; }
  const bandOn = k => BD.inst[k] !== false;
  const bandInst = () => Object.fromEntries(BAND.map(([k]) => [k, bandOn(k)]));
  const hourMood = () => HOUR[Art.skyMode(new Date().getHours())] || 'lively';
  function bardBand() {
    if (BD.band) return BD.band;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC || !window.Bard) return null;
    BD.ctx = new AC();
    // The bard plays through a hidden <audio> element, not straight to the speakers. Phones treat that like a music
    // app: he keeps playing with the screen off, and the lock screen shows his tune with play, pause and stop.
    try {
      if (BD.ctx.createMediaStreamDestination && 'srcObject' in HTMLMediaElement.prototype) {
        BD.dest = BD.ctx.createMediaStreamDestination(); BD.el = new Audio(); BD.el.srcObject = BD.dest.stream;
        BD.el.hidden = true; BD.el.setAttribute('aria-hidden', 'true'); document.body.appendChild(BD.el);
        // the phone paused him (a call came in, headphones unplugged, another app started playing)
        BD.el.addEventListener('pause', () => { if (BD.band && BD.band.playing && !BD.quiet) pauseBard(); });
      }
    } catch (e) { BD.dest = null; BD.el = null; }
    BD.band = Bard.create(BD.ctx, BD.dest || BD.ctx.destination, { autoMood: hourMood, names: () => (S.data ? [S.data.hoard.pet_name] : []) });
    BD.band.onsong = info => { BD.info = info; bardSession(); if (M.kind === 'bard') renderNow(); };
    return BD.band;
  }
  // start the hidden player; if the browser won't, fall back to playing straight to the speakers
  async function bardOut() {
    if (!BD.el) return;
    try { await BD.el.play(); }
    catch (e) { BD.el = null; BD.band.dest = BD.ctx.destination; }
  }
  // what the lock screen and the phone's media controls show and do
  function bardSession() {
    if (!('mediaSession' in navigator) || M.kind !== 'bard') return;
    const ms = navigator.mediaSession;
    try {
      ms.metadata = new MediaMetadata({ title: BD.info ? BD.info.title : 'The bard is tuning up…', artist: 'The bard · Hoardling', album: BD.info ? BD.info.sub : 'Made up on the spot',
        artwork: [{ src: 'art3d/lyre.webp', sizes: '256x470', type: 'image/webp' }, { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' }] });
      ms.playbackState = BD.paused ? 'paused' : 'playing';
    } catch (e) { }
    [['play', () => resumeBard()], ['pause', () => pauseBard()], ['stop', () => stopAll()], ['nexttrack', () => { if (BD.band) { BD.band.next(); if (BD.paused) resumeBard(); } }], ['previoustrack', null], ['seekbackward', null], ['seekforward', null]]
      .forEach(([a, f]) => { try { ms.setActionHandler(a, f); } catch (e) { } });
  }
  async function playBard() {
    const b = bardBand();
    if (!b) { $('mErr').textContent = 'This browser can’t play the bard’s music.'; return; }
    audio.pause(); $('dEmbed').innerHTML = ''; $('mErr').textContent = '';
    try { await BD.ctx.resume(); } catch (e) { }
    await bardOut();
    b.set({ mood: BD.mood, inst: bandInst() }); BD.info = null; BD.paused = false; b.start();
    M.kind = 'bard'; setMusic(true); bardSession(); renderNow(); renderList(); renderBard();
  }
  function pauseBard() {
    if (!BD.band || !BD.band.playing) return;
    BD.band.pause(); BD.paused = true;
    if (BD.el) { BD.quiet = true; setTimeout(() => { BD.el && BD.el.pause(); BD.quiet = false; }, 400); }   // after the fade
    setMusic(false); bardSession(); renderNow(); renderBard();
  }
  async function resumeBard() {
    if (!BD.band || M.kind !== 'bard' || BD.band.playing) return;
    try { await BD.ctx.resume(); } catch (e) { }
    await bardOut();
    BD.paused = false; BD.band.resume();
    setMusic(true); bardSession(); renderNow(); renderBard();
  }
  function stopBard() {
    if (!BD.band) return;
    if (BD.band.playing || BD.paused) BD.band.stop();
    BD.paused = false;
    if (BD.el) { BD.quiet = true; setTimeout(() => { BD.el && BD.el.pause(); BD.quiet = false; }, 400); }
    if ('mediaSession' in navigator && M.kind === 'bard') { try { navigator.mediaSession.metadata = null; navigator.mediaSession.playbackState = 'none'; } catch (e) { } }
  }
  // with the screen off, phones run timers less often, so the bard plans further ahead
  document.addEventListener('visibilitychange', () => { if (BD.band) BD.band.ahead = document.hidden ? 6 : 1.6; });
  function renderBard() {
    const on = M.kind === 'bard';
    $('bdPlay').textContent = on ? 'Let the bard rest' : 'Let the bard play'; $('bdPlay').setAttribute('aria-pressed', on);
    $('bdPause').hidden = !on; $('bdPause').textContent = BD.paused ? 'Play on' : 'Pause';
    $('bdMood').querySelectorAll('[data-mood]').forEach(b => b.setAttribute('aria-pressed', b.dataset.mood === BD.mood));
    $('bdInst').innerHTML = BAND.map(([k, n]) => `<button type="button" data-inst="${k}" aria-pressed="${bandOn(k)}">${n}</button>`).join('');
    $('bdHour').textContent = BD.mood === 'auto' ? `By the hour, he plays lively tunes by day, gentle ones at dusk and soft ones at night (right now: ${hourMood()}).` : '';
  }
  $('bdPlay').onclick = () => (M.kind === 'bard' ? stopAll() : playBard());
  $('bdPause').onclick = () => (BD.paused ? resumeBard() : pauseBard());
  $('bdMood').onclick = e => {
    const b = e.target.closest('[data-mood]'); if (!b) return;
    BD.mood = b.dataset.mood; store('hoardling-bard-mood', BD.mood);
    if (BD.band) BD.band.set({ mood: BD.mood });
    renderBard();
  };
  $('bdInst').onclick = e => {
    const b = e.target.closest('[data-inst]'); if (!b) return;
    const k = b.dataset.inst, was = bandOn(k);
    BD.inst[k] = !was;
    if (!Bard.MELODIC.some(bandOn)) { BD.inst[k] = was; $('mErr').textContent = 'The band needs at least one instrument that can play a tune.'; return; }
    $('mErr').textContent = ''; store('hoardling-bard-band', JSON.stringify(BD.inst));
    if (BD.band) BD.band.set({ inst: bandInst() });
    renderBard(); $('bdInst').querySelector(`[data-inst="${k}"]`).focus();
  };
  renderBard();

  /* ---------- tavern background music: an original loop, played gaplessly with Web Audio ---------- */
  const LOOP = 53.3333;
  const BGM = { ctx: null, buf: null, src: null, gain: null, loading: null, want: store('hoardling-bgm') !== 'off' };
  function bgmCtx() {
    if (BGM.ctx) return BGM.ctx;
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null;
    BGM.ctx = new AC(); BGM.gain = BGM.ctx.createGain(); BGM.gain.gain.value = 0; BGM.gain.connect(BGM.ctx.destination);
    return BGM.ctx;
  }
  function bgmLoad() {
    if (!BGM.loading) BGM.loading = fetch('audio/tavern.mp3').then(r => { if (!r.ok) throw 0; return r.arrayBuffer(); })
      .then(a => new Promise((ok, no) => BGM.ctx.decodeAudioData(a, ok, no))).then(b => (BGM.buf = b)).catch(() => { BGM.loading = null; return null; });
    return BGM.loading;
  }
  function bgmFade(to, sec) { const g = BGM.gain.gain, t = BGM.ctx.currentTime; g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); g.linearRampToValueAtTime(to, t + sec); }
  let bgmBusy = false;
  async function bgmUpdate() {
    const on = BGM.want && !S.music && !document.hidden && !BD.paused;   // a paused bard still counts as music
    $('bgmBtn').setAttribute('aria-pressed', BGM.want); $('bgmSwitch').checked = BGM.want; $('bgmSwitch2').checked = BGM.want;
    if (!on) { if (BGM.src) { bgmFade(0, .6); clearTimeout(BGM.sT); BGM.sT = setTimeout(() => { if (!(BGM.want && !S.music && !document.hidden)) BGM.ctx.suspend().catch(() => { }); }, 700); } return; }
    if (bgmBusy) return; bgmBusy = true;
    try {
      const ctx = bgmCtx(); if (!ctx) return;
      clearTimeout(BGM.sT);
      if (ctx.state !== 'running') { try { await ctx.resume(); } catch (e) { } }
      if (ctx.state !== 'running') return;                    // browsers wait for the first tap
      if (!(await bgmLoad())) return;
      if (!BGM.src) {
        const s = ctx.createBufferSource(), pad = BGM.buf.duration - LOOP > .01 ? Math.min(.05, (BGM.buf.duration - LOOP) / 2) : 0;
        s.buffer = BGM.buf; s.loop = true; s.loopStart = pad; s.loopEnd = Math.min(BGM.buf.duration, pad + LOOP);
        s.connect(BGM.gain); s.start(0, pad); BGM.src = s;
      }
      bgmFade(.3, 1.5);
    } finally { bgmBusy = false; }
  }
  const bgmWake = () => { if (BGM.want && !S.music && !(BGM.ctx && BGM.ctx.state === 'running' && BGM.src)) bgmUpdate(); };
  ['pointerdown', 'keydown', 'touchend'].forEach(ev => document.addEventListener(ev, bgmWake, { passive: true }));
  document.addEventListener('visibilitychange', bgmUpdate);
  function setBgm(on) { BGM.want = on; store('hoardling-bgm', on ? 'on' : 'off'); bgmUpdate(); }
  $('bgmBtn').onclick = () => setBgm(!BGM.want);
  $('bgmSwitch').onchange = () => setBgm($('bgmSwitch').checked);
  $('bgmSwitch2').onchange = () => setBgm($('bgmSwitch2').checked);
  $('bgmBtn').setAttribute('aria-pressed', BGM.want);

  function setMusic(on) {
    if (S.music === on) return;
    S.music = on; $('scene').classList.toggle('jam', on); $('disc').classList.toggle('playing', on);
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
    bgmUpdate();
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
  document.addEventListener('visibilitychange', () => { if (!document.hidden) { clearBadge(); if (S.data) refresh({ keepSay: true }).catch(() => { }); } });
  if (navigator.serviceWorker) navigator.serviceWorker.addEventListener('message', e => { if (e.data && e.data.open && S.hoards.some(h => h.id === e.data.open) && e.data.open !== S.id) open(e.data.open); });
  setInterval(() => { if (!document.hidden && S.data && S.store.mode === 'online') refresh({ keepSay: true }).catch(() => { }); }, 60000);
  setInterval(() => { if (S.data && Art.skyMode(new Date().getHours()) !== S.sky) renderScene(); }, 300000);

  /* ---------- tap twice to confirm ---------- */
  let armKey = null, armT = 0;
  function confirmTap(b, key, label = 'Sure?') {
    if (armKey === key) { armKey = null; clearTimeout(armT); return true; }
    document.querySelectorAll('[data-label].arm').forEach(x => { x.classList.remove('arm'); x.textContent = x.dataset.label; });
    clearTimeout(armT); armKey = key; b.dataset.label = b.textContent; b.classList.add('arm'); b.textContent = label;
    armT = setTimeout(() => { armKey = null; b.classList.remove('arm'); b.textContent = b.dataset.label; }, 4000);
    return false;
  }
  const money = v => Math.round(v * 100) / 100;
  const amountOf = el => { const v = money(parseFloat(el.value)); return v > 0 && v < 1e12 ? v : 0; };
  const todayISO = () => isoDay(new Date());
  const whenISO = day => { if (!day || day === todayISO()) return null; const d = new Date(day + 'T12:00:00'); return isNaN(d) ? null : d.toISOString(); };

  /* ---------- debt book ---------- */
  const DB = { list: null, open: null, err: '' };
  const debtLent = d => d.entries.filter(e => e.kind === 'lend').reduce((a, e) => a + e.amount, 0);
  const debtBal = d => money(d.entries.reduce((a, e) => a + (e.kind === 'lend' ? e.amount : -e.amount), 0));
  async function loadDebts() {
    try { DB.list = await S.store.listDebts(); DB.err = ''; } catch (e) { DB.list = DB.list || []; DB.err = e.message; }
    renderDebts();
  }
  function debtCard(d) {
    const c = d.currency, bal = debtBal(d), lent = debtLent(d), paid = money(lent - bal), owed = bal > 0.004, open = DB.open === d.id;
    const pct = lent ? clamp(paid / lent, 0, 1) * 100 : 100;
    const hist = d.entries.slice().reverse().map(e => `<li><span class="k ${e.kind}">${e.kind === 'lend' ? 'Lent' : 'Paid back'}</span><span class="w">${esc(e.note || (e.kind === 'lend' ? 'Borrowed' : 'Repayment'))}<small>${esc(dateTxt(e.created_at))}</small></span><b class="${e.kind}">${e.kind === 'lend' ? '+' : '−'}${esc(fmt(e.amount, c))}</b><button type="button" class="x sm" data-dedel="${esc(e.id)}" aria-label="Remove this line">×</button></li>`).join('');
    const body = !open ? '' : `<div class="dbody">
      ${owed ? `<form class="inline2" data-drepay="${esc(d.id)}"><label>Paid back<input class="in" name="amt" type="number" min="0.01" step="any" inputmode="decimal" placeholder="${esc(String(bal))}" required></label><label>Note<input class="in" name="note" maxlength="80" placeholder="Cash, GCash…"></label><button class="btn">Log payment</button></form>
      <div class="row-btns"><button type="button" class="cta sm" data-dfull="${esc(d.id)}">Paid in full (${esc(fmt(bal, c))})</button></div>` : '<p class="small">All paid back. 🎉</p>'}
      <form class="inline2" data-dlend="${esc(d.id)}"><label>Lend more<input class="in" name="amt" type="number" min="0.01" step="any" inputmode="decimal" required></label><label>What for<input class="in" name="note" maxlength="80"></label><button class="btn">Add</button></form>
      <h3>History</h3><ul class="dhist">${hist || '<li class="empty">Nothing yet.</li>'}</ul>
      <div class="row-btns"><button type="button" class="ghost danger" data-ddel="${esc(d.id)}">Remove ${esc(d.name)} from the book</button></div>
    </div>`;
    return `<div class="debt${owed ? '' : ' settled'}${open ? ' open' : ''}">
      <button type="button" class="dhead" data-dopen="${esc(d.id)}" aria-expanded="${open}"><span class="av" style="background:${colorOf(d.id)}">${esc((d.name[0] || '?').toUpperCase())}</span>
        <span class="dnm"><b>${esc(d.name)}</b><small>${owed ? `Lent ${esc(fmt(lent, c))} · paid back ${esc(fmt(paid, c))}` : `Settled · ${esc(fmt(lent, c))} paid back`}</small></span>
        <span class="dbal${owed ? '' : ' ok'}">${owed ? esc(fmt(bal, c)) : '✓'}</span></button>
      <div class="track"><i style="width:${pct}%"></i></div>${body}</div>`;
  }
  function renderDebts() {
    if (!DB.list) { $('debtList').innerHTML = '<p class="empty">Opening the book…</p>'; $('debtSum').innerHTML = ''; return; }
    if (!$('lWhen').value) $('lWhen').value = todayISO();
    if (DB.err) { $('debtSum').innerHTML = ''; $('debtList').innerHTML = `<p class="err">${esc(DB.err)}</p>`; return; }
    const owing = DB.list.filter(d => debtBal(d) > 0.004), done = DB.list.filter(d => debtBal(d) <= 0.004), tot = {};
    owing.forEach(d => { tot[d.currency] = (tot[d.currency] || 0) + debtBal(d); });
    const sums = Object.entries(tot).map(([c, v]) => esc(fmt(v, c))).join(' + ') || esc(fmt(0));
    $('debtSum').innerHTML = `<span class="lbl">Owed to you</span><b>${sums}</b><span class="small">${owing.length ? `${owing.length} ${owing.length === 1 ? 'person still owes' : 'people still owe'} you` : 'Nobody owes you anything. A clean book!'}</span>`;
    $('debtNames').innerHTML = DB.list.map(d => `<option value="${esc(d.name)}">`).join('');
    $('debtList').innerHTML = (owing.length ? owing.sort((a, b) => debtBal(b) - debtBal(a)).map(debtCard).join('') : '<p class="empty">No open debts.</p>')
      + (done.length ? `<h3 class="mt">Settled</h3>${done.map(debtCard).join('')}` : '');
  }
  $('lendF').onsubmit = async e => {
    e.preventDefault(); $('lErr').textContent = '';
    const who = $('lWho').value.trim(), amt = amountOf($('lAmt')), note = $('lNote').value.trim();
    if (!who || !amt) { $('lErr').textContent = 'Add a name and an amount.'; return; }
    try {
      let d = (DB.list || []).find(x => x.name.toLowerCase() === who.toLowerCase());
      const id = d ? d.id : await S.store.addDebt({ name: who, note, currency: cur() });
      await S.store.addDebtEntry(id, 'lend', amt, note, whenISO($('lWhen').value));
      $('lAmt').value = ''; $('lNote').value = ''; $('lWho').value = ''; $('lWhen').value = todayISO();
      DB.open = id; SFX.out(); toast(`Wrote down ${fmt(amt)} lent to ${who}`); await loadDebts();
    } catch (er) { $('lErr').textContent = er.message; }
  };
  $('debtList').addEventListener('click', async e => {
    const o = e.target.closest('[data-dopen]'); if (o) { DB.open = DB.open === o.dataset.dopen ? null : o.dataset.dopen; renderDebts(); return; }
    const f = e.target.closest('[data-dfull]');
    if (f) { const d = DB.list.find(x => x.id === f.dataset.dfull), bal = debtBal(d); try { await S.store.addDebtEntry(d.id, 'repay', bal, 'Paid in full'); SFX.fanfare(); toast(`${d.name} is all paid up!`); await loadDebts(); } catch (er) { toast(er.message); } return; }
    const x = e.target.closest('[data-dedel]');
    if (x) { if (!confirmTap(x, 'de' + x.dataset.dedel)) return; try { await S.store.deleteDebtEntry(x.dataset.dedel); await loadDebts(); } catch (er) { toast(er.message); } return; }
    const del = e.target.closest('[data-ddel]');
    if (del) { if (!confirmTap(del, 'dd' + del.dataset.ddel, 'Tap again to remove them and their history')) return; try { await S.store.deleteDebt(del.dataset.ddel); DB.open = null; await loadDebts(); toast('Removed from the book'); } catch (er) { toast(er.message); } }
  });
  $('debtList').addEventListener('submit', async e => {
    const f = e.target; e.preventDefault();
    const id = f.dataset.drepay || f.dataset.dlend, d = DB.list.find(x => x.id === id), amt = amountOf(f.amt), note = f.note.value.trim();
    if (!d || !amt) return;
    if (f.dataset.drepay && amt > debtBal(d) + 0.004) { toast(`That’s more than ${d.name} owes (${fmt(debtBal(d), d.currency)})`); return; }
    try {
      await S.store.addDebtEntry(id, f.dataset.drepay ? 'repay' : 'lend', amt, note);
      if (f.dataset.drepay) { const left = money(debtBal(d) - amt); left <= 0.004 ? (SFX.fanfare(), toast(`${d.name} is all paid up!`)) : (SFX.clink(), toast(`${d.name} still owes ${fmt(left, d.currency)}`)); } else SFX.out();
      await loadDebts();
    } catch (er) { toast(er.message); }
  });

  /* ---------- tavern tabs: one person pays, everyone owes an equal share ---------- */
  const TT = { list: null, sel: null, err: '', mode: 'view', code: '', preview: null, perr: '' };
  const tabLink = t => location.origin + location.pathname + '?bill=' + encodeURIComponent(t.invite_code);
  async function loadTabs() {
    try { TT.list = await S.store.listTabs(); TT.err = ''; } catch (e) { TT.list = TT.list || []; TT.err = e.message; }
    if (!TT.list.some(t => t.id === TT.sel)) TT.sel = TT.list[0] ? TT.list[0].id : null;
    if (!TT.list.length && TT.mode === 'view') TT.mode = 'new';
    renderTavern();
  }
  function tabCalc(t) {
    const total = money(t.items.reduce((a, i) => a + i.amount, 0)), n = t.people.length, share = n ? total / n : 0, paid = {};
    const pend = {};   // payments a member logged that the owner has not confirmed yet: shown, but not counted
    t.payments.forEach(p => { const m = p.confirmed === false ? pend : paid; m[p.person_id] = (m[p.person_id] || 0) + p.amount; });
    const rows = t.people.map(p => {
      const front = p.id === t.fronted_by, got = money(paid[p.id] || 0), owe = front ? 0 : Math.max(0, money(share - got)), wait = front ? 0 : money(pend[p.id] || 0);
      return { p, front, got, owe, wait, state: front ? 'front' : owe <= 0.004 ? 'paid' : wait > 0 ? 'wait' : got > 0 ? 'part' : 'due' };
    });
    const collected = money(rows.filter(r => !r.front).reduce((a, r) => a + r.got, 0));
    const expected = t.fronted_by ? money(total - share) : total;
    return { total, share, rows, collected, expected, waiting: money(rows.reduce((a, r) => a + r.wait, 0)), left: money(rows.reduce((a, r) => a + r.owe, 0)) };
  }
  function tabTop() {
    const list = TT.list || [];
    const pick = list.length ? `<label class="sel tabpick"><span class="sr">Your tabs</span><select id="ttSel">${list.map(t => `<option value="${esc(t.id)}"${t.id === TT.sel && TT.mode === 'view' ? ' selected' : ''}>${esc(t.name)}${t.closed ? ' (settled)' : ''}</option>`).join('')}</select></label>` : '';
    return `${pick}<div class="row-btns"><button type="button" class="btn${TT.mode === 'new' ? ' on' : ''}" data-tmode="new">Open a new tab</button><button type="button" class="btn${TT.mode === 'join' ? ' on' : ''}" data-tmode="join">Join with a code</button>${TT.mode !== 'view' && list.length ? '<button type="button" class="ghost" data-tmode="view">Back</button>' : ''}</div>`;
  }
  function tabNew() {
    const me = S.data ? (S.data.members.find(m => m.user_id === S.uid) || {}).display_name || '' : '';
    return `<div class="tnew"><h2>Open a tavern tab</h2>
      <p class="small">For when the group splits a purchase: project supplies, a feast, a gift. Add what you bought and who’s in; everyone gets an equal share. If someone already paid for everything (abono), mark them and the app tracks what each person owes them.</p>
      <form id="ttNewF" class="grid2"><label>What’s it for<input id="ttName" class="in" maxlength="40" required placeholder="Group project, Friday feast…"></label><label>Your name<input id="ttMe" class="in" maxlength="30" required value="${esc(me)}"></label>
      <div class="row-btns"><button class="cta" type="submit">Open the tab</button></div></form><p class="err" id="ttErr" role="alert"></p></div>`;
  }
  function tabJoin() {
    const pv = TT.preview;
    const names = pv ? (pv.open_names || []).map(n => `<button type="button" class="btn" data-tclaim="${esc(n.id)}">I’m ${esc(n.name)}</button>`).join('') : '';
    return `<div class="tnew"><h2>Join a tavern tab</h2><p class="small">Ask whoever opened the tab for its code (it starts with T), or open their link.</p>
      <form id="ttJoinF" class="inline"><input id="ttCode" class="in code" maxlength="6" placeholder="T2K9QX" value="${esc(TT.code)}" required aria-label="Tab code"><button class="btn">Find tab</button></form>
      ${pv ? `<div class="tpv"><h3>${esc(pv.name)}</h3>${pv.member ? '<p class="small">You’re already on this tab.</p><div class="row-btns"><button type="button" class="cta" data-topen="' + esc(pv.id) + '">Open it</button></div>' : `
        ${names ? `<p class="small">Pick your name:</p><div class="row-btns">${names}</div><p class="small mt">Not on the list?</p>` : ''}
        <form id="ttJoinNameF" class="inline"><input id="ttJoinName" class="in" maxlength="30" required placeholder="Your name" value="${esc(S.data ? (S.data.members.find(m => m.user_id === S.uid) || {}).display_name || '' : '')}"><button class="btn">Join as a new name</button></form>`}</div>` : ''}
      <p class="err" id="ttErr" role="alert">${esc(TT.perr)}</p></div>`;
  }
  function tabView(t) {
    const own = t.created_by === S.uid, c = t.currency, k = tabCalc(t), me = t.people.find(p => p.user_id === S.uid), mine = me && k.rows.find(r => r.p.id === me.id);
    const ownerP = t.people.find(p => p.user_id === t.created_by), front = t.people.find(p => p.id === t.fronted_by), nm = id => (t.people.find(p => p.id === id) || {}).name || 'Someone';
    const pill = r => r.state === 'front' ? `<span class="st front">Paid up front</span>` : r.state === 'paid' ? `<span class="st paid">Paid ✓</span>` : r.state === 'wait' ? `<span class="st wait">Owes ${esc(fmt(r.owe, c))} · ${esc(fmt(r.wait, c))} waiting for ${own ? 'you' : 'the owner'} to confirm</span>` : r.state === 'part' ? `<span class="st part">Owes ${esc(fmt(r.owe, c))}</span>` : `<span class="st due">Owes ${esc(fmt(r.owe, c))}</span>`;
    const people = k.rows.map(r => `<div class="pm"><span class="av" style="background:${colorOf(r.p.id)}">${esc((r.p.name[0] || '?').toUpperCase())}</span>
      <span><span class="nm">${esc(r.p.name)}</span>${r.p.user_id === S.uid ? '<span class="tag">you</span>' : ''}${r.p.user_id === t.created_by ? '<span class="tag">owner</span>' : ''}${!r.p.user_id ? '<span class="tag">not joined</span>' : ''}</span>
      <span class="end"><span class="amtv">${r.front ? '—' : esc(fmt(r.got, c))}</span>${own && r.p.user_id !== t.created_by ? `<button type="button" class="x" data-tpdel="${esc(r.p.id)}" aria-label="Remove ${esc(r.p.name)}">×</button>` : ''}</span>
      <span class="track"><i style="width:${r.front ? 100 : k.share ? clamp(r.got / k.share, 0, 1) * 100 : 0}%;background:${r.front ? 'var(--gold)' : r.state === 'paid' ? '#5aa469' : 'var(--wax)'}"></i></span>
      <p class="share">${pill(r)}</p></div>`).join('') || '<p class="empty">Nobody yet.</p>';
    const items = t.items.map(i => `<li><span>${esc(i.label)}</span><b>${esc(fmt(i.amount, c))}</b>${own ? `<button type="button" class="x sm" data-tidel="${esc(i.id)}" aria-label="Remove ${esc(i.label)}">×</button>` : ''}</li>`).join('') || '<li class="empty">Nothing on the bill yet.</li>';
    const pays = t.payments.slice().reverse().map(p => `<li><span class="w"><span><b>${esc(nm(p.person_id))}</b> paid${p.note ? ' · ' + esc(p.note) : ''}</span><small>${esc(dateTxt(p.created_at))}${p.confirmed === false ? ' · <span class="st wait">waiting to be confirmed</span>' : ''}</small></span><b class="repay">${esc(fmt(p.amount, c))}</b>${own ? `<span class="pbtns">${p.confirmed === false && !t.closed ? `<button type="button" class="btn sm okpay" data-tpayok="${esc(p.id)}">Confirm</button>` : ''}<button type="button" class="x sm" data-tpaydel="${esc(p.id)}" aria-label="Remove this payment">×</button></span>` : ''}</li>`).join('') || '<li class="empty">No payments yet.</li>';
    const canPay = !t.closed && (own || mine);
    const payForm = !canPay ? '' : own
      ? `<form id="ttPayF" class="inline2 p3"><label>Who paid<select class="in" name="who">${k.rows.filter(r => !r.front).map(r => `<option value="${esc(r.p.id)}"${r.owe > 0.004 ? '' : ' disabled'}>${esc(r.p.name)}${r.owe > 0.004 ? ' · owes ' + esc(fmt(r.owe, c)) : ' · paid'}</option>`).join('')}</select></label><label>Amount<input class="in" name="amt" type="number" min="0.01" step="any" inputmode="decimal" required></label><label>Note<input class="in" name="note" maxlength="80" placeholder="Cash, GCash…"></label><button class="btn">Log payment</button></form>`
      : mine.front ? '<p class="small">You paid for everything up front. The others pay you back.</p>'
        : mine.owe <= 0.004 ? '<p class="small">Your share is paid. Thank you!</p>'
          : mine.owe - mine.wait <= 0.004 ? `<p class="small">You logged ${esc(fmt(mine.wait, c))}. It counts once ${esc(ownerP ? ownerP.name : 'the owner')} confirms they got it.</p>`
          : `${mine.wait > 0 ? `<p class="small">You logged ${esc(fmt(mine.wait, c))} that ${esc(ownerP ? ownerP.name : 'the owner')} still has to confirm.</p>` : '<p class="small">Your payment shows as waiting until the tab owner confirms they got it.</p>'}<form id="ttPayF" class="inline2"><input type="hidden" name="who" value="${esc(me.id)}"><label>I paid<input class="in" name="amt" type="number" min="0.01" step="any" inputmode="decimal" required value="${esc(String(money(mine.owe - mine.wait)))}"></label><label>Note<input class="in" name="note" maxlength="80" placeholder="Cash, GCash…"></label><button class="btn">Log my payment</button></form>`;
    const summary = `<div class="tiles ttiles"><div class="tile"><span class="lbl">The bill</span><b>${esc(fmt(k.total, c))}</b></div><div class="tile"><span class="lbl">Each share</span><b>${esc(fmt(money(k.share), c))}</b><small>${t.people.length} ${t.people.length === 1 ? 'person' : 'people'}</small></div>
      <div class="tile"><span class="lbl">${front ? 'Paid back to ' + esc(front.name) : 'Collected'}</span><b>${esc(fmt(k.collected, c))}</b><small>of ${esc(fmt(k.expected, c))}${k.waiting > 0 ? ` · ${esc(fmt(k.waiting, c))} waiting` : ''}</small></div></div>
      <p class="small tnote">${t.closed ? '🔒 This tab is settled.' : front ? `${esc(front.name)} paid the whole bill up front (abono). Everyone else owes ${esc(front.name)} their share.` : 'Nobody has paid up front yet: everyone chips in their share.'}${!t.closed && k.left > 0.004 ? ` Still to collect: <b>${esc(fmt(k.left, c))}</b>.` : !t.closed && k.total > 0 ? ' Everyone has paid! 🎉' : ''}</p>`;
    return `<div class="tthead"><div><h2>${esc(t.name)}</h2><p class="small">Opened by ${esc(ownerP ? ownerP.name : 'the owner')} · ${esc(dateTxt(t.created_at))}${own ? '' : ' · only they can change the bill'}</p></div>
      ${own ? `<div class="tcode"><span class="lbl">Tab code</span><b>${esc(t.invite_code)}</b><div class="row-btns"><button type="button" class="btn sm" data-tcopy>Copy</button><button type="button" class="btn sm" data-tshare>Share link</button></div></div>` : ''}</div>
      ${summary}
      <div class="two"><div>
        <h3>Who’s in</h3><div class="board">${people}</div>
        ${own && !t.closed ? `<form id="ttAddP" class="inline"><input id="ttPName" class="in" maxlength="30" required placeholder="Add someone by name"><button class="btn">Add</button></form><p class="small">People you add can open the link and pick their name, or you can log their payments yourself.</p>` : ''}
        ${payForm ? `<h3 class="mt">Log a payment</h3>${payForm}` : ''}
      </div><div>
        <h3>The bill</h3><ul class="tlist">${items}</ul>${t.items.length ? `<p class="ttotal">Total <b>${esc(fmt(k.total, c))}</b></p>` : ''}
        ${own && !t.closed ? `<form id="ttAddI" class="inline2"><label>Item<input class="in" name="label" maxlength="60" required placeholder="Illustration board"></label><label>Cost<input class="in" name="amt" type="number" min="0.01" step="any" inputmode="decimal" required></label><button class="btn">Add</button></form>
          <label class="mt0">Who paid up front?<select class="in" id="ttFront"><option value="">Nobody yet: we’re collecting first</option>${t.people.map(p => `<option value="${esc(p.id)}"${p.id === t.fronted_by ? ' selected' : ''}>${esc(p.name)} (abono)</option>`).join('')}</select></label>` : ''}
        <h3 class="mt">Payments</h3><ul class="tlist pays">${pays}</ul>
        <div class="row-btns">${own ? `<button type="button" class="ghost" data-tclose>${t.closed ? 'Reopen the tab' : 'Mark as settled'}</button><button type="button" class="ghost" data-tnewcode>New code</button><button type="button" class="ghost danger" data-tdel>Delete tab</button>` : '<button type="button" class="ghost danger" data-tleave>Leave this tab</button>'}</div>
      </div></div>`;
  }
  function renderTavern() {
    if (!TT.list) { $('tabTop').innerHTML = ''; $('tabBody').innerHTML = '<p class="empty">Fetching the tabs…</p>'; return; }
    $('tabTop').innerHTML = tabTop();
    if (TT.err) { $('tabBody').innerHTML = `<p class="err">${esc(TT.err)}</p>`; return; }
    const t = TT.list.find(x => x.id === TT.sel);
    $('tabBody').innerHTML = TT.mode === 'new' ? tabNew() : TT.mode === 'join' ? tabJoin() : t ? tabView(t) : tabNew();
  }
  const selTab = () => TT.list.find(x => x.id === TT.sel);
  async function tabDo(fn, msg) { try { await fn(); if (msg) toast(msg); await loadTabs(); } catch (er) { toast(er.message); } }
  async function tabPreview(code) {
    TT.code = code.toUpperCase().trim(); TT.preview = null; TT.perr = '';
    try { TT.preview = await S.store.tabPreview(TT.code); } catch (er) { TT.perr = er.message; }
    renderTavern();
  }
  $('p-tavern').addEventListener('change', e => {
    if (e.target.id === 'ttSel') { TT.sel = e.target.value; TT.mode = 'view'; renderTavern(); }
    if (e.target.id === 'ttFront') { const t = selTab(); tabDo(() => S.store.updateTab(t.id, { fronted_by: e.target.value || null })); }
  });
  $('p-tavern').addEventListener('click', async e => {
    const b = e.target.closest('button'); if (!b) return;
    const t = selTab(), d = b.dataset;
    if (d.tmode) { TT.mode = d.tmode; if (d.tmode === 'join') { TT.preview = null; TT.perr = ''; } renderTavern(); return; }
    if ('tcopy' in d) { navigator.clipboard.writeText(t.invite_code).then(() => toast('Code copied'), () => toast('Copying was blocked by the browser')); return; }
    if ('tshare' in d) {
      const url = tabLink(t), text = `Join our tavern tab “${t.name}” on Hoardling (code ${t.invite_code})`;
      if (navigator.share) { try { await navigator.share({ title: 'Hoardling', text, url }); } catch (er) { } } else navigator.clipboard.writeText(url).then(() => toast('Link copied'), () => toast(url));
      return;
    }
    if (d.tclaim) return tabDo(async () => { TT.sel = await S.store.joinTab(TT.code, d.tclaim, ''); TT.mode = 'view'; TT.preview = null; SFX.chirp(); }, 'You joined the tab');
    if (d.topen) { TT.sel = d.topen; TT.mode = 'view'; TT.preview = null; renderTavern(); return; }
    if (d.tpdel) { if (!confirmTap(b, 'tp' + d.tpdel, '?')) return; return tabDo(() => S.store.removeTabPerson(d.tpdel), 'Removed from the tab'); }
    if (d.tidel) { if (!confirmTap(b, 'ti' + d.tidel, '?')) return; return tabDo(() => S.store.deleteTabItem(d.tidel)); }
    if (d.tpayok) return tabDo(async () => { await S.store.confirmTabPayment(d.tpayok); SFX.clink(); }, 'Payment confirmed');
    if (d.tpaydel) { if (!confirmTap(b, 'tpy' + d.tpaydel, '?')) return; return tabDo(() => S.store.deleteTabPayment(d.tpaydel), 'Payment removed'); }
    if ('tclose' in d) return tabDo(() => S.store.updateTab(t.id, { closed: !t.closed }), t.closed ? 'Tab reopened' : 'Tab marked as settled');
    if ('tnewcode' in d) return tabDo(() => S.store.newTabCode(t.id), 'New code made. The old one no longer works.');
    if ('tdel' in d) { if (!confirmTap(b, 'tdel' + t.id, 'Tap again to delete the whole tab')) return; return tabDo(async () => { await S.store.deleteTab(t.id); TT.sel = null; }, 'Tab deleted'); }
    if ('tleave' in d) { if (!confirmTap(b, 'tlv' + t.id, 'Tap again to leave')) return; return tabDo(async () => { await S.store.leaveTab(t.id); TT.sel = null; }, 'You left the tab'); }
  });
  $('p-tavern').addEventListener('submit', async e => {
    e.preventDefault(); const f = e.target, t = selTab();
    if (f.id === 'ttNewF') {
      try { TT.sel = await S.store.createTab($('ttName').value.trim(), cur(), $('ttMe').value.trim()); TT.mode = 'view'; SFX.clink(); toast('Tab opened. Add the bill and the people.'); await loadTabs(); }
      catch (er) { $('ttErr').textContent = er.message; }
    }
    if (f.id === 'ttJoinF') tabPreview($('ttCode').value);
    if (f.id === 'ttJoinNameF') tabDo(async () => { TT.sel = await S.store.joinTab(TT.code, null, $('ttJoinName').value.trim()); TT.mode = 'view'; TT.preview = null; SFX.chirp(); }, 'You joined the tab');
    if (f.id === 'ttAddP') tabDo(() => S.store.addTabPerson(t.id, $('ttPName').value.trim()));
    if (f.id === 'ttAddI') { const a = amountOf(f.amt); if (a) tabDo(() => S.store.addTabItem(t.id, f.label.value.trim(), a)); }
    if (f.id === 'ttPayF') {
      const a = amountOf(f.amt), k = tabCalc(t), r = k.rows.find(x => x.p.id === f.who.value);
      if (!a || !r) return;
      const own = t.created_by === S.uid, room = own ? r.owe : money(r.owe - r.wait);
      if (a > room + 0.004) { toast(`That’s more than ${r.p.name}’s share (${fmt(room, t.currency)} left)`); return; }
      if (!own) { tabDo(async () => { await S.store.addTabPayment(t.id, r.p.id, a, f.note.value.trim()); SFX.clink(); }, `Logged ${fmt(a, t.currency)}. It counts once the owner confirms it.`); return; }
      tabDo(async () => { await S.store.addTabPayment(t.id, r.p.id, a, f.note.value.trim()); a >= r.owe - 0.004 ? SFX.fanfare() : SFX.clink(); }, a >= r.owe - 0.004 ? `${r.p.name}’s share is paid!` : `Logged ${fmt(a, t.currency)} from ${r.p.name}`);
    }
  });
  let tabsUnsub = null, tabsTimer = 0;
  function watchTabs() {
    if (tabsUnsub || !S.store.subscribeTabs) return;
    tabsUnsub = S.store.subscribeTabs(() => { clearTimeout(tabsTimer); tabsTimer = setTimeout(() => { if (S.tab === 'tavern' && TT.mode === 'view') loadTabs(); }, 400); });
  }
  // an invite link (?bill=CODE) waits until a jar is open, then opens the join screen
  function pendingBill() {
    let code = null; try { code = localStorage.getItem('hoardling-bill'); localStorage.removeItem('hoardling-bill'); } catch (e) { }
    if (!code) return;
    TT.mode = 'join'; S.unrolled = true; S.tab = 'tavern'; renderTabs(); tabPreview(code);
  }

  /* ---------- splash, loading and title screens ---------- */
  const LAUNCH = new URLSearchParams(location.search);
  // someone who tapped "Sign in first" on an invite comes back from the email link without it: pick the invite up again
  if (!LAUNCH.has('join') && !LAUNCH.has('bill')) {
    try {
      const p = JSON.parse(localStorage.getItem('hoardling-invite') || 'null'); localStorage.removeItem('hoardling-invite');
      if (p && /^[A-Z0-9]{6}$/.test(p.code) && Date.now() - p.at < 864e5) LAUNCH.set(p.kind === 'tab' ? 'bill' : 'join', p.code);
    } catch (e) { }
  }
  const codeOf = v => String(v || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
  let INVITE = LAUNCH.get('join') ? { kind: 'jar', code: codeOf(LAUNCH.get('join')) } : LAUNCH.get('bill') ? { kind: 'tab', code: codeOf(LAUNCH.get('bill')) } : null;
  // a plain launch gets the title screen once per session, and every invite link gets it; shortcuts and notification links go straight in
  const wantTitle = !!INVITE || (!['do', 'tab', 'hoard', 'view'].some(k => LAUNCH.has(k)) && (() => { try { return !sessionStorage.getItem('hoardling-title'); } catch (e) { return true; } })());
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const splashGone = (async () => {
    const sp = $('splash'); if (!sp) return;
    await sleep(wantTitle ? 1300 : 250); sp.classList.add('out'); await sleep(460); sp.remove();
  })();
  const TIPS = ['Tip: long-press the app icon for Add coins, Feed, Goals and Stats.', 'Tip: tap your pet to pet it. Not too much, though.', 'Tip: tap the lute for Bard’s corner.',
    'Tip: a streak of daily deposits cheers your pet up.', 'Tip: “Count coins” adds up a handful of change for you.', 'Tip: every member picks their own notifications in Settings.',
    'Tip: swipe the tab bar left or right to change sections.', 'Tip: download the ledger as a CSV from the Ledger tab.'];
  let tipTimer = 0;
  function loadStep(pct, msg) {
    const bar = $('bootBar'); bar.firstElementChild.style.width = pct + '%'; bar.setAttribute('aria-valuenow', pct);
    if (msg) $('bootMsg').textContent = msg;
  }
  function tipsOn() {
    clearInterval(tipTimer); let i = Math.floor(Math.random() * TIPS.length);
    const next = () => { $('bootTip').textContent = TIPS[i++ % TIPS.length]; };
    next(); tipTimer = setInterval(next, 2800);
  }
  // wait (briefly) for the pictures in the room so the pet doesn't pop in
  function picturesReady(max = 4000) {
    const urls = [...new Set([...document.querySelectorAll('#app image')].map(i => i.getAttribute('href')).filter(Boolean))];
    let done = 0; const total = urls.length || 1;
    const one = u => new Promise(r => { const im = new Image(); im.onload = im.onerror = () => { done++; loadStep(Math.round(78 + 20 * done / total)); r(); }; im.src = u; });
    return Promise.race([Promise.all(urls.map(one)), sleep(max)]);
  }
  function titleStage(c) {
    if (!c) {  // no hoard yet: all three beasts
      return ['wolf', 'dragon', 'phoenix'].map((sp, i) => `<svg viewBox="${Art.BOX[sp]}" style="position:absolute;width:52%;height:78%;left:${[-4, 24, 52][i]}%;top:${i === 1 ? 0 : 22}%" aria-hidden="true">${Art.creature(sp, 3, 'open')}</svg>`).join('');
    }
    const sp = S.data.hoard.species;
    if (c.st === 0) return `<svg viewBox="-110 -150 220 160" aria-hidden="true">${Art.nest()}<g transform="translate(0 -4) scale(1.25)"><g class="bob egg">${Art.egg(sp, clamp(c.f / .05, 0, 1))}</g></g></svg>`;
    return `<svg viewBox="${Art.BOX[sp]}" aria-hidden="true">${Art.creature(sp, c.st, 'open')}</svg>`;
  }
  const maskEmail = e => { const [u, d] = String(e).split('@'); return d ? (u[0] || '') + '•••@' + d : String(e); };
  // the invite's own picture: the jar's pet at its stage (an egg in a nest before it hatches)
  function beastStage(sp, st) {
    if (!SP[sp]) return titleStage(null);
    st = clamp(Math.round(Number(st) || 0), 0, 5);
    if (st === 0) return `<svg viewBox="-110 -150 220 160" aria-hidden="true">${Art.nest()}<g transform="translate(0 -4) scale(1.25)"><g class="bob egg">${Art.egg(sp, .6)}</g></g></svg>`;
    return `<svg viewBox="${Art.BOX[sp]}" aria-hidden="true"><g class="bob">${Art.creature(sp, st, 'open')}</g></svg>`;
  }
  // a parchment bill with a wax seal and a stack of coins, for tavern tab invites
  function billArt() {
    let edge = ''; for (let x = 62, i = 0; x > -62; i++) { x -= 12; edge += `L${Math.max(x, -62)} ${i % 2 ? -2 : -12}`; }
    const coin = (x, y) => `<ellipse cx="${x}" cy="${y}" rx="22" ry="8" fill="#f2b53a" stroke="#3d2a1f" stroke-width="4"/><path d="M${x - 12} ${y}h24" stroke="#c98a1f" stroke-width="3" stroke-linecap="round"/>`;
    return `<svg viewBox="-125 -175 250 200" aria-hidden="true"><g class="bob">
      <path d="M-62 -158H62V-2${edge}L-62 -2Z" fill="#f6e7c8" stroke="#3d2a1f" stroke-width="5" stroke-linejoin="round"/>
      <path d="M-59.5 -155.5h119v16h-119z" fill="#e9cf9c"/>
      <g stroke="#b9925e" stroke-width="5" stroke-linecap="round"><path d="M-44 -118h52M28 -118h16M-44 -96h40M28 -96h16M-44 -74h58M28 -74h16"/></g>
      <path d="M-44 -50h88" stroke="#3d2a1f" stroke-width="3" stroke-dasharray="6 5"/>
      <g stroke="#8a5a08" stroke-width="7" stroke-linecap="round"><path d="M-44 -32h40M22 -32h22"/></g>
      ${coin(-80, 6)}${coin(-80, -4)}${coin(-80, -14)}
      <circle cx="52" cy="-14" r="21" fill="#c8402d" stroke="#3d2a1f" stroke-width="4"/><circle cx="52" cy="-14" r="13" fill="none" stroke="#e0533b" stroke-width="3"/>
      <path d="M44 -14l6 6 10-12" stroke="#ffd2c4" stroke-width="4" fill="none" stroke-linecap="round" stroke-linejoin="round"/></g></svg>`;
  }
  // the account strip under the big button: sign in, save a guest account, or who you're signed in as
  function titleAcct(invite) {
    const st = S.store, email = st.mode === 'demo' ? '' : st.email();
    if (email) return `<div class="t-acct"><span aria-hidden="true">✓</span><span>Signed in as <b>${esc(maskEmail(email))}</b></span><span class="mut">·</span><button type="button" class="lk" data-tacct="switch">Switch</button></div>`;
    if (S.hoards.length) return `<div class="t-acct"><span aria-hidden="true">🛡️</span><span>Playing as a guest on this phone</span><span class="mut">·</span><button type="button" class="lk" data-tacct="save">Save your hoard</button></div>`;
    return `<div class="t-acct"><span class="mut">${invite ? 'Have Hoardling on another phone?' : 'Already have a hoard?'}</span><button type="button" class="lk" data-tacct="signin">${invite ? 'Sign in first' : 'Sign in with email'}</button></div>`;
  }
  function titleForm(kind) {
    const save = kind === 'save', head = save ? 'Save your hoard' : kind === 'switch' ? 'Sign in with another email' : 'Sign in with email';
    const say = save ? 'Add your email so you can open your jars on any phone. We send a link to tap. No password.'
      : 'Type the email your hoard is saved with. We send a link to tap. No password.';
    return `<form class="t-form" id="tForm" data-kind="${kind}" novalidate><b>${head}</b><p>${say}</p><div class="row"><input id="tEmail" type="email" required autocomplete="email" inputmode="email" placeholder="you@example.com" aria-label="Email"><button class="send" type="submit">Send link</button></div><p class="t-msg" id="tMsg" role="status"></p><button type="button" class="no" data-tacct="close">Not now</button></form>`;
  }
  const authMsg = (m, kind) => {
    m = String(m || '');
    if (/signups? not allowed|user not found|not.+exist/i.test(m)) return TI && TI.kind ? 'No hoard is saved to that email yet. Tap the big button to join as a guest, then save it with your email.' : 'No hoard is saved to that email yet. Tap “Begin your hoard” to start one, then save it with your email.';
    if (/rate limit|too many|seconds/i.test(m)) return 'Too many emails were sent just now. Wait a while, then try again.';
    if (/already.+(registered|exists|use)/i.test(m)) return 'That email already has a hoard. Use “Sign in” with it instead.';
    if (/invalid.+email|email.+invalid/i.test(m)) return 'That doesn’t look like an email address.';
    return m || 'Something went wrong. Try again.';
  };
  let TI = null;   // the invite the title screen is showing, if any
  $('tAcct').addEventListener('click', e => {
    e.stopPropagation();   // taps here never enter the tavern
    const b = e.target.closest('[data-tacct]'); if (!b) return;
    const k = b.dataset.tacct;
    $('tAcct').innerHTML = k === 'close' ? titleAcct(TI) : titleForm(k);
    $('tHint').hidden = k !== 'close';
    $('title').classList.toggle('formy', k !== 'close');   // the sign-in box needs the room: the beast steps aside
    if (k !== 'close') setTimeout(() => $('tEmail').focus(), 30);
  });
  $('tAcct').addEventListener('submit', async e => {
    e.preventDefault(); e.stopPropagation();
    const f = e.target, kind = f.dataset.kind, email = $('tEmail').value.trim(), msg = $('tMsg'), btn = f.querySelector('.send');
    msg.className = 't-msg';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { msg.textContent = 'Type your email address first.'; msg.classList.add('bad'); return; }
    if (S.store.mode === 'demo') { msg.textContent = 'Accounts work once the app is connected to Supabase. In demo mode everything stays in this browser.'; return; }
    btn.disabled = true; msg.textContent = 'Sending…';
    try {
      if (kind === 'save') {
        await S.store.linkEmail(email);
        msg.textContent = 'Check your email and tap the link to finish saving. You can keep playing meanwhile.';
      } else {
        if (TI) { try { localStorage.setItem('hoardling-invite', JSON.stringify({ kind: TI.kind, code: TI.code, at: Date.now() })); } catch (er) { } }
        await S.store.emailSignIn(email);
        msg.textContent = 'Check your email for a link and open it on this phone.' + (TI ? ' Your invite will be waiting.' : '');
      }
    } catch (er) { msg.textContent = authMsg(er.message, kind); msg.classList.add('bad'); }
    finally { btn.disabled = false; }
  });
  async function showTitle() {
    try { sessionStorage.setItem('hoardling-title', '1'); } catch (e) { }
    const inv = INVITE; INVITE = null;   // an invite is shown once; the Hoardling button later shows the plain title screen
    const pv = inv ? await (S.invP || Promise.resolve(null)) : null;
    TI = inv;
    const t = $('title'), c = !inv && S.data ? calc() : null;
    $('tBg').style.backgroundImage = `url(art3d/room-${Art.skyMode(new Date().getHours())}.webp)`;
    const st = $('tStage'), tag = $('tInv');
    tag.hidden = !inv; tag.textContent = inv ? (inv.kind === 'tab' ? 'Tavern tab invite' : 'You’re invited!') : '';
    if (inv && inv.kind === 'jar') {
      st.style.position = pv ? '' : 'relative'; st.innerHTML = pv ? beastStage(pv.species, pv.stage) : titleStage(null);
      $('tSub').innerHTML = pv ? `${pv.owner ? esc(pv.owner) + ' invited you' : 'You’re invited'} to <b>${esc(pv.name)}</b>` : 'You’ve been invited to a hoard';
      $('tGo').textContent = pv && pv.member ? 'Open the jar' : 'Join the party';
    } else if (inv) {
      st.style.position = ''; st.innerHTML = billArt();
      $('tSub').innerHTML = pv ? `${pv.owner ? esc(pv.owner) + ' invited you' : 'You’re invited'} to the tab <b>${esc(pv.name)}</b>` : 'You’ve been invited to a tavern tab';
      $('tGo').textContent = 'Open the tab';
    } else {
      st.style.position = c ? '' : 'relative'; st.innerHTML = titleStage(c);
      $('tSub').textContent = c ? `${S.data.hoard.pet_name} is waiting by the hoard` : 'Raise a beast on your savings';
      $('tGo').textContent = c ? 'Enter the tavern' : 'Begin your hoard';
    }
    $('tAcct').innerHTML = titleAcct(inv); $('tHint').hidden = true;
    // a title screen doesn't scroll: lock the page behind it, or a swipe here scrolls the tavern underneath
    // (and on phones makes the browser bar slide in and out, so the title screen jumps)
    document.documentElement.classList.add('title-on');
    t.hidden = false; t.classList.remove('out', 'formy'); setTimeout(() => $('tGo').focus({ preventScroll: true }), 50);
    let gone = false;
    const enter = () => {
      if (gone) return; gone = true; SFX.clink();
      t.classList.add('out'); setTimeout(() => { t.hidden = true; sayLater(); t.classList.remove('out', 'formy'); $('tStage').innerHTML = ''; $('tAcct').innerHTML = ''; document.documentElement.classList.remove('title-on'); }, 720);
      document.removeEventListener('keydown', key);
    };
    const key = e => {
      if (e.target.closest && e.target.closest('#tAcct')) return;   // typing an email, not entering
      if (e.key === 'Enter' || e.key === ' ' || e.key === 'Escape') { e.preventDefault(); enter(); }
    };
    t.onclick = enter; document.addEventListener('keydown', key);
  }

  // on a plain launch the loading screen stays up long enough to read: about 2.5 s after the splash
  const LOAD_MIN = wantTitle ? 3800 : 0, bootStart = Date.now();
  async function loadMinimum() {
    const bar = $('bootBar'), from = parseFloat(bar.getAttribute('aria-valuenow')) || 60;
    for (let left = LOAD_MIN - (Date.now() - bootStart), step = 0; left > 0; left -= 180, step++) {
      loadStep(Math.round(from + (96 - from) * Math.min(1, step * 180 / Math.max(1, LOAD_MIN - (Date.now() - bootStart) + step * 180))));
      if (step === 2) $('bootMsg').textContent = 'Polishing the tankards…';
      await sleep(Math.min(180, left));
    }
  }
  $('brandBtn').onclick = () => { if (S.store) showTitle(); };
  $('toTitle').onclick = () => showTitle();

  async function boot() {
    show('boot'); $('bootRetry').hidden = true; loadStep(8, 'Lighting the lantern…'); tipsOn();
    try {
      S.store = window.makeStore();
      S.uid = await S.store.init(); loadStep(35, 'Counting the coins…'); watchTabs();
      if (S.store.onStatus) { S.store.onStatus(netStatus); netStatus(S.store.status(), {}); }
      S.hoards = await S.store.listHoards({ fast: true }); loadStep(55, 'Waking your pet…');
    } catch (e) {
      const m = String(e.message || e);
      $('bootMsg').textContent = /anonymous/i.test(m) ? 'Guest sign-ins are switched off in Supabase. Turn on “Allow anonymous sign-ins” (README, step 1).' : 'Couldn’t reach the hoard. Check your internet connection, then try again.';
      $('bootRetry').hidden = false; clearInterval(tipTimer); $('bootTip').textContent = ''; return;
    }
    const me = (() => { try { return localStorage.getItem('coin-hoard-me') || ''; } catch (e) { return ''; } })();
    $('cMe').value = me; $('jMe').value = me;
    speciesCards();
    const q = LAUNCH, join = INVITE && INVITE.kind === 'jar' ? INVITE.code : '';
    if (INVITE) S.invP = (INVITE.kind === 'jar' ? S.store.hoardPreview(INVITE.code) : S.store.tabPreview(INVITE.code)).catch(() => null);
    if (INVITE && INVITE.kind === 'tab') { try { localStorage.setItem('hoardling-bill', INVITE.code); } catch (e) { } }
    if (q.has('join') || q.has('bill')) history.replaceState(null, '', location.pathname);
    clearBadge(); pushRefresh();
    if (join) {
      $('jCode').value = join; loadStep(78, 'Setting the table…'); await loadMinimum(); loadStep(100, 'Ready!'); await sleep(350); clearInterval(tipTimer);
      showWelcome(true); showTitle(); return;
    }
    if (q.get('view') === 'glance') document.body.classList.add('glance');
    if (TABS.includes(q.get('tab'))) { S.unrolled = true; S.tab = q.get('tab'); }
    let last = null; try { last = localStorage.getItem('coin-hoard-last'); } catch (e) { }
    const id = (S.hoards.find(h => h.id === q.get('hoard')) || S.hoards.find(h => h.id === last) || S.hoards[0] || {}).id;
    if (id) {
      try { await open(id, { fast: true }); } catch (e) { show('boot'); $('bootMsg').textContent = 'Couldn’t load your hoard. ' + e.message; $('bootRetry').hidden = false; clearInterval(tipTimer); return; }
      $('boot').hidden = false; loadStep(78, 'Setting the table…');  // stay on the loading screen until the room's pictures are in
      await picturesReady(); await loadMinimum(); loadStep(100, 'Ready!'); clearInterval(tipTimer); await sleep(350);
      $('boot').hidden = true;
      if (wantTitle) showTitle(); else sayLater();
      if (q.get('do') === 'add') setTimeout(() => $('amt').focus(), 300);
      if (q.get('do') === 'feed') setTimeout(() => care('feed'), 600);
      if (S.tab === 'stats') renderStats();
      if (q.has('hoard') || q.has('do') || q.has('tab')) history.replaceState(null, '', location.pathname + (q.get('view') === 'glance' ? '?view=glance' : ''));
    }
    else { loadStep(78, 'Setting the table…'); await loadMinimum(); loadStep(100, 'Ready!'); await sleep(350); clearInterval(tipTimer); showWelcome(); if (wantTitle) showTitle(); }
  }
  $('bootRetry').onclick = boot;
  boot();
})();
