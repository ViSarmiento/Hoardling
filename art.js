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
  function face(ex, ey, mode, k = 1) {
    if (mode === 'happy') return mirror(line(`M${-ex - 5 * k} ${ey + 1.5} Q${-ex} ${ey - 6 * k} ${-ex + 5 * k} ${ey + 1.5}`, CINK, 3));
    if (mode === 'sleep') return mirror(line(`M${-ex - 5 * k} ${ey} Q${-ex} ${ey + 4.5 * k} ${-ex + 5 * k} ${ey}`, CINK, 3));
    return `<g class="look"><g class="eyes">${mirror(E(-ex, ey, 5 * k, 6.2 * k, CINK, NS) + E(-ex + 1.6 * k, ey - 2.4 * k, 1.9 * k, 1.9 * k, '#fff', NS) + (k > 1 ? E(-ex - 1.8 * k, ey + 2.6 * k, .9 * k, .9 * k, '#fff', NS) : ''))}</g></g>`;
  }
  const crown = y => P(`M-13 ${y} L-14 ${y - 16} L-6 ${y - 8} L0 ${y - 20} L6 ${y - 8} L14 ${y - 16} L13 ${y}Z`, '#ffd25e') + E(0, y - 6, 2.6, 2.6, '#e8705f', NS);
  const sparkles = () => star(-92, -150, 1.1) + star(96, -176, .8) + star(-110, -60, .7) + star(122, -110, 1) + star(6, -214, .9);
  const headGroup = (inner, drop, cy, hs) => `<g transform="translate(0 ${r1(drop)}) translate(0 ${cy}) scale(${r1(hs * 100) / 100}) translate(0 ${-cy})"><g class="sway">${inner}</g></g>`;
  const legs = (col, paw) => mirror(`<rect x="-21" y="-46" width="16" height="46" rx="8" fill="${col}"/>` + (paw ? P('M-21 -11 L-5 -11 L-5 -6 Q-5 0 -13 0 Q-21 0 -21 -6Z', paw) : '') + line('M-15 -5 L-15 -1 M-11 -5 L-11 -1', CINK, 1.8));
  const sized = (inner, k, ox, oy) => `<g transform="translate(${ox} ${oy}) scale(${r1(k * 100) / 100}) translate(${-ox} ${-oy})">${inner}</g>`;

  // soft fur locks: a run of rounded points between two x positions at height y, pointing down
  const locks = (x0, x1, y, n, depth) => { let d = ''; const w = (x1 - x0) / n; for (let i = 0; i < n; i++) { const a = x0 + i * w; d += ` Q${r1(a + w * .15)} ${r1(y + depth)} ${r1(a + w * .5)} ${r1(y + depth * 1.15)} Q${r1(a + w * .85)} ${r1(y + depth)} ${r1(a + w)} ${r1(y)}`; } return d; };

  /* DIRE WOLF: silver fur, slate ears and forelegs, a soft white ruff, and a big sweeping tail with a pale curled tip */
  function wolf(s, mode) {
    const t = (s - 1) / 4, G = '#c3c8d0', GS = '#a7aeb9', D = '#6e747f', W = '#f6f8fa', WS = '#dfe5ec', PK = '#e9bcc6';
    const hs = 1.14 - .14 * t, bs = .84 + .16 * t, drop = (1 - bs) * 88;
    // the tail: one smooth crescent that rises from the hip and curls back toward the head
    const tail = P('M20 -22 C66 -18 98 -58 94 -108 C92 -140 70 -164 44 -166 C62 -150 72 -128 70 -104 C68 -76 50 -54 24 -44Z', G)
      + P('M56 -98 C56 -80 48 -64 36 -52 C52 -60 62 -78 64 -96 Q60 -104 56 -98Z', D, NS)
      + P('M94 -108 C92 -140 70 -164 44 -166 C62 -150 72 -128 70 -104 Q74 -96 78 -104 Q82 -94 86 -104 Q90 -96 94 -108Z', W)
      + P('M44 -166 C38 -172 32 -170 30 -164 C36 -166 40 -166 44 -166Z', W)
      + line('M80 -60 q6 -10 6 -22 M70 -48 q7 -6 9 -14 M84 -126 q-4 -12 -14 -20', CINK, 1.5);
    const back = `<g class="wag"><g transform="rotate(-4 22 -22)">${sized(tail, .74 + .36 * t, 22, -22)}</g></g>`;
    let body = mirror(E(-28, -16, 22, 17, G) + P('M-46 -14 C-48 -24 -42 -30 -34 -30 C-40 -22 -40 -14 -34 -6Z', GS, NS));
    body += P('M-32 -4 C-40 -40 -30 -86 0 -88 C30 -86 40 -40 32 -4Z', G) + P('M22 -70 C34 -50 36 -24 30 -6 L34 -4 C38 -40 32 -70 22 -82Z', GS, NS);
    // white ruff, bigger as it grows
    const rd = 10 + 6 * t;
    body += P(`M-${22 + 4 * t} -86 C-${26 + 4 * t} -70 -22 -58 -20 -${54 - rd}` + locks(-20, 20, -54 + rd, 4, 12) + ` C22 -58 ${26 + 4 * t} -70 ${22 + 4 * t} -86Z`, W);
    body += mirror(`<rect x="-21" y="-48" width="16" height="48" rx="8" fill="${D}"/>` + P('M-22 -12 L-4 -12 L-4 -6 Q-4 0 -13 0 Q-22 0 -22 -6Z', '#5a606b') + line('M-16 -5 L-16 -1 M-11 -5 L-11 -1', '#c3c8d0', 1.6));
    // dark ears, soft cheek fluff and a round face
    let head = mirror(P('M-46 -132 C-52 -160 -48 -180 -38 -194 C-26 -180 -16 -164 -12 -150Z', D) + P('M-40 -144 C-44 -162 -42 -176 -37 -184 C-30 -174 -24 -164 -21 -154Z', PK, NS));
    head += mirror(P('M-46 -106 C-60 -104 -66 -92 -62 -82 Q-58 -90 -54 -90 Q-56 -82 -50 -76 Q-46 -86 -40 -90Z', G));
    head += P('M-54 -114 C-56 -144 -30 -158 0 -158 C30 -158 56 -144 54 -114 C52 -92 30 -80 0 -80 C-30 -80 -52 -92 -54 -114Z', G);
    head += P('M34 -150 C48 -140 54 -126 52 -110 C50 -96 42 -88 30 -84 C44 -96 48 -116 34 -150Z', GS, NS);
    head += P('M-8 -158 Q0 -142 8 -158Z', '#9aa1ad', NS);
    head += P('M-40 -100 C-38 -112 -24 -116 -12 -108 C-6 -104 6 -104 12 -108 C24 -116 38 -112 40 -100 C42 -88 24 -82 0 -82 C-24 -82 -42 -88 -40 -100Z', W, NS) + E(0, -86, 18, 4, WS, NS);
    head += face(20, -110, mode) + pink(33, -96) + E(0, -100, 5, 3.4, '#3a3133', NS) + E(-1.4, -101.2, 1.4, .9, '#fff', NS) + line('M-6 -93 Q-3 -89.5 0 -93 Q3 -89.5 6 -93', CINK, 2);
    if (s >= 4) head += P('M0 -148 C-5 -144 -5 -137 0 -134 C-2 -138 -1 -143 3 -145Z', '#8fc6e8', NS);
    if (s === 5) head += crown(-152);
    return back + `<g transform="scale(${bs})">${body}</g>` + headGroup(head, drop, -118, hs) + (s === 5 ? sparkles() : '');
  }

  /* DRAGON: a chubby baby dragon after the sketch: big round head, rounded nubs, little fins, bat wings with bones, plated belly, spiked tail */
  function dragon(s, mode) {
    const t = (s - 1) / 4, W = '#faf6fb', WS = '#ebe2ef', BL = '#fde7ee', PK = '#f5b8c8', PD = '#e58aa9', HN = '#f2dcc0';
    const hs = 1.18 - .14 * t, bs = .8 + .2 * t, drop = (1 - bs) * 84, ws = .5 + .62 * t;
    const wing = `<g class="flap"><g transform="translate(-20 -70) scale(${r1(ws * 100) / 100}) translate(20 70)">`
      + P('M-20 -70 C-38 -94 -64 -112 -94 -118 C-90 -106 -90 -98 -94 -90 Q-82 -92 -78 -82 Q-68 -86 -62 -74 Q-52 -78 -46 -64 Q-36 -68 -26 -58Z', PK)
      + line('M-26 -74 L-92 -116 M-30 -72 L-78 -84 M-30 -70 L-62 -76 M-28 -66 L-46 -66', PD, 2.2) + P('M-94 -118 L-100 -126 L-90 -122Z', HN)
      + '</g></g>';
    const spikes = [[40, -26, -8], [53, -28, 4], [64, -32, 18], [73, -40, 32]].map(([x, y, a]) => `<path d="M-6 4 Q-4 -8 0 -12 Q4 -8 6 4Z" fill="${PK}" transform="translate(${x} ${y}) rotate(${a})"/>`).join('');
    const tail = spikes + P('M24 -10 C54 -6 76 -14 84 -36 C86 -44 80 -48 75 -43 C68 -30 50 -26 26 -30Z', W) + P('M79 -42 C72 -50 74 -60 84 -66 C94 -60 94 -50 86 -44Z', PK);
    const back = mirror(wing) + `<g class="wag">${sized(tail, .8 + .32 * t, 24, -20)}</g>`;
    // round little body: plated belly, stubby arms held in front, big feet
    let body = mirror(E(-26, -14, 20, 15, W)) + P('M-30 -4 C-38 -38 -28 -80 0 -82 C28 -80 38 -38 30 -4Z', W) + P('M20 -70 C32 -50 34 -24 28 -6 L32 -4 C36 -40 30 -66 20 -78Z', WS, NS);
    body += E(0, -42, 20, 28, BL) + line('M-15 -56 Q0 -51 15 -56 M-18 -44 Q0 -39 18 -44 M-17 -32 Q0 -27 17 -32 M-12 -21 Q0 -17 12 -21', PD, 1.6);
    body += mirror(P('M-26 -64 C-34 -58 -34 -46 -26 -44 C-22 -48 -18 -54 -18 -58Z', W) + E(-16, -6, 14, 8, W) + line('M-22 -3 L-22 1 M-16 -2 L-16 2 M-10 -3 L-10 1', CINK, 1.6));
    // head: nubs and fins go in first so the head covers their bases
    const nubs = [[0, -162, 0, 1.25], [-17, -158, -18, 1], [17, -158, 18, 1], [-32, -150, -38, .8], [32, -150, 38, .8]].slice(0, s < 2 ? 3 : 5)
      .map(([x, y, a, k]) => `<path d="M-7 6 Q-6 -10 0 -15 Q6 -10 7 6Z" fill="${PK}" transform="translate(${x} ${y}) rotate(${a}) scale(${r1(k * (.85 + .25 * t) * 100) / 100})"/>`).join('');
    let head = nubs + mirror(P('M-50 -122 C-66 -134 -78 -130 -84 -122 C-74 -120 -70 -114 -70 -106 C-64 -110 -58 -110 -52 -106Z', PK) + E(-42, -96, 18, 15, W));
    if (s >= 3) head += mirror(P(`M-24 -154 C-26 -${166 + 6 * t} -30 -${172 + 8 * t} -36 -${176 + 10 * t} C-30 -166 -22 -160 -16 -156Z`, HN));
    head += P('M-56 -114 C-58 -146 -32 -162 0 -162 C32 -162 58 -146 56 -114 C54 -90 32 -78 0 -78 C-32 -78 -54 -90 -56 -114Z', W);
    head += P('M36 -152 C52 -140 58 -126 56 -110 C54 -94 46 -86 32 -82 C46 -96 50 -118 36 -152Z', WS, NS);
    head += E(0, -94, 20, 11, '#fdeff3', NS) + mirror(E(-6, -96, 1.8, 1.4, CINK, NS)) + face(22, -116, mode, 1.3) + pink(38, -100) + line('M-6 -87 Q0 -83 6 -87', CINK, 2);
    if (s === 5) head += crown(-160);
    return back + `<g transform="scale(${bs})">${body}</g>` + headGroup(head, drop, -118, hs) + (s === 5 ? sparkles() : '');
  }

  /* PHOENIX: a round firebird chick: raised layered wings, three curled crest plumes, a chest fluff and curling tail tendrils */
  function phoenix(s, mode) {
    const t = (s - 1) / 4, R = '#f0563a', RS = '#d6452c', O = '#ff8a3d', Y = '#ffc84a', BEL = '#ffad57', BK = '#ffcf3d';
    let back = '';
    if (s >= 4) back += [[-96, -150, 1], [104, -96, -1]].map(([x, y, f]) => `<g transform="translate(${x} ${y}) scale(${f} 1)">${P('M0 0 C-10 -8 -8 -22 2 -26 C-2 -18 6 -14 8 -20 C14 -10 10 2 0 0Z', R)}${P('M1 -4 C-4 -8 -3 -15 2 -17 C1 -12 5 -10 6 -13 C8 -8 6 -3 1 -4Z', Y, NS)}</g>`).join('');
    // tendrils trail to the right and curl at the ends
    const tendril = (d, c, w) => ctube(d, c, w);
    const tails = [['M14 -10 C34 -2 56 -6 62 -22 C66 -32 56 -38 50 -32 C46 -28 50 -22 54 -24', O, 6], ['M10 -4 C28 14 56 16 70 4 C78 -2 74 -12 66 -10 C62 -9 62 -4 65 -3', Y, 5], ['M8 0 C24 24 62 30 86 16 C96 10 94 -4 84 -4 C78 -4 78 4 82 6', R, 5], ['M6 2 C14 30 46 44 74 40 C84 38 86 28 78 26', O, 4.5]];
    back += `<g class="wag">${sized(tails.slice(0, s < 2 ? 1 : s < 3 ? 2 : s < 5 ? 3 : 4).map(a => tendril(...a)).join(''), .85 + .3 * t, 12, -8)}</g>`;
    // wings: rows of plump feathers fanning up and out from the shoulder
    const fan = (rows) => rows.map(([col, angs, lens, w]) => angs.map((a, i) => { const L = lens[i], rad = a * Math.PI / 180, cx = -40 - Math.sin(rad) * L * .5, cy = -84 - Math.cos(rad) * L * .5; return E(cx, cy, w, L / 2, col, `transform="rotate(${-a} ${r1(cx)} ${r1(cy)})"`); }).join('')).join('');
    const wing = s < 3 ? fan([[R, [40, 62, 84], [34, 38, 30], 9], [O, [52, 74], [24, 22], 8]])
      : `<g transform="translate(-40 -84) scale(${r1((.6 + .4 * t) * 100) / 100}) translate(40 84)">` + fan([[R, [10, 30, 50, 70], [88, 96, 88, 70], 16], [O, [20, 42, 64], [64, 66, 52], 14], [Y, [30, 56], [40, 34], 12]]) + '</g>';
    back += mirror(`<g class="flap">${wing}</g>`);
    let body = mirror(E(-15, -4, 10, 5.5, BK)) + E(0, -70, 52, 60, R) + P('M36 -112 C54 -96 58 -66 48 -42 C42 -26 30 -16 18 -12 C38 -30 50 -62 36 -112Z', RS, NS) + E(0, -46, 34, 30, BEL);
    body += P('M-14 -82' + locks(-14, 14, -82, 3, 10) + ' C8 -90 -8 -90 -14 -82Z', Y);
    // plump crest feathers with curled tips
    const crest = [[0, -126, 0, 1.15, O], [-12, -124, -30, .9, R], [12, -124, 30, .9, R]].slice(0, s < 2 ? 1 : 3)
      .map(([x, y, a, k, c]) => `<g transform="translate(${x} ${y}) rotate(${a}) scale(${r1(k * (.8 + .3 * t) * 100) / 100})">${P('M0 4 C-10 -8 -8 -26 2 -34 C6 -28 8 -20 6 -12 C5 -4 3 0 0 4Z', c)}${line('M2 -34 C10 -38 14 -32 10 -28', CINK, 2.4)}</g>`).join('');
    let head = (s === 5 ? E(0, -172, 26, 6, 'none', 'stroke="#f5c542" stroke-width="4"') : '') + crest;
    head += face(17, -88, mode) + pink(31, -76) + P('M-8 -80 L8 -80 L0 -69Z', BK);
    return back + body + head + (s === 5 ? sparkles() : '');
  }

  /* lute hanging on the wall: the music player's button */
  function lute() {
    const W1 = '#d9934e', W2 = '#b8743a', W3 = '#8a5a34';
    let s = E(0, -66, 4, 4, '#8d8d8d') + line('M0 -66 L-5 -58', CINK, 1.6);
    // bent-back pegbox with pegs, then the neck
    let l = P('M-6 -90 L-17 -118 Q-12 -122 -4 -120 L7 -90Z', '#6b4428') + [-112, -104, -97].map((y, i) => E(-15 + i * 2.2, y, 3.2, 2.4, '#f2d6a2')).join('');
    l += `<rect x="-7" y="-92" width="14" height="64" rx="3" fill="${W3}"/>` + [-80, -68, -56, -44].map(y => line(`M-6 ${y} L6 ${y}`, '#e7c58f', 1.2)).join('');
    // round ribbed bowl
    const bowl = 'M0 36 C-38 36 -44 -2 -28 -22 C-20 -32 -10 -37 0 -37 C10 -37 20 -32 28 -22 C44 -2 38 36 0 36Z';
    l += P(bowl, W1);
    l += `<clipPath id="lbowl"><path d="${bowl}"/></clipPath><g clip-path="url(#lbowl)" stroke="none">` + [-30, -18, -6, 6, 18].map((x, i) => P(`M${x} 40 C${x - 4} 10 ${x - 2} -20 ${x + 4} -40 L${x + 10} -40 C${x + 6} -20 ${x + 6} 10 ${x + 10} 40Z`, i % 2 ? W2 : '#e8a865', 'opacity=".55"')).join('') + '</g>';
    // carved rosette, bridge, strings and a red ribbon
    l += E(0, -6, 12, 12, '#4a2b1a') + E(0, -6, 15, 15, 'none', 'stroke="#d9a93c" stroke-width="2.2"');
    l += `<g stroke="#d9a93c" stroke-width="1.2" fill="none">${[0, 45, 90, 135].map(a => `<path d="M0 -17 L0 5" transform="rotate(${a} 0 -6)"/>`).join('')}<circle cx="0" cy="-6" r="6"/></g>`;
    l += `<rect x="-13" y="16" width="26" height="5" rx="2" fill="#6b4428"/>` + [-4.5, -1.5, 1.5, 4.5].map(x => line(`M${x} 18 L${x * .6} -92`, '#fbf1dc', .9)).join('');
    l += P('M-7 -34 C-14 -30 -18 -22 -14 -12 L-10 -16 L-8 -10 C-10 -20 -7 -28 -2 -32Z', '#d9534a') + P('M7 -34 C14 -32 16 -26 14 -20 L11 -24 L8 -20 C10 -26 8 -30 2 -32Z', '#d9534a') + E(0, -33, 5, 4, '#c8473a');
    return s + `<g class="cink">${l}</g>`;
  }

  const DRAW = { dragon, wolf, phoenix };
  const ink = (inner, extra = '') => `<g class="ink" ${extra}>${inner}</g>`;
  function creature(sp, s, mode = 'open') { return `<g class="cink">${DRAW[sp](s, mode)}</g>`; }

  /* ---------------- EGG ---------------- */
  const EGG_D = 'M0 -100C29 -100 44 -56 44 -37C44 -13 25 0 0 0C-25 0 -44 -13 -44 -37C-44 -56 -29 -100 0 -100Z';
  function egg(sp, q) {
    const fill = { dragon: '#cdaef3', wolf: '#c3c8d0', phoenix: '#ff9a5c' }[sp];
    let s = P(EGG_D, fill);
    if (sp === 'dragon') s += [[-18, -60, 8, 6], [14, -34, 10, 7], [20, -74, 6, 5], [-12, -24, 6, 4], [-4, -86, 5, 4]].map(a => E(...a, '#f4a9dc', NS)).join('');
    if (sp === 'wolf') s += E(-6, -66, 15, 15, '#f4ecdc', NS) + E(1, -70, 13, 13, fill, NS) + E(8, -32, 8, 6.5, '#6e747f', NS) + [[-2, -43], [6, -46], [14, -44]].map(([x, y]) => E(x, y, 3, 3.4, '#6e747f', NS)).join('');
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
<radialGradient id="vig" cx="400" cy="260" r="560" gradientUnits="userSpaceOnUse"><stop offset=".62" stop-color="#3d2a1f" stop-opacity="0"/><stop offset="1" stop-color="#3d2a1f" stop-opacity=".28"/></radialGradient><clipPath id="winclip"><path d="M285 300L285 185A115 115 0 0 1 515 185L515 300Z"/></clipPath></defs>`;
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
    // bunting strung under the top beam
    { const pts = [], cols = ['#e0533b', '#e9a93a', '#5aa469', '#3f8fbf', '#d9668f']; let b = '';
      for (let i = 0; i <= 16; i++) { const x = 60 + i * 42.5, y = 30 + Math.sin(i / 16 * Math.PI) * 26 * (1 - Math.abs(Math.sin(i / 8 * Math.PI)) * .35); pts.push([x, y]); }
      b += line('M' + pts.map(p => p.map(r1).join(' ')).join(' L'), INK, 2);
      for (let i = 0; i < 16; i++) { const [x0, y0] = pts[i], [x1, y1] = pts[i + 1]; if (x0 > 268 && x1 < 532 && i % 2) continue; b += P(`M${r1(x0 + 4)} ${r1(y0 + 1)} L${r1(x1 - 4)} ${r1(y1 + 1)} L${r1((x0 + x1) / 2)} ${r1((y0 + y1) / 2 + 22)}Z`, cols[i % 5]); }
      s += ink(b, 'style="stroke-width:2px"'); }
    // drying herbs between the window and the sign
    s += line('M562 28 L562 60', INK, 2) + ink(P('M562 58 C548 70 546 96 552 112 C556 100 558 88 562 80 C566 88 568 100 572 112 C578 96 576 70 562 58Z', '#7fae67') + P('M556 66 C552 80 552 92 556 100 C558 90 560 80 562 72Z', '#9bc77f', NS) + `<rect x="555" y="56" width="14" height="8" rx="3" fill="#c8714a"/>`);
    // sill with candle and herb pot
    s += ink(`<rect x="268" y="298" width="264" height="16" rx="4" fill="var(--beam)"/>` + `<rect x="314" y="270" width="16" height="28" rx="3" fill="#f6ecd8"/>` + line('M322 270 l0 -6', INK, 2));
    s += `<g class="flame">${P('M322 262 C314 252 318 240 322 232 C326 240 330 252 322 262Z', '#ffb347', NS)}${P('M322 260 C318 254 320 248 322 244 C324 248 326 254 322 260Z', '#fff1a8', NS)}</g>`;
    s += ink(P('M470 280 C462 262 470 250 476 246 C478 258 476 268 474 280Z', '#8fbf75') + P('M478 280 C484 260 498 254 506 252 C500 264 492 274 482 282Z', '#8fbf75') + P('M462 298 L466 278 L490 278 L494 298Z', '#c8714a'));
    // lantern
    s += line('M120 28 L120 68', INK, 3) + ink(`<circle cx="120" cy="68" r="5" fill="none"/>` + P('M100 86 L120 70 L140 86Z', '#4a3a30') + `<rect x="103" y="86" width="34" height="44" rx="6" fill="#ffd98a"/>` + line('M114 86 L114 130 M126 86 L126 130', INK, 2) + `<rect x="98" y="128" width="44" height="9" rx="3" fill="#4a3a30"/>`);
    // a little shelf under the lantern: potions and books
    s += ink(`<rect x="52" y="262" width="112" height="9" rx="3" fill="var(--beam)"/>` + P('M60 271 L66 284 L72 271Z', 'var(--beam)') + P('M144 271 L150 284 L156 271Z', 'var(--beam)'));
    s += ink(`<rect x="62" y="226" width="12" height="36" rx="2" fill="#c8473a"/><rect x="74" y="232" width="10" height="30" rx="2" fill="#3f8fbf"/><rect x="84" y="222" width="12" height="40" rx="2" fill="#5aa469" transform="rotate(8 90 262)"/>`
      + P('M118 262 C104 262 102 246 112 240 L112 230 L124 230 L124 240 C134 246 132 262 118 262Z', '#9fd3c7') + `<rect x="110" y="224" width="16" height="7" rx="2" fill="#b7835a"/>`
      + P('M146 262 C138 262 136 252 141 248 L141 238 L151 238 L151 248 C156 252 154 262 146 262Z', '#d9a6e8') + `<rect x="139" y="233" width="14" height="6" rx="2" fill="#b7835a"/>`);
    s += P('M106 252 C108 246 128 246 130 252 C128 258 108 258 106 252Z', '#c7f0e6', NS + ' opacity=".7"') + E(146, 254, 5, 3, '#f2d2fb', NS + ' opacity=".7"');
    // table
    s += ink(P('M12 446 L12 472 Q14 488 32 488 L768 488 Q786 488 788 472 L788 446Z', 'var(--tableD)') + P('M70 340 L730 340 Q770 340 776 360 L790 440 Q792 458 770 458 L30 458 Q8 458 10 440 L24 360 Q30 340 70 340Z', 'var(--table)'));
    for (let i = 1; i < 6; i++) s += line(`M${70 + i * 110} 342 L${30 + i * 123} 456`, 'var(--tableL)', 2);
    s += `<rect x="-500" y="488" width="1800" height="400" fill="var(--floor)"/>`;
    for (let i = -6; i < 16; i++) s += line(`M${i * 62} 488 L${i * 62 - 30} 900`, 'var(--wallD)', 2);
    s += ink(P('M150 496 L650 496 Q664 496 668 506 L690 560 L110 560 L132 506 Q136 496 150 496Z', '#b9533f') + P('M168 506 L632 506 L650 548 L150 548Z', 'none', 'stroke="#e9a93a" stroke-width="2.5" stroke-dasharray="7 5"'));
    s += `<rect x="-500" y="-500" width="1800" height="1400" fill="url(#vig)" pointer-events="none"/>`;
    // tankard with cider
    s += `<g transform="translate(104 424)">${E(6, 2, 40, 7, INK, NS + ' opacity=".14"')}${tube('M24 -50 C48 -50 48 -14 24 -14', '#8b5a34', 6)}${ink(`<rect x="-26" y="-62" width="52" height="62" rx="8" fill="#b7835a"/>` + `<rect x="-26" y="-52" width="52" height="7" fill="#d9ad4f"/><rect x="-26" y="-16" width="52" height="7" fill="#d9ad4f"/>` + P('M-30 -60 Q-32 -76 -18 -74 Q-12 -86 0 -78 Q12 -88 22 -76 Q34 -78 30 -60Z', '#fff6e0'))}<g class="steam">${line('M-8 -90 q-6 -8 0 -16 q6 -8 0 -16', '#ffffffaa', 3)}${line('M10 -92 q-6 -8 0 -16 q6 -8 0 -16', '#ffffffaa', 3)}</g></g>`;
    return s;
  }
  function poster(name, portrait) {
    return `<g transform="translate(66 222) rotate(-5)">${ink(`<rect x="-44" y="-62" width="88" height="118" rx="3" fill="#f7ecd2"/><rect x="-34" y="-36" width="68" height="58" rx="2" fill="#efe2c4"/>`)}${E(0, -56, 4, 4, '#8d8d8d')}<text x="0" y="-42" text-anchor="middle" font-family="'Pirata One',serif" font-size="16" fill="${INK}">Wanted</text><svg x="-34" y="-36" width="68" height="58" viewBox="${portrait[0]}">${portrait[1]}</svg><text x="0" y="40" text-anchor="middle" font-family="Nunito,sans-serif" font-weight="800" font-size="11" fill="${INK}">${portrait[2]}</text></g>`;
  }
  function sign(big, small) {
    return `<g transform="translate(616 252) rotate(3)">${line('M-24 -56 L0 -80 L24 -56', INK, 2)}${E(0, -80, 4, 4, '#8d8d8d')}${ink(`<rect x="-50" y="-56" width="100" height="112" rx="12" fill="#fffaf0"/>` + P('M-50 -32 L-50 -44 Q-50 -56 -38 -56 L38 -56 Q50 -56 50 -44 L50 -32Z', INK))}<text x="0" y="-39" text-anchor="middle" font-family="Nunito,sans-serif" font-weight="900" font-size="11" letter-spacing="1" fill="#fffaf0">NEXT STAGE</text><text x="0" y="16" text-anchor="middle" font-family="'Pirata One',serif" font-size="42" fill="${INK}">${big}</text><text x="0" y="40" text-anchor="middle" font-family="Nunito,sans-serif" font-weight="700" font-size="10.5" fill="#7a6656">${small}</text></g>`;
  }
  const PORTRAIT = { wolf: '-64 -192 128 116', dragon: '-70 -202 140 124', phoenix: '-64 -168 128 114' };

  /* ---------------- 3D renders (Blender) ----------------
     Each picture was rendered on a fixed grid of 90 drawing units per Blender metre, so it drops into the
     same spot the hand-drawn art used: feet on y = 0, centred on x = 0. */
  const A = 'art3d/';
  const img = (f, x, y, w, h, extra = '') => `<image href="${A}${f}.webp" x="${x}" y="${y}" width="${w}" height="${h}" ${extra}/>`;
  const FRAME = { wolf: [-165, 290], dragon: [-135, 270], phoenix: [-135, 270] };
  // creatures are built from separately rendered parts (see art3d/parts.js) so they can still move:
  // tail wags, wings flap, the head sways, the eyes follow you and blink
  const ORDER = { wolf: ['tail', 'body', 'H'], dragon: ['wingL', 'wingR', 'tail', 'body', 'H'], phoenix: ['tail', 'wingL', 'wingR', 'body', 'H'] };
  const ANIM = { tail: 'wag', wingL: 'flap', wingR: 'flapR' };
  const PIV = { tail: 'tail', wingL: 'wingL', wingR: 'wingR', head: 'neck', crest: 'neck' };
  function part(sp, s, m, n, cls) {
    const b = m.parts[n]; if (!b) return '';
    const pv = m.piv[PIV[n] || ''], o = pv ? ` style="transform-origin:${r1((pv[0] - b[0]) / b[2] * 100)}% ${r1((pv[1] - b[1]) / b[3] * 100)}%"` : '';
    const im = img(`${sp}-${s}-${n}`, b[0], b[1], b[2], b[3]);
    return cls ? `<g class="${cls}"${o}>${im}</g>` : im;
  }
  function creature3d(sp, s, mode = 'open') {
    const m = window.ART3D && ART3D[sp] && ART3D[sp][s];
    if (!m) { const [x0, w] = FRAME[sp]; return `<g class="c3d">${img(`${sp}-${s}-${mode}`, x0, -244, w, 254)}${s === 5 ? sparkles() : ''}</g>`; }
    const eyes = mode === 'open' ? `<g class="look"><g class="eyes">${part(sp, s, m, 'eyes')}</g></g>` : part(sp, s, m, 'eyes' + (mode === 'happy' ? 'Happy' : 'Sleep'));
    let out = '';
    for (const n of ORDER[sp]) {
      if (n === 'H') {
        const head = (m.parts.head ? part(sp, s, m, 'head') : '') + (m.parts.crest ? part(sp, s, m, 'crest', 'sway') : '');
        // the phoenix's face is on its body, so only its crest sways
        out += sp === 'phoenix' ? head + eyes : `<g class="sway" style="transform-origin:${headOrigin(m)}">${head}${eyes}</g>`;
      } else out += part(sp, s, m, n, ANIM[n]);
    }
    return `<g class="c3d">${out}${s === 5 ? sparkles() : ''}</g>`;
  }
  function headOrigin(m) { const b = m.parts.head, pv = m.piv.neck; return b && pv ? `${r1((pv[0] - b[0]) / b[2] * 100)}% ${r1((pv[1] - b[1]) / b[3] * 100)}%` : '50% 100%'; }
  function egg3d(sp, q) {
    let s = img(`egg-${sp}`, -60, -110, 120, 120);
    if (q > .35) s += line('M-8 -96 L-2 -86 L-10 -78 L-1 -70', CINK, 2.5);
    if (q > .7) s += line('M6 -97 L12 -88 L6 -80 L15 -72 L9 -64', CINK, 2.5);
    return s;
  }
  const nest3d = () => img('nest', -80, -45, 160, 90);
  const chest3d = r => img(`chest-${r <= 0 ? 0 : r < .34 ? 1 : r < .67 ? 2 : r < 1 ? 3 : 4}`, -100, -165, 210, 185);
  const lute3d = () => `<ellipse cx="0" cy="2" rx="52" ry="7" fill="#2a1608" opacity=".28"/>` + img('lute', -60, -205, 120, 210);
  const room3d = mode => img(`room-${mode}`, -200, -300, 1200, 1000, 'preserveAspectRatio="none"');
  // preload every picture for a species, so mood changes never flash
  function preload(sp) {
    if (preload[sp] || !window.ART3D || !ART3D[sp]) return; preload[sp] = [];
    for (let s = 1; s <= 5; s++) for (const n of Object.keys(ART3D[sp][s].parts)) { const i = new Image(); i.src = `${A}${sp}-${s}-${n}.webp`; preload[sp].push(i); }
  }
  const PORTRAIT3D = { wolf: '-95 -236 190 160', dragon: '-95 -225 190 160', phoenix: '-95 -236 190 160' };
  const BOX = { wolf: '-170 -250 300 262', dragon: '-145 -250 290 262', phoenix: '-145 -250 290 262' };

  window.Art = { creature: creature3d, egg: egg3d, nest: nest3d, chest: chest3d, lute: lute3d, room: room3d, poster, sign, skyMode, PORTRAIT: PORTRAIT3D, BOX, preload, star, INK, flat: { creature, egg, nest, chest, lute, room } };
})();
