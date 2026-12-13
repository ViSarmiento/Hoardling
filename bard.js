/* Hoardling – the improvising bard.
   A small medieval band played live with Web Audio. Plucked strings (lyre, lute, dulcimer) are modelled
   with the Karplus–Strong method, the ocarina, recorder and hurdy-gurdy are oscillators, and the frame
   drum and tambourine are shaped noise. Tunes are made up as it plays, so nothing is downloaded and it
   works offline. Exposes window.Bard. */
(function () {
  'use strict';
  const mtof = m => 440 * Math.pow(2, (m - 69) / 12);
  const rnd = Math.random;
  const pick = a => a[Math.floor(rnd() * a.length)];
  const chance = p => rnd() < p;
  const NOTE = ['C', 'C♯', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B'];

  const MODES = {
    ionian: [0, 2, 4, 5, 7, 9, 11], dorian: [0, 2, 3, 5, 7, 9, 10], mixolydian: [0, 2, 4, 5, 7, 9, 10],
    aeolian: [0, 2, 3, 5, 7, 8, 10], phrygian: [0, 1, 3, 5, 7, 8, 10]
  };
  // chord roots for each bar of a 4-bar phrase, as scale steps from the home note
  const PROGS = {
    ionian: [[0, 3, 4, 0], [0, 5, 3, 4], [0, 4, 5, 4], [3, 0, 4, 0]],
    dorian: [[0, 6, 0, 4], [0, 3, 6, 0], [0, 6, 3, 4], [0, 2, 6, 0]],
    mixolydian: [[0, 6, 0, 3], [0, 3, 6, 0], [0, 6, 3, 0], [0, 4, 6, 0]],
    aeolian: [[0, 6, 5, 6], [0, 5, 6, 0], [0, 3, 6, 4], [0, 6, 3, 4]],
    phrygian: [[0, 1, 0, 6], [0, 6, 1, 0]]
  };
  // step = seconds per grid unit, bar = units per bar, strong = units that land on a beat
  const MOODS = {
    lively: {
      step: .19, bar: 6, strong: [0, 3], form: 'AABBA', modes: ['mixolydian', 'dorian', 'ionian', 'dorian'], roots: [62, 67, 69, 64],
      rhythms: [[1, 1, 1, 1, 1, 1], [2, 1, 2, 1], [2, 1, 1, 2], [1, 1, 1, 3], [3, 1, 1, 1], [2, 1, 1, 1, 1]], cad: [[3, 3], [2, 1, 3], [1, 1, 1, 3]],
      arp: [0, 2, 1, 3, 2, 1], drums: 'jig', forms: ['Jig', 'Reel', 'Romp', 'Dance'], words: 'a jig'
    },
    gentle: {
      step: .29, bar: 6, strong: [0, 2, 4], form: 'AABA', modes: ['dorian', 'aeolian', 'mixolydian'], roots: [62, 64, 69, 67],
      rhythms: [[2, 2, 2], [3, 1, 2], [2, 1, 1, 2], [4, 2], [1, 1, 2, 2], [2, 4]], cad: [[6], [4, 2], [2, 4]],
      arp: [0, 1, 2, 3, 2, 1], drums: 'waltz', forms: ['Ballad', 'Air', 'Carol', 'Lay'], words: 'a ballad'
    },
    night: {
      step: .42, bar: 8, strong: [0, 4], form: 'ABA', modes: ['aeolian', 'dorian', 'ionian'], roots: [62, 64, 60, 69],
      rhythms: [[4, 4], [2, 2, 4], [6, 2], [3, 1, 4], [2, 2, 2, 2], [4, 2, 2]], cad: [[8], [4, 4]],
      arp: [0, 1, 2, 3, 1, 2, 3, 2], drums: '', forms: ['Lullaby', 'Lament', 'Night Song'], words: 'a lullaby'
    }
  };
  const MELODIC = ['ocarina', 'recorder', 'lyre', 'dulcimer', 'lute'];
  const LEADS = ['ocarina', 'recorder', 'lyre', 'dulcimer'];
  const LEVEL = { lyre: .62, lute: .5, dulcimer: .85, ocarina: .13, recorder: .14, gurdy: .15, drum: .6, tamb: .1 };
  const PAN = { lyre: -.3, lute: .35, dulcimer: -.45, ocarina: .15, recorder: -.15, gurdy: 0, drum: .05, tamb: .3 };
  const PLUCK = {   // decay time, brightness of the pluck, where the string is plucked, buffer length
    lyre: { t60: 3.2, bright: .5, pos: .12, len: 3 },
    lute: { t60: 1.5, bright: .32, pos: .22, len: 2 },
    dulcimer: { t60: 2.4, bright: .85, pos: .08, len: 2.5, pair: true }
  };

  // --- Karplus–Strong string, with a fractional delay so every note is in tune ---
  function ks(sr, f, p) {
    const n = Math.floor(sr * p.len), y = new Float32Array(n), P = sr / f;
    const rho = Math.min(.9996, Math.pow(10, -3 / (p.t60 * f)));
    const E = Math.ceil(P) + 2, ex = new Float32Array(E);
    let lp = 0;
    for (let i = 0; i < E; i++) { lp += p.bright * ((rnd() * 2 - 1) - lp); ex[i] = lp; }
    const D = Math.max(1, Math.round(p.pos * P));
    for (let i = 0; i < E; i++) y[i] = ex[i] - (i >= D ? ex[i - D] : 0);
    const P2 = P - .5;
    for (let i = E; i < n; i++) {
      const a = i - P2, i0 = Math.floor(a), fa = a - i0, b = a - 1, j0 = Math.floor(b), fb = b - j0;
      y[i] = rho * .5 * (y[i0] + (y[i0 + 1] - y[i0]) * fa + y[j0] + (y[j0 + 1] - y[j0]) * fb);
    }
    return y;
  }
  function pluckBuffer(ctx, kind, midi) {
    const p = PLUCK[kind], sr = ctx.sampleRate, f = mtof(midi);
    let y = ks(sr, f, p);
    if (p.pair) { const z = ks(sr, f * 1.0017, p); for (let i = 0; i < y.length; i++) y[i] = .5 * (y[i] + z[i]); }
    let x1 = 0, h = 0, peak = 0;                         // take out any DC offset, then even out the level
    for (let i = 0; i < y.length; i++) { const x = y[i]; h = x - x1 + .995 * h; x1 = x; y[i] = h; peak = Math.max(peak, Math.abs(h)); }
    const k = peak ? .9 / peak : 1, fade = Math.floor(sr * .05);
    for (let i = 0; i < y.length; i++) y[i] *= k * (i > y.length - fade ? (y.length - i) / fade : 1);
    const buf = ctx.createBuffer(1, y.length, sr); buf.getChannelData(0).set(y);
    return buf;
  }
  function noiseBuffer(ctx) {
    const b = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = rnd() * 2 - 1;
    return b;
  }
  function roomBuffer(ctx) {                            // a small, warm wooden room
    const sr = ctx.sampleRate, n = Math.floor(sr * 1.6), b = ctx.createBuffer(2, n, sr);
    for (let c = 0; c < 2; c++) {
      const d = b.getChannelData(c); let lp = 0;
      for (let i = 0; i < n; i++) {
        const t = i / sr, k = .55 - .4 * Math.min(1, t / 1.2);
        lp += k * ((rnd() * 2 - 1) - lp);
        d[i] = t < .012 ? 0 : lp * Math.exp(-t / .26) * .6;
      }
    }
    return b;
  }

  function create(ctx, dest, opt) {
    opt = opt || {};
    // ahead: how many seconds of music are planned in advance. The app raises it while the screen is off, when phones
    // run timers less often, so the music never runs dry. dest: where the band plays (the app can change it).
    const band = { playing: false, paused: false, onsong: null, mood: 'auto', inst: {}, ahead: 1.6, dest };
    MELODIC.concat(['gurdy', 'drum']).forEach(k => { band.inst[k] = true; });
    const cache = {};
    let noise = null, room = null, waves = null, sess = null, timer = 0, song = null, next = 0, bar = 0, fresh = false, resumed = false, planned = [];

    const has = k => band.inst[k] !== false;
    const resolveMood = () => (band.mood === 'auto' ? (opt.autoMood && opt.autoMood()) || 'lively' : band.mood);

    function graph() {
      noise = noise || noiseBuffer(ctx); room = room || roomBuffer(ctx);
      if (!waves) {
        const w = (re) => ctx.createPeriodicWave(new Float32Array(re.length), new Float32Array(re));
        waves = { ocarina: w([0, 1, .07, .025]), recorder: w([0, 1, .38, .22, .09, .06, .03]) };
      }
      const out = ctx.createGain(), mix = ctx.createGain(), comp = ctx.createDynamicsCompressor(), verb = ctx.createConvolver(), wet = ctx.createGain();
      comp.threshold.value = -16; comp.knee.value = 10; comp.ratio.value = 3; comp.attack.value = .01; comp.release.value = .25;
      verb.buffer = room; wet.gain.value = .22; mix.gain.value = .85;
      mix.connect(comp); mix.connect(verb); verb.connect(wet); wet.connect(comp); comp.connect(out); out.connect(band.dest);
      const bus = {};
      Object.keys(LEVEL).forEach(k => {
        const g = ctx.createGain(); g.gain.value = LEVEL[k];
        let tail = g;
        if (k === 'lute') { const body = ctx.createBiquadFilter(); body.type = 'peaking'; body.frequency.value = 220; body.Q.value = 1; body.gain.value = 4; const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 3600; g.connect(body); body.connect(lp); tail = lp; }
        if (k === 'dulcimer') { const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 7000; g.connect(lp); tail = lp; }
        if (ctx.createStereoPanner) { const p = ctx.createStereoPanner(); p.pan.value = PAN[k]; tail.connect(p); tail = p; }
        tail.connect(mix); bus[k] = g;
      });
      return { out, bus, live: [] };
    }

    // ---------- voices ----------
    function pluck(kind, midi, t, vel, ring) {
      t = Math.max(t, ctx.currentTime);
      const key = kind + midi, buf = cache[key] || (cache[key] = pluckBuffer(ctx, kind, midi));
      const s = ctx.createBufferSource(), g = ctx.createGain();
      s.buffer = buf; g.gain.value = vel;
      s.connect(g); g.connect(sess.bus[kind]); s.start(t);
      if (ring) { g.gain.setValueAtTime(vel, t + ring); g.gain.exponentialRampToValueAtTime(.001, t + ring + .18); s.stop(t + ring + .2); }
    }
    function wind(kind, midi, t, dur, vel) {
      t = Math.max(t, ctx.currentTime);
      const f = mtof(midi), o = ctx.createOscillator(), g = ctx.createGain(), att = kind === 'ocarina' ? .05 : .025, rel = .09, end = t + dur;
      o.setPeriodicWave(waves[kind]);
      o.frequency.setValueAtTime(f * .985, t); o.frequency.exponentialRampToValueAtTime(f, t + .05);
      if (dur > .35) {                                   // vibrato that creeps in on long notes
        const l = ctx.createOscillator(), lg = ctx.createGain();
        l.frequency.value = 5 + rnd() * .6; lg.gain.setValueAtTime(0, t); lg.gain.linearRampToValueAtTime(f * (kind === 'ocarina' ? .006 : .004), t + Math.min(.4, dur * .6));
        l.connect(lg); lg.connect(o.frequency); l.start(t); l.stop(end + rel + .05);
      }
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vel, t + att);
      g.gain.linearRampToValueAtTime(vel * .8, Math.max(t + att + .01, end - .02)); g.gain.linearRampToValueAtTime(0, end + rel);
      o.connect(g); g.connect(sess.bus[kind]); o.start(t); o.stop(end + rel + .05);
      if (kind === 'recorder') {                         // the little "chiff" at the start of a recorder note
        const c = ctx.createBufferSource(), cb = ctx.createBiquadFilter(), cg = ctx.createGain();
        c.buffer = noise; cb.type = 'bandpass'; cb.frequency.value = Math.min(9000, f * 4); cb.Q.value = 2;
        cg.gain.setValueAtTime(vel * .45, t); cg.gain.exponentialRampToValueAtTime(.001, t + .035);
        c.connect(cb); cb.connect(cg); cg.connect(sess.bus.recorder); c.start(t, rnd() * .5); c.stop(t + .05);
      }
      if (dur < .2) return;
      const n = ctx.createBufferSource(), bp = ctx.createBiquadFilter(), ng = ctx.createGain();   // breath
      n.buffer = noise; n.loop = true; bp.type = 'bandpass'; bp.frequency.value = kind === 'ocarina' ? f : f * 2; bp.Q.value = kind === 'ocarina' ? 8 : 4;
      ng.gain.setValueAtTime(0, t); ng.gain.linearRampToValueAtTime(vel * (kind === 'ocarina' ? .16 : .1), t + att); ng.gain.linearRampToValueAtTime(0, end + rel);
      n.connect(bp); bp.connect(ng); ng.connect(sess.bus[kind]); n.start(t, rnd() * .5); n.stop(end + rel + .05);
    }
    function drone(midi, t, dur) {
      const g = ctx.createGain(), lp = ctx.createBiquadFilter(), nose = ctx.createBiquadFilter(), wob = ctx.createOscillator(), wg = ctx.createGain();
      lp.type = 'lowpass'; lp.frequency.value = 1100; nose.type = 'peaking'; nose.frequency.value = 800; nose.Q.value = 1.2; nose.gain.value = 5;
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.5, t + .6); g.gain.setValueAtTime(.5, t + dur); g.gain.linearRampToValueAtTime(0, t + dur + .5);
      wob.frequency.value = .35; wg.gain.value = .06; wob.connect(wg); wg.connect(g.gain);
      lp.connect(nose); nose.connect(g); g.connect(sess.bus.gurdy);
      const oscs = [[midi, 1], [midi + .04, .6], [midi + 7, .55]].map(([m, v]) => {
        const o = ctx.createOscillator(), og = ctx.createGain(); o.type = 'sawtooth'; o.frequency.value = mtof(m); og.gain.value = v;
        o.connect(og); og.connect(lp); o.start(t); o.stop(t + dur + .6); return o;
      });
      wob.start(t); wob.stop(t + dur + .6);
      sess.live = sess.live.filter(d => d.end > t);
      sess.live.push({ g, nodes: [...oscs, wob], end: t + dur + .6 });
    }
    function drum(t, vel) {
      t = Math.max(t, ctx.currentTime);
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.frequency.setValueAtTime(95, t); o.frequency.exponentialRampToValueAtTime(58, t + .12);
      g.gain.setValueAtTime(vel, t); g.gain.exponentialRampToValueAtTime(.001, t + .45);
      o.connect(g); g.connect(sess.bus.drum); o.start(t); o.stop(t + .5);
      hiss('drum', t, vel * .5, 'lowpass', 600, .06);
    }
    function tap(t, vel) {
      t = Math.max(t, ctx.currentTime);
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.frequency.setValueAtTime(240, t); o.frequency.exponentialRampToValueAtTime(170, t + .04);
      g.gain.setValueAtTime(vel * .6, t); g.gain.exponentialRampToValueAtTime(.001, t + .09);
      o.connect(g); g.connect(sess.bus.drum); o.start(t); o.stop(t + .12);
      hiss('drum', t, vel * .35, 'highpass', 1800, .03);
    }
    function tamb(t, vel) { hiss('tamb', t, vel, 'bandpass', 7500, .13); hiss('tamb', t + .012, vel * .7, 'bandpass', 8200, .1); }
    function hiss(busName, t, vel, type, freq, len) {
      t = Math.max(t, ctx.currentTime);
      const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
      s.buffer = noise; f.type = type; f.frequency.value = freq; f.Q.value = .8;
      g.gain.setValueAtTime(vel, t); g.gain.exponentialRampToValueAtTime(.001, t + len);
      s.connect(f); f.connect(g); g.connect(sess.bus[busName]); s.start(t, rnd() * .5); s.stop(t + len + .02);
    }

    // ---------- the tune ----------
    const midiOf = (deg, root, mode) => root + 12 * Math.floor(deg / 7) + MODES[mode][((deg % 7) + 7) % 7];
    function chordTone(x, r) {
      let best = r, bd = 99;
      for (let o = -1; o <= 2; o++) for (let k = 0; k < 3; k++) {
        const c = r + 2 * k + 7 * o, d = Math.abs(c - x) + rnd() * .3;
        if (d < bd) { bd = d; best = c; }
      }
      return best;
    }
    function walk(d, s) {
      const r = rnd();
      if (d >= 8) s.dir = -1; else if (d <= 0) s.dir = 1; else if (chance(.3)) s.dir = -s.dir;
      if (r < .55) return d + s.dir;
      if (r < .8) return d + 2 * s.dir;
      if (r < .9) return d;
      return d + 3 * s.dir;
    }
    // one 8-bar section: a phrase that ends open, then the same opening with an ending that comes home
    function section(M, prog) {
      const s = { dir: 1 }, notes = [], cadProg = prog.slice();
      if (cadProg[3] !== 0) { cadProg[2] = pick([4, 6]); cadProg[3] = 0; }
      let d = pick([0, 2, 4]);
      const phrase = (from, p, last) => {
        for (let b = from; b < 4; b++) {
          const rhythm = b === 3 ? pick(M.cad) : pick(M.rhythms);
          let pos = 0;
          rhythm.forEach((dur, i) => {
            const end = b === 3 && i === rhythm.length - 1;
            if (end) d = last === 'home' ? (Math.abs(d - 7) < Math.abs(d) ? 7 : 0) : chordTone(d, p[b]);
            else if (M.strong.includes(pos)) d = chordTone(walk(d, s), p[b]);
            else d = walk(d, s);
            d = Math.max(-2, Math.min(8, d));
            notes.push({ bar: b + (p === prog ? 0 : 4), pos, dur, deg: d });
            pos += dur;
          });
        }
      };
      phrase(0, prog, 'open');
      notes.filter(n => n.bar < 2).forEach(n => notes.push({ ...n, bar: n.bar + 4 }));
      d = notes.filter(n => n.bar === 5).pop().deg;
      phrase(2, cadProg, 'home');
      return { prog, cadProg, notes };
    }
    function title(M) {
      const names = (opt.names && opt.names()) || [];
      const N = pick(['Dragon', 'Copper Coin', 'Lantern', 'Hoard', 'Innkeeper', 'Wolf', 'Phoenix', 'Hearth', 'Goblet', 'Wanderer', 'Moon', 'Treasure Chest']);
      const A = pick(M === MOODS.night ? ['Sleepy', 'Silver', 'Quiet', 'Midnight', 'Dreaming'] : ['Merry', 'Golden', 'Lucky', 'Wandering', 'Rusty', 'Dancing', 'Jolly']);
      const F = pick(M.forms);
      if (names[0] && chance(.3)) return `${names[0]}’s ${F}`;
      return chance(.5) ? `The ${A} ${N} ${F}` : `${F} of the ${A} ${N}`;
    }
    function newSong() {
      const mood = resolveMood(), M = MOODS[mood] || MOODS.lively;
      const mode = pick(M.modes), root = pick(M.roots), progs = PROGS[mode];
      const pa = pick(progs); let pb = pick(progs); if (pb === pa) pb = progs[(progs.indexOf(pa) + 1) % progs.length];
      const leads = LEADS.filter(has).sort(() => rnd() - .5);
      song = { mood, M, mode, root, step: M.step * (.94 + rnd() * .12), mats: { A: section(M, pa), B: section(M, pb) }, leads, bars: M.form.length * 8, name: title(M) };
      song.lead = sec => {
        const l = song.leads.length ? song.leads[sec % song.leads.length] : null;
        return l && has(l) ? l : LEADS.find(has) || (has('lute') ? 'lute' : null);
      };
      if (band.onsong) band.onsong({ title: song.name, sub: `Made up on the spot: ${M.words} in ${NOTE[root % 12]} ${mode}`, lead: song.lead(0), mood });
    }

    function lead(kind, midi, t, dur, vel, grace) {
      if (kind === 'ocarina' || kind === 'recorder') {
        if (dur > .3 && chance(.18)) wind(kind, grace, t - .05, .05, vel * .7);   // a quick grace note
        wind(kind, midi, t, dur * .96, vel);
      } else pluck(kind, midi, t, vel, kind === 'lute' ? dur * 1.6 : 0);
    }
    function playBar(t) {
      if (!song || fresh) { if (fresh) quiet(t); fresh = false; newSong(); bar = 0; }
      const { M, mode, root, step } = song, barLen = M.bar * step;
      if (bar >= song.bars) {                           // the tag: one last chord, then a breath before the next tune
        const low = root - 12;
        if (has('lute')) [0, 2, 4, 7].forEach((dd, i) => pluck('lute', midiOf(dd, low, mode), t + i * .03, .5));
        else if (has('lyre')) [0, 2, 4, 7].forEach((dd, i) => pluck('lyre', midiOf(dd, root, mode), t + i * .04, .45));
        if (has('drum') && M.drums) drum(t, .7);
        song = null;
        return barLen * 1.5;
      }
      const sec = Math.floor(bar / 8), b = bar % 8, letter = M.form[sec], mat = song.mats[letter];
      const repeat = M.form.slice(0, sec).includes(letter);
      const chord = (b < 4 ? mat.prog : mat.cadProg)[b % 4];
      const L = song.lead(sec), J = () => (rnd() - .5) * .012;
      const leadRoot = L === 'lyre' || L === 'lute' || root >= 64 ? root : root + 12;
      // melody
      if (L) mat.notes.filter(n => n.bar === b).forEach(n => {
        let segs = [[n.pos, n.dur, n.deg]];
        if (repeat && n.dur >= 2 && chance(.3)) segs = [[n.pos, n.dur / 2, n.deg], [n.pos + n.dur / 2, n.dur / 2, n.deg + (chance(.5) ? 1 : -1)]];
        segs.forEach(([p, du, dg], i) => {
          const v = (M.strong.includes(p) ? .9 : .7) * (.9 + rnd() * .2);
          lead(L, midiOf(dg, leadRoot, mode), t + p * step + (i ? 0 : J()), du * step, v, midiOf(dg + 1, leadRoot, mode));
        });
      });
      // the second wind joins in harmony when the tune comes round again
      const other = ['ocarina', 'recorder'].find(k => k !== L && has(k));
      if (other && (L === 'ocarina' || L === 'recorder') && repeat) {
        const first = mat.notes.find(n => n.bar === b);
        if (first) wind(other, midiOf(chordTone(first.deg - 2, chord), leadRoot, mode), t + J(), barLen * .95, .45);
      }
      // the lute (or the lyre) picks out the chord
      const acc = has('lute') && L !== 'lute' ? 'lute' : has('lyre') && L !== 'lyre' ? 'lyre' : null;
      if (acc) {
        const low = acc === 'lute' ? root - 12 : root, tones = [chord, chord + 2, chord + 4, chord + 7];
        pluck(acc, midiOf(chord - 7, low, mode) < 40 ? midiOf(chord, low, mode) : midiOf(chord - 7, low, mode), t + J(), .7, acc === 'lute' ? barLen : 0);
        M.arp.forEach((ix, i) => { if (i) pluck(acc, midiOf(tones[ix], low, mode), t + i * step + J(), .42 + rnd() * .1, acc === 'lute' ? step * 2.2 : 0); });
      }
      // the lyre strums along on the downbeat when it isn't busy
      if (has('lyre') && L !== 'lyre' && acc !== 'lyre' && (b % 2 === 0 || M === MOODS.lively)) {
        [chord, chord + 2, chord + 4, chord + 7].forEach((dg, i) => pluck('lyre', midiOf(dg, root, mode), t + i * .022, .32, barLen * 1.2));
      }
      // the dulcimer sparkles: a high note now and then, and a little run into the next phrase
      if (has('dulcimer') && L !== 'dulcimer') {
        if (b % 2 === 1) pluck('dulcimer', midiOf(chord + 4, root + 12, mode), t + J(), .45);
        if (b % 4 === 3) [2, 1, 0].forEach((k, i) => pluck('dulcimer', midiOf(chord + k + 7, root, mode), t + (M.bar - 3 + i) * step, .38));
      }
      // the hurdy-gurdy holds the drone for the whole section (or what's left of it, after a pause)
      if (has('gurdy') && (b === 0 || resumed)) drone(root - 12, t, barLen * (8 - b) - .2);
      resumed = false;
      // drums
      if (has('drum') && M.drums) {
        if (M.drums === 'jig') {
          drum(t + J(), .9); tap(t + 3 * step + J(), .55); if (b % 2) drum(t + 3 * step, .5);
          tamb(t + 2 * step, .5); tamb(t + 5 * step, .6);
          if (b === 7) [3, 4, 5].forEach(p => tap(t + p * step, .45));
        } else {
          drum(t + J(), .6); if (chance(.6)) tap(t + 2 * step, .35); tap(t + 4 * step, .35);
          if (b % 4 === 3) tamb(t + 3 * step, .45);
        }
      }
      bar++;
      return barLen;
    }

    // fade out any drone still holding (when the mood changes in the middle of a tune)
    function quiet(t) {
      sess.live.forEach(d => {
        d.g.gain.cancelScheduledValues(t); d.g.gain.setValueAtTime(.5, t); d.g.gain.linearRampToValueAtTime(0, t + .4);
        d.nodes.forEach(n => { try { n.stop(t + .45); } catch (e) { } });
      });
      sess.live = [];
    }
    function scheduleUntil(until) {
      while (next < until) {
        const at = next, b = bar, sg = song;
        next += playBar(next);
        planned.push({ at, bar: b, song: sg }); if (planned.length > 24) planned.shift();
      }
    }

    band.set = o => {
      if (o.inst) Object.assign(band.inst, o.inst);
      if (o.mood && o.mood !== band.mood) { band.mood = o.mood; fresh = true; }
    };
    band.start = (resume = false) => {
      if (band.playing) return;
      sess = graph(); band.playing = true; band.paused = false; fresh = false; planned = [];
      if (!resume) song = null; else resumed = !!song;
      sess.out.gain.setValueAtTime(0, ctx.currentTime); sess.out.gain.linearRampToValueAtTime(1, ctx.currentTime + .4);
      next = ctx.currentTime + .12;
      const tick = () => { if (band.playing) scheduleUntil(ctx.currentTime + band.ahead); };
      tick(); timer = setInterval(tick, 200);
    };
    // pause: stop now, and remember the first bar that hadn't been heard yet, so resume() picks up from there
    band.pause = () => {
      if (!band.playing) return;
      const now = ctx.currentTime, first = planned.find(p => p.at > now && p.song === song);
      if (first) bar = first.bar;
      band.stop(); band.paused = true;
    };
    band.resume = () => band.start(true);
    // skip to a new tune at the next bar
    band.next = () => { if (band.playing) fresh = true; else song = null; };
    band.stop = () => {
      band.paused = false;
      if (!band.playing) return;
      band.playing = false; clearInterval(timer);
      const s = sess, now = ctx.currentTime;
      s.out.gain.cancelScheduledValues(now); s.out.gain.setValueAtTime(s.out.gain.value, now); s.out.gain.linearRampToValueAtTime(0, now + .35);
      s.live.forEach(d => d.nodes.forEach(n => { try { n.stop(now + .4); } catch (e) { } }));
      setTimeout(() => { try { s.out.disconnect(); } catch (e) { } }, 600);
    };
    // a quick run up the scale, for when coins drop in
    band.flourish = () => {
      if (!band.playing || !song) return;
      const k = has('dulcimer') ? 'dulcimer' : has('lyre') ? 'lyre' : has('lute') ? 'lute' : null, t = ctx.currentTime + .05;
      if (k) [0, 1, 2, 3, 4, 7].forEach((dg, i) => pluck(k, midiOf(dg, song.root + (k === 'lute' ? 0 : 12), song.mode), t + i * .07, .55));
      if (has('drum')) tamb(t + .42, .6);
    };
    // for testing with an OfflineAudioContext: prime(), then scheduleTo(t) a little ahead as rendering goes
    band.prime = () => { sess = graph(); sess.out.gain.value = 1; next = .15; };
    band.scheduleTo = t => scheduleUntil(t);
    return band;
  }

  window.Bard = { create, MOODS: Object.keys(MOODS), INSTRUMENTS: ['lyre', 'lute', 'dulcimer', 'ocarina', 'recorder', 'gurdy', 'drum'], MELODIC };
})();
