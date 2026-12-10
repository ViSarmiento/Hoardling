/* Hoardling art: chibi creatures, eggs, chest and the tavern room. All SVG strings. */
(function () {
  const INK = '#3d2a1f';
  const r1 = v => Math.round(v * 10) / 10;
  const E = (x, y, rx, ry, fill, x2 = '') => `<ellipse cx="${r1(x)}" cy="${r1(y)}" rx="${r1(rx)}" ry="${r1(ry)}" fill="${fill}" ${x2}/>`;
  const P = (d, fill, x2 = '') => `<path d="${d}" fill="${fill}" ${x2}/>`;
  const NS = 'stroke="none"';
  const line = (d, col, w) => `<path d="${d}" fill="none" stroke="${col}" stroke-width="${w}"/>`;
  // outlined tube: ink stroke under a coloured stroke
  const tube = (d, col, w) => line(d, INK, w + 6) + line(d, col, w);
  const mirror = s => s + `<g transform="scale(-1 1)">${s}</g>`;
  const eyes = (x, y, rx, ry) => mirror(E(-x, y, rx, ry, INK, NS) + E(-x + rx * .3, y - ry * .38, rx * .42, rx * .42, '#fff', NS) + E(-x - rx * .3, y + ry * .35, rx * .2, rx * .2, '#fff', NS));
  const blush = (x, y) => mirror(E(-x, y, 7, 4, '#f4a3a3', NS + ' opacity=".85"'));
  const star = (x, y, k = 1, col = '#ffd66b') => `<path d="M0 -10L2.4 -2.4L10 0L2.4 2.4L0 10L-2.4 2.4L-10 0L-2.4 -2.4Z" fill="${col}" ${NS} transform="translate(${x} ${y}) scale(${k})"/>`;
  const bez = (p0, p1, p2, p3, t) => { const u = 1 - t; return [0, 1].map(i => u * u * u * p0[i] + 3 * u * u * t * p1[i] + 3 * u * t * t * p2[i] + t * t * t * p3[i]); };

  /* ---------------- CREATURES: soft kawaii clipart style ---------------- */
  const CINK = '#4a3d3f';
  const ctube = (d, col, w) => line(d, CINK, w + 5) + line(d, col, w);
  const pink = (x, y) => `<g class="blush">${mirror(E(-x, y, 6.5, 3.8, '#f7a8b5', NS))}</g>`;
  function face(ex, ey, mode) {
    if (mode === 'happy') return mirror(line(`M${-ex - 5} ${ey + 1.5} Q${-ex} ${ey - 6} ${-ex + 5} ${ey + 1.5}`, CINK, 3));
    if (mode === 'sleep') return mirror(line(`M${-ex - 5} ${ey} Q${-ex} ${ey + 4.5} ${-ex + 5} ${ey}`, CINK, 3));
    return `<g class="look"><g class="eyes">${mirror(E(-ex, ey, 5, 6.2, CINK, NS) + E(-ex + 1.6, ey - 2.4, 1.9, 1.9, '#fff', NS))}</g></g>`;
  }
  const crown = y => P(`M-13 ${y} L-14 ${y - 16} L-6 ${y - 8} L0 ${y - 20} L6 ${y - 8} L14 ${y - 16} L13 ${y}Z`, '#ffd25e') + E(0, y - 6, 2.6, 2.6, '#e8705f', NS);
  const sparkles = () => star(-92, -150, 1.1) + star(96, -176, .8) + star(-110, -60, .7) + star(122, -110, 1) + star(6, -214, .9);
  const headGroup = (inner, drop, cy, hs) => `<g transform="translate(0 ${r1(drop)}) translate(0 ${cy}) scale(${r1(hs * 100) / 100}) translate(0 ${-cy})"><g class="sway">${inner}</g></g>`;
  const legs = (col, paw) => mirror(`<rect x="-21" y="-46" width="16" height="46" rx="8" fill="${col}"/>` + (paw ? P('M-21 -11 L-5 -11 L-5 -6 Q-5 0 -13 0 Q-21 0 -21 -6Z', paw) : '') + line('M-15 -5 L-15 -1 M-11 -5 L-11 -1', CINK, 1.8));
  const sized = (inner, k, ox, oy) => `<g transform="translate(${ox} ${oy}) scale(${r1(k * 100) / 100}) translate(${-ox} ${-oy})">${inner}</g>`;

  function wolf(s, mode) {
    const t = (s - 1) / 4, G = '#bcc1c9', GD = '#959ba6', W = '#fff', PK = '#f6b7c1';
    const hs = 1.14 - .14 * t, bs = .84 + .16 * t, drop = (1 - bs) * 88;
    // big bushy tail in the style of Eevee's: narrow at the hip, swelling into a large plume, white tip with a spiky starburst edge
    const tail = P('M18 -30 C22 -22 24 -16 26 -12 C52 -16 74 -34 82 -58 L90 -62 L86 -70 L95 -78 L88 -84 L94 -96 L84 -98 L86 -110 L74 -106 L70 -118 L62 -106 L52 -112 L50 -100 C42 -88 38 -70 36 -56 C34 -44 28 -36 18 -30Z', G)
      + P('M44.5 -86 L50 -79 L54 -89 L60 -81 L65 -91 L71 -82 L76 -92 L81 -83 L88 -84 L94 -96 L84 -98 L86 -110 L74 -106 L70 -118 L62 -106 L52 -112 L50 -100 C48 -96 46 -91 44.5 -86Z', W)
      + line('M58 -50 q7 -6 9 -15 M47 -40 q6 -4 9 -11 M68 -60 q4 -4 5 -9', CINK, 1.6);
    const back = `<g class="wag"><g transform="translate(12 2) rotate(14 22 -14)">${sized(tail, .9 + .26 * t, 22, -14)}</g></g>`;
    let body = mirror(E(-28, -16, 22, 17, G)) + P('M-32 -4 C-40 -40 -30 -86 0 -88 C30 -86 40 -40 32 -4Z', G);
    body += P('M-20 -84 C-24 -64 -18 -52 -12 -44 L-6 -52 L0 -40 L6 -52 L12 -44 C18 -52 24 -64 20 -84Z', W) + legs(G, W);
    let head = mirror(P('M-44 -136 C-50 -160 -48 -176 -40 -184 C-30 -176 -20 -164 -14 -150Z', G) + P('M-39 -146 C-43 -160 -42 -170 -38 -175 C-32 -169 -26 -160 -22 -152Z', PK, NS));
    head += P('M-54 -112 C-56 -142 -30 -156 0 -156 C30 -156 56 -142 54 -112 C60 -108 62 -100 56 -96 C58 -90 52 -84 44 -84 C30 -76 -30 -76 -44 -84 C-52 -84 -58 -90 -56 -96 C-62 -100 -60 -108 -54 -112Z', G);
    head += P('M-7 -156 Q0 -138 7 -156Z', GD, NS);
    head += P('M-42 -98 C-40 -112 -24 -116 -12 -108 C-6 -104 6 -104 12 -108 C24 -116 40 -112 42 -98 C44 -86 24 -80 0 -80 C-24 -80 -44 -86 -42 -98Z', W, NS);
    head += face(20, -108, mode) + pink(33, -95) + E(0, -99, 4.5, 3.2, CINK, NS) + line('M-6 -93 Q-3 -89.5 0 -93 Q3 -89.5 6 -93', CINK, 2);
    if (s === 5) head += crown(-150);
    return back + `<g transform="scale(${bs})">${body}</g>` + headGroup(head, drop, -118, hs) + (s === 5 ? sparkles() : '');
  }

  function dragon(s, mode) {
    const t = (s - 1) / 4, W = '#f8f4fa', BL = '#fde4ec', PK = '#f7c2cf', PD = '#ec9db2', HN = '#b08468';
    const hs = 1.14 - .14 * t, bs = .84 + .16 * t, drop = (1 - bs) * 88, ws = .45 + .55 * t;
    const wing = `<g class="flap"><g transform="translate(-20 -74) scale(${ws}) translate(20 74)">` + P('M-20 -74 C-40 -96 -66 -114 -84 -112 C-78 -102 -80 -92 -88 -86 C-76 -84 -66 -80 -62 -70 C-52 -72 -40 -70 -28 -60Z', PK) + line('M-82 -110 L-62 -72 M-82 -110 L-40 -66', PD, 2) + '</g></g>';
    // tail: spikes go in first so the tail covers their bases and they grow out of its top edge
    const spikes = [[40, -27, -6], [53, -29, 4], [64, -33, 18], [72, -41, 34]].map(([x, y, a]) => `<path d="M-7 4 L0 -13 L7 4Z" fill="${PK}" transform="translate(${x} ${y}) rotate(${a})"/>`).join('');
    const tail = spikes + P('M24 -12 C54 -8 76 -16 84 -38 C86 -46 80 -50 75 -45 C68 -30 50 -26 26 -30Z', W) + P('M79 -44 C74 -54 77 -64 84 -70 C91 -63 92 -54 86 -46Z', PK);
    let back = mirror(wing) + `<g class="wag">${sized(tail, .82 + .3 * t, 24, -21)}</g>`;
    let body = mirror(E(-28, -16, 22, 17, W)) + P('M-32 -4 C-40 -40 -30 -86 0 -88 C30 -86 40 -40 32 -4Z', W);
    body += E(0, -46, 20, 30, BL) + line('M-16 -60 Q0 -55 16 -60 M-19 -46 Q0 -41 19 -46 M-17 -32 Q0 -27 17 -32', PD, 1.6) + legs(W, null);
    const ant = s < 2 ? 'M-22 -150 L-26 -162' : 'M-24 -150 C-28 -166 -34 -174 -42 -182' + (s >= 3 ? ' M-31 -168 C-40 -170 -46 -166 -50 -160' : '') + (s >= 4 ? ' M-38 -178 C-36 -188 -30 -194 -24 -196' : '');
    let head = mirror(ctube(ant, HN, 4.5)) + mirror(P('M-48 -122 C-66 -132 -74 -122 -76 -112 C-64 -110 -56 -110 -50 -106Z', PK));
    head += P('M-50 -114 C-52 -144 -28 -156 0 -156 C28 -156 52 -144 50 -114 C50 -92 30 -80 0 -80 C-30 -80 -50 -92 -50 -114Z', W);
    if (s >= 2) head += P('M-7 -155 L0 -166 L7 -155Z', PK);
    head += E(0, -95, 19, 11, '#fdecf1', NS) + mirror(E(-6, -97, 1.8, 1.4, CINK, NS)) + face(20, -115, mode) + pink(34, -101) + line('M-5 -88 Q0 -85 5 -88', CINK, 2);
    if (s === 5) head += crown(-152);
    return back + `<g transform="scale(${bs})">${body}</g>` + headGroup(head, drop, -118, hs) + (s === 5 ? sparkles() : '');
  }

  function phoenix(s, mode) {
    const t = (s - 1) / 4, O = '#ff8f61', L = '#ffd59a', Y = '#ffe27a', D = '#f2694c', B = '#ffc65c';
    const ws = .5 + .5 * t;
    let back = '';
    if (s >= 4) back += ctube('M-92 -168 c-8 -7 5 -15 -2 -23 c-5 -7 7 -13 2 -20', D, 3.5) + ctube('M112 -112 c8 -7 -5 -15 2 -23 c5 -7 -7 -13 -2 -20', D, 3.5);
    // curly tail plumes trailing to the right, more of them as it grows
    const plumes = [['M14 -12 C36 -2 58 -8 64 -24 C68 -34 58 -40 52 -34 C48 -30 52 -24 56 -26', O, 6], ['M10 -6 C28 12 56 14 70 2 C78 -4 74 -14 66 -12', Y, 5], ['M8 -2 C24 22 62 28 86 14 C96 8 94 -6 84 -6 C78 -6 78 2 82 4', D, 5]];
    back += `<g class="wag">${sized(plumes.slice(0, s < 2 ? 1 : s < 4 ? 2 : 3).map(([d, c, w]) => ctube(d, c, w)).join(''), .85 + .3 * t, 12, -10)}</g>`;
    const wing = s < 3 ? P('M-46 -76 C-66 -72 -72 -52 -64 -38 C-56 -46 -50 -52 -44 -60Z', D)
      : `<g transform="translate(-40 -84) scale(${ws}) translate(40 84)">` + P('M-40 -82 C-66 -94 -90 -128 -86 -160 C-78 -146 -70 -142 -64 -144 C-66 -128 -60 -122 -52 -124 C-54 -110 -48 -102 -40 -98Z', D) + P('M-42 -88 C-60 -98 -74 -122 -74 -142 C-68 -134 -62 -132 -58 -134 C-58 -122 -54 -116 -48 -116 C-50 -106 -46 -98 -42 -94Z', Y, NS) + '</g>';
    back += mirror(`<g class="flap">${wing}</g>`);
    let body = mirror(E(-15, -4, 10, 5.5, B)) + E(0, -70, 52, 60, O) + E(0, -46, 34, 30, L);
    const crest = ['M0 -128 C-4 -150 12 -158 18 -148 C22 -140 13 -136 9 -140', 'M-9 -127 C-22 -144 -32 -138 -28 -130', 'M9 -127 C22 -148 36 -146 34 -134'];
    let head = (s === 5 ? E(0, -170, 24, 6, 'none', 'stroke="#f5c542" stroke-width="4"') : '') + crest.slice(0, Math.min(3, s)).map(d => ctube(d, O, 5.5)).join('');
    head += face(17, -88, mode) + pink(31, -76) + P('M-7 -80 L7 -80 L0 -70Z', B);
    return back + body + head + (s === 5 ? sparkles() : '');
  }

  /* lute hanging on the wall: the music player's button */
  function lute() {
    const wood = '#d08c4b';
    let s = E(0, -66, 4, 4, '#8d8d8d') + line('M0 -66 L-5 -58', CINK, 1.6);
    let l = `<rect x="-6" y="-92" width="12" height="62" rx="3" fill="#8a5a34"/>` + P('M-7 -90 L-15 -112 L-2 -115 L7 -90Z', '#6b4428') + [-104, -97].map(y => E(-12, y, 3, 2.4, '#f2d6a2')).join('');
    l += P('M0 34 C-36 34 -42 -2 -27 -21 C-19 -31 -9 -36 0 -36 C9 -36 19 -31 27 -21 C42 -2 36 34 0 34Z', wood);
    l += line('M-20 18 C-26 4 -24 -10 -16 -20 M20 18 C26 4 24 -10 16 -20', '#e5a868', 2);
    l += E(0, -6, 10, 10, '#4a2b1a') + E(0, -6, 13, 13, 'none', 'stroke="#d9a93c" stroke-width="2" stroke-dasharray="3 2"');
    l += `<rect x="-13" y="16" width="26" height="5" rx="2" fill="#6b4428"/>` + [-4, -1.3, 1.3, 4].map(x => line(`M${x} 18 L${x * .6} -92`, '#fbf1dc', .9)).join('');
    return s + `<g class="cink">${l}</g>`;
  }

  const DRAW = { dragon, wolf, phoenix };
  const ink = (inner, extra = '') => `<g class="ink" ${extra}>${inner}</g>`;
  function creature(sp, s, mode = 'open') { return `<g class="cink">${DRAW[sp](s, mode)}</g>`; }

  /* ---------------- EGG ---------------- */
  const EGG_D = 'M0 -100C29 -100 44 -56 44 -37C44 -13 25 0 0 0C-25 0 -44 -13 -44 -37C-44 -56 -29 -100 0 -100Z';
  function egg(sp, q) {
    const fill = { dragon: '#f8f4fa', wolf: '#c9cdd4', phoenix: '#ffb07a' }[sp];
    let s = P(EGG_D, fill);
    if (sp === 'dragon') s += [[-18, -60, 8, 6], [14, -34, 10, 7], [20, -74, 6, 5], [-12, -24, 6, 4], [-4, -86, 5, 4]].map(a => E(...a, '#f7c2cf', NS)).join('');
    if (sp === 'wolf') s += E(-6, -66, 15, 15, '#f4ecdc', NS) + E(1, -70, 13, 13, fill, NS) + E(8, -32, 8, 6.5, '#6f7a85', NS) + [[-2, -43], [6, -46], [14, -44]].map(([x, y]) => E(x, y, 3, 3.4, '#6f7a85', NS)).join('');
    if (sp === 'phoenix') s += P('M-2 -18 C-20 -30 -14 -50 0 -62 C-2 -48 8 -44 10 -54 C20 -40 16 -24 -2 -18Z', '#f26b3a', NS) + P('M0 -26 C-8 -32 -6 -42 0 -48 C2 -40 6 -38 6 -34 C8 -30 4 -26 0 -26Z', '#ffd166', NS);
    s += E(-19, -70, 6, 13, '#fff', NS + ' opacity=".7" transform="rotate(20 -19 -70)"');
    if (q > .35) s += line('M-8 -96 L-2 -86 L-10 -78 L-1 -70', CINK, 2.5);
    if (q > .7) s += line('M6 -97 L12 -88 L6 -80 L15 -72 L9 -64', CINK, 2.5);
    return `<g class="cink">${s}</g>`;
  }
  function nest() {
    let s = E(0, 0, 66, 15, '#b9803f') + E(0, -5, 58, 10, '#e2b26d');
    for (let i = 0; i < 9; i++) { const x = -48 + i * 12; s += line(`M${x} ${-2 + (i % 2) * 4} l8 ${i % 2 ? -3 : 3}`, '#a86f33', 2); }
    return ink(s);
  }

  /* ---------------- CHEST ---------------- */
  function chest(r) {
    let s = E(12, 3, 104, 10, '#3d2a1f', NS + ' opacity=".14"');
    let c = P('M-52 -92 L88 -92 L84 -150 Q18 -178 -48 -150Z', '#8b5530') + P('M-42 -100 L78 -100 L75 -142 Q18 -164 -40 -142Z', '#6e4024');
    c += P('M-70 -78 L-52 -92 L88 -92 L70 -78Z', '#4a2a17');
    const h = r > 0 ? 6 + 38 * Math.min(r, 1) : 0;
    if (h) {
      c += P(`M-68 -79 C-40 ${r1(-82 - h)} 50 ${r1(-86 - h)} 84 -91 L70 -78Z`, '#f2c14e');
      let seed = 11; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
      const n = Math.round(4 + 10 * Math.min(r, 1));
      for (let i = 0; i < n; i++) { const tt = rnd(), [x, y] = bez([-68, -79], [-40, -82 - h], [50, -86 - h], [84, -91], tt); c += E(x, y + 4 + rnd() * 6, 7, 3.4, '#ffd966', 'stroke-width="1.5"'); }
    }
    c += `<rect x="-70" y="-78" width="140" height="78" rx="6" fill="#a8683a"/>` + P('M70 -78 L88 -92 L88 -14 L70 0Z', '#7d4a28');
    c += line('M-66 -40 L66 -40', '#7d4a28', 2) + mirror(`<rect x="-54" y="-78" width="14" height="78" fill="#d9ad4f"/>`);
    c += `<rect x="-74" y="-86" width="148" height="11" rx="4" fill="#d9ad4f"/>` + `<rect x="-13" y="-68" width="26" height="28" rx="5" fill="#f2c14e"/>` + E(0, -58, 3.4, 4, INK, NS) + `<rect x="-1.5" y="-57" width="3" height="8" fill="${INK}" stroke="none"/>`;
    if (r > 1) { const n = Math.min(10, 2 + Math.round((r - 1) * 10)); for (let i = 0; i < n; i++) c += E(i % 2 ? 84 + i * 6 : -86 - i * 6, -4 - (i % 3) * 5, 8, 3.6, '#ffd966', 'stroke-width="1.5"'); }
    return s + ink(c);
  }

  /* ---------------- ROOM ---------------- */
  function skyMode(h) { return h >= 6 && h < 16 ? 'day' : h >= 16 && h < 19 ? 'dusk' : 'night'; }
  function room(mode) {
    const sky = { day: ['#a9d3f0', '#e6f3fb', '#9fc98a', '#fff3b0'], dusk: ['#f39a7b', '#fbd9ae', '#b9867a', '#ffd08a'], night: ['#1f2a55', '#3c4a80', '#33415a', '#f3f0d8'] }[mode];
    let s = `<defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${sky[0]}"/><stop offset="1" stop-color="${sky[1]}"/></linearGradient>
<radialGradient id="lglow"><stop offset="0" stop-color="#ffcf6b" stop-opacity="${mode === 'night' ? .55 : .3}"/><stop offset="1" stop-color="#ffcf6b" stop-opacity="0"/></radialGradient>
<clipPath id="winclip"><path d="M285 300L285 185A115 115 0 0 1 515 185L515 300Z"/></clipPath></defs>`;
    s += `<rect x="-500" y="-500" width="1800" height="1000" fill="var(--wall)"/>`;
    for (let i = 0, seed = 5; i < 40; i++) { seed = seed * 16807 % 2147483647; const x = seed % 800; seed = seed * 16807 % 2147483647; const y = seed % 330; s += E(x, y, 2.5, 1.2, 'var(--wallD)', NS); }
    s += E(120, 110, 150, 120, 'url(#lglow)', NS);
    // window
    let w = `<rect x="280" y="60" width="240" height="250" fill="url(#sky)"/>`;
    if (mode === 'night') { w += P('M470 96a24 24 0 1 0 18 38a20 20 0 1 1 -18 -38Z', sky[3], NS); for (let i = 0; i < 16; i++) w += E(295 + (i * 53) % 215, 80 + (i * 37) % 130, 1.6, 1.6, '#fff', NS); }
    else w += E(mode === 'day' ? 468 : 450, mode === 'day' ? 118 : 238, 22, 22, sky[3], NS + ' opacity=".95"') + E(mode === 'day' ? 468 : 450, mode === 'day' ? 118 : 238, 34, 34, sky[3], NS + ' opacity=".35"');
    if (mode !== 'night') w += ink(P('M318 150q0-14 16-14q6-12 22-8q14 0 14 14q12 0 12 10h-64q-8 0 0-2Z', '#fff') + P('M410 206q0-12 14-12q6-10 18-6q12 0 12 12q10 0 10 9h-56q-6 0 2-3Z', '#fff'));
    w += ink(P('M280 312L280 262Q320 232 370 254Q420 228 462 250Q494 238 520 254L520 312Z', sky[2]) + `<g transform="translate(372 246)"><rect x="-22" y="-26" width="44" height="26" fill="#cfc6bc"/><rect x="-30" y="-40" width="14" height="40" fill="#d8cfc4"/><rect x="16" y="-40" width="14" height="40" fill="#d8cfc4"/>${P('M-32 -40L-23 -54L-14 -40Z', '#9a5b4a')}${P('M14 -40L23 -54L32 -40Z', '#9a5b4a')}${line('M-23 -54 L-23 -64', INK, 2)}${P('M-23 -64 l10 3 l-10 3Z', '#c8473a')}<rect x="-5" y="-14" width="10" height="14" rx="5" fill="${mode === 'night' ? '#ffd66b' : '#6b4a33'}"/></g>`);
    for (let i = -6; i < 10; i++) w += line(`M${280 + i * 34} 312 L${280 + i * 34 + 250} 62 M${280 + i * 34} 62 L${280 + i * 34 + 250} 312`, mode === 'night' ? '#ffffff22' : '#6b4a3340', 1.6);
    s += `<g clip-path="url(#winclip)">${w}</g>`;
    s += line('M285 300L285 185A115 115 0 0 1 515 185L515 300Z', INK, 20) + line('M285 300L285 185A115 115 0 0 1 515 185L515 300Z', 'var(--beam)', 13);
    s += ink(`<rect x="394" y="72" width="12" height="228" fill="var(--beam)"/><rect x="291" y="180" width="218" height="11" fill="var(--beam)"/>`);
    // timber frame
    s += ink(`<rect x="-504" y="-4" width="1808" height="32" fill="var(--beam)"/><rect x="22" y="-500" width="26" height="844" fill="var(--beam)"/><rect x="752" y="-500" width="26" height="844" fill="var(--beam)"/><rect x="-504" y="-260" width="1808" height="26" fill="var(--beam)"/>` + P('M48 92L48 118L136 28L110 28Z', 'var(--beam)') + P('M752 92L752 118L664 28L690 28Z', 'var(--beam)'));
    // sill with candle and herb pot
    s += ink(`<rect x="268" y="298" width="264" height="16" rx="4" fill="var(--beam)"/>` + `<rect x="314" y="270" width="16" height="28" rx="3" fill="#f6ecd8"/>` + line('M322 270 l0 -6', INK, 2));
    s += `<g class="flame">${P('M322 262 C314 252 318 240 322 232 C326 240 330 252 322 262Z', '#ffb347', NS)}${P('M322 260 C318 254 320 248 322 244 C324 248 326 254 322 260Z', '#fff1a8', NS)}</g>`;
    s += ink(P('M470 280 C462 262 470 250 476 246 C478 258 476 268 474 280Z', '#8fbf75') + P('M478 280 C484 260 498 254 506 252 C500 264 492 274 482 282Z', '#8fbf75') + P('M462 298 L466 278 L490 278 L494 298Z', '#c8714a'));
    // lantern
    s += line('M120 28 L120 68', INK, 3) + ink(`<circle cx="120" cy="68" r="5" fill="none"/>` + P('M100 86 L120 70 L140 86Z', '#4a3a30') + `<rect x="103" y="86" width="34" height="44" rx="6" fill="#ffd98a"/>` + line('M114 86 L114 130 M126 86 L126 130', INK, 2) + `<rect x="98" y="128" width="44" height="9" rx="3" fill="#4a3a30"/>`);
    // table
    s += ink(P('M12 446 L12 472 Q14 488 32 488 L768 488 Q786 488 788 472 L788 446Z', 'var(--tableD)') + P('M70 340 L730 340 Q770 340 776 360 L790 440 Q792 458 770 458 L30 458 Q8 458 10 440 L24 360 Q30 340 70 340Z', 'var(--table)'));
    for (let i = 1; i < 6; i++) s += line(`M${70 + i * 110} 342 L${30 + i * 123} 456`, 'var(--tableL)', 2);
    s += `<rect x="-500" y="488" width="1800" height="400" fill="var(--floor)"/>`;
    // tankard with cider
    s += `<g transform="translate(104 424)">${E(6, 2, 40, 7, INK, NS + ' opacity=".14"')}${tube('M24 -50 C48 -50 48 -14 24 -14', '#8b5a34', 6)}${ink(`<rect x="-26" y="-62" width="52" height="62" rx="8" fill="#b7835a"/>` + `<rect x="-26" y="-52" width="52" height="7" fill="#d9ad4f"/><rect x="-26" y="-16" width="52" height="7" fill="#d9ad4f"/>` + P('M-30 -60 Q-32 -76 -18 -74 Q-12 -86 0 -78 Q12 -88 22 -76 Q34 -78 30 -60Z', '#fff6e0'))}<g class="steam">${line('M-8 -90 q-6 -8 0 -16 q6 -8 0 -16', '#ffffffaa', 3)}${line('M10 -92 q-6 -8 0 -16 q6 -8 0 -16', '#ffffffaa', 3)}</g></g>`;
    return s;
  }
  function poster(name, portrait) {
    return `<g transform="translate(212 158) rotate(-5)">${ink(`<rect x="-44" y="-62" width="88" height="118" rx="3" fill="#f7ecd2"/><rect x="-34" y="-36" width="68" height="58" rx="2" fill="#efe2c4"/>`)}${E(0, -56, 4, 4, '#8d8d8d')}<text x="0" y="-42" text-anchor="middle" font-family="'Pirata One',serif" font-size="16" fill="${INK}">Wanted</text><svg x="-34" y="-36" width="68" height="58" viewBox="${portrait[0]}">${portrait[1]}</svg><text x="0" y="40" text-anchor="middle" font-family="Nunito,sans-serif" font-weight="800" font-size="11" fill="${INK}">${portrait[2]}</text></g>`;
  }
  function sign(big, small) {
    return `<g transform="translate(646 130) rotate(4)">${line('M-24 -56 L0 -80 L24 -56', INK, 2)}${E(0, -80, 4, 4, '#8d8d8d')}${ink(`<rect x="-50" y="-56" width="100" height="112" rx="12" fill="#fffaf0"/>` + P('M-50 -32 L-50 -44 Q-50 -56 -38 -56 L38 -56 Q50 -56 50 -44 L50 -32Z', INK))}<text x="0" y="-39" text-anchor="middle" font-family="Nunito,sans-serif" font-weight="900" font-size="11" letter-spacing="1" fill="#fffaf0">NEXT STAGE</text><text x="0" y="16" text-anchor="middle" font-family="'Pirata One',serif" font-size="42" fill="${INK}">${big}</text><text x="0" y="40" text-anchor="middle" font-family="Nunito,sans-serif" font-weight="700" font-size="10.5" fill="#7a6656">${small}</text></g>`;
  }
  const PORTRAIT = { wolf: '-64 -192 128 116', dragon: '-70 -202 140 124', phoenix: '-64 -168 128 114' };

  window.Art = { creature, egg, nest, chest, lute, room, poster, sign, skyMode, PORTRAIT, star, INK };
})();
