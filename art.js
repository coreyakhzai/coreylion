// Original scenery for each place on the way down, painted with canvas paths.
// Every item is drawn once into a sprite by scene.js.
// d: depth in metres, x: -1..1 of half the screen width, p: parallax (small = far away).
(() => {
const TAU = Math.PI * 2;
function rng(s) {
  return () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}
const grad = (g, x0, y0, x1, y1, ...stops) => {
  const l = g.createLinearGradient(x0, y0, x1, y1);
  stops.forEach((c, i) => l.addColorStop(stops.length < 2 ? 0 : i / (stops.length - 1), c)); return l;
};
const poly = (g, pts, fill) => { g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.closePath(); g.fillStyle = fill; g.fill(); };
const line = (g, pts, stroke, w = 1) => { g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.strokeStyle = stroke; g.lineWidth = w; g.lineCap = g.lineJoin = 'round'; g.stroke(); };
const rect = (g, x, y, w, h, f) => { g.fillStyle = f; g.fillRect(x, y, w, h); };
const disc = (g, x, y, rx, ry, f) => { g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, TAU); g.fillStyle = f; g.fill(); };
function glow(g, x, y, r, rgb, a = .6) {
  const l = g.createRadialGradient(x, y, 0, x, y, r); l.addColorStop(0, `rgba(${rgb},${a})`); l.addColorStop(1, `rgba(${rgb},0)`);
  g.fillStyle = l; g.fillRect(x - r, y - r, r * 2, r * 2);
}

/* ---------- ground ---------- */
// Floating chunk of land: flat-ish top, faceted broken rock below.
function island(g, cx, top, w, deep, seed, c) {
  const r = rng(seed), n = Math.max(7, Math.round(w / 48)), up = [], low = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n, x = cx - w / 2 + w * t, env = Math.pow(Math.sin(Math.PI * t), .75);
    up.push([x, top + (i && i < n ? (r() - .5) * 7 : 5)]);
    low.push([x + (r() - .5) * 16 * env, top + 10 + deep * env * (.42 + .58 * r())]);
  }
  const shape = [...up, ...[...low].reverse()];
  poly(g, shape, grad(g, 0, top, 0, top + deep, c.rock[0], c.rock[1], c.rock[2]));
  g.save(); g.beginPath(); shape.forEach((p, i) => i ? g.lineTo(...p) : g.moveTo(...p)); g.closePath(); g.clip();
  for (let i = 0; i < n; i++) {
    const m = [(up[i][0] + low[i + 1][0]) / 2, top + deep * (.16 + .22 * r())];
    g.globalAlpha = .1 + r() * .16; poly(g, [up[i], up[i + 1], m], c.lit);
    g.globalAlpha = .1 + r() * .2; poly(g, [m, up[i + 1], low[i + 1]], '#0a0418');
    g.globalAlpha = .06 + r() * .1; poly(g, [up[i], m, low[i]], c.lit);
  }
  g.globalAlpha = 1; g.restore();
  // soil or snow lip hanging over the edge
  g.beginPath(); up.forEach((p, i) => i ? g.lineTo(p[0], p[1] - 4) : g.moveTo(p[0], p[1] - 2));
  for (let i = n; i >= 0; i--) { const x = up[i][0], y = up[i][1] + (i && i < n ? 8 + r() * 16 : 2); g.lineTo(x + w / n / 3, y - 6); g.lineTo(x, y); }
  g.closePath(); g.fillStyle = grad(g, 0, top - 6, 0, top + 24, c.top[0], c.top[1]); g.fill();
  line(g, up.map(p => [p[0], p[1] - 4]), c.rim, 2);
  // crumbs falling off underneath
  for (let i = 0; i < 6; i++) {
    const x = cx + (r() - .5) * w * .7, y = top + deep * (.86 + r() * .16), s = 3 + r() * 8;
    poly(g, [[x - s, y - s * .5], [x + s * .6, y - s * .8], [x + s, y + s * .3], [x - s * .2, y + s]], c.rock[1]);
  }
}
// A loose rock that fills its own box.
const rock = (d, x, w, h, seed, c) => ({ d, x, p: 1, w, h, draw: g => island(g, w / 2, h * .16, w * .9, h * .72, seed, c) });

/* ---------- buildings ---------- */
function windowLight(g, x, y, w, h, on, arched) {
  if (on) glow(g, x + w / 2, y + h / 2, h * 1.7, '255,206,120', .4);
  g.fillStyle = on ? '#ffdc8c' : '#4a4378'; g.beginPath();
  if (arched) { g.moveTo(x, y + h); g.lineTo(x, y + w / 2); g.arc(x + w / 2, y + w / 2, w / 2, Math.PI, 0); g.lineTo(x + w, y + h); } else g.rect(x, y, w, h);
  g.closePath(); g.fill();
}
function house(g, x, base, w, h, roof, r, c) {
  rect(g, x, base - h, w, h, grad(g, x, 0, x + w, 0, c.wall[0], c.wall[1]));
  const rh = w * (.55 + r() * .4), e = 5, top = base - h;
  poly(g, [[x - e, top + 2], [x + w * .5, top - rh], [x + w + e, top + 2]], roof[0]);
  poly(g, [[x + w * .5, top - rh], [x + w + e, top + 2], [x + w * .58, top + 2]], roof[1]);
  line(g, [[x - e, top + 2], [x + w * .5, top - rh]], c.rim, 1.4);
  if (r() > .5) rect(g, x + w * .68, top - rh * .82, 6, rh * .5, roof[1]);
  const cols = w > 40 ? 2 : 1, rows = Math.max(1, Math.floor(h / 30));
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++)
    windowLight(g, x + w * (i + .5) / cols - 4, base - h + 9 + j * 28, 8, 13, r() > .62, r() > .5);
}
function tower(g, cx, base, w, h, roofH, c, r) {
  const y = base - h;
  rect(g, cx - w / 2, y, w, h, grad(g, cx - w / 2, 0, cx + w / 2, 0, c.wall[0], c.wall[0], c.wall[1]));
  rect(g, cx - w / 2 - 4, y - 2, w + 8, 8, c.wall[0]); rect(g, cx - w / 2 - 4, y + 6, w + 8, 3, c.wall[1]);
  g.beginPath(); g.moveTo(cx - w / 2 - 6, y); g.quadraticCurveTo(cx - w * .16, y - roofH * .4, cx, y - roofH); g.quadraticCurveTo(cx + w * .16, y - roofH * .4, cx + w / 2 + 6, y);
  g.closePath(); g.fillStyle = grad(g, cx - w / 2, 0, cx + w / 2, 0, c.roof[0], c.roof[1]); g.fill();
  line(g, [[cx, y - roofH], [cx, y - roofH - 13]], c.roof[1], 2);
  poly(g, [[cx, y - roofH - 13], [cx + 13, y - roofH - 9], [cx, y - roofH - 5]], c.flag || '#f2c14e');
  for (let q = y + 20; q < base - 24; q += 38) windowLight(g, cx - 4, q, 8, 17, r() > .5, true);
  g.globalAlpha = .5; line(g, [[cx - w / 2 + 1, y + 8], [cx - w / 2 + 1, base]], c.rim, 1.6); g.globalAlpha = 1;
}
function clockTower(g, cx, base, c, r) {
  const w = 58, h = 236, y = base - h;
  tower(g, cx, base, w, h, 92, c, () => 0);
  rect(g, cx - w / 2 - 6, y + 10, w + 12, 66, grad(g, cx - 35, 0, cx + 35, 0, c.wall[0], c.wall[1]));
  rect(g, cx - w / 2 - 9, y + 74, w + 18, 5, c.roof[0]);
  disc(g, cx, y + 43, 26, 26, '#c69a3a'); disc(g, cx, y + 43, 22, 22, '#fffaf0');
  for (let i = 0; i < 12; i++) { const a = i / 12 * TAU, s = Math.sin(a), k = Math.cos(a); line(g, [[cx + s * 17, y + 43 - k * 17], [cx + s * 20, y + 43 - k * 20]], '#3a2766', i % 3 ? 1.2 : 2.4); }
  line(g, [[cx, y + 43], [cx - 9, y + 34]], '#3a2766', 3); line(g, [[cx, y + 43], [cx + 5, y + 27]], '#3a2766', 2);
}
function arch(g, x, base, w, h, th, col, rim, broken) {
  const r = w / 2, spring = base - h + r + th;
  g.beginPath(); g.moveTo(x - th, base); g.lineTo(x - th, spring); g.arc(x + r, spring, r + th, Math.PI, broken ? Math.PI * 1.62 : TAU);
  if (broken) { g.lineTo(x + r + Math.cos(Math.PI * 1.55) * r, spring + Math.sin(Math.PI * 1.55) * r); g.arc(x + r, spring, r, Math.PI * 1.55, Math.PI, true); g.lineTo(x, base); }
  else { g.lineTo(x + w + th, base); g.lineTo(x + w, base); g.lineTo(x + w, spring); g.arc(x + r, spring, r, 0, Math.PI, true); g.lineTo(x, base); }
  g.closePath(); g.fillStyle = col; g.fill();
  if (broken) poly(g, [[x + w, base], [x + w, base - h * .42], [x + w + th * .5, base - h * .5], [x + w + th, base - h * .36], [x + w + th, base]], col);
  g.beginPath(); g.moveTo(x - th, base); g.lineTo(x - th, spring); g.arc(x + r, spring, r + th, Math.PI, Math.PI * 1.5); g.strokeStyle = rim; g.lineWidth = 1.8; g.stroke();
  for (let y = spring + 18; y < base; y += 22) line(g, [[x - th, y], [x, y]], 'rgba(4,20,26,.4)', 1.4);
}

/* ---------- plants and crystals ---------- */
function pine(g, x, base, h, c, r, snow) {
  const w = h * .42; rect(g, x - h * .025, base - h * .16, h * .05, h * .17, c[1]);
  for (let i = 0; i < 5; i++) {
    const t = i / 5, y = base - h * .1 - t * h * .72, ww = w * (1 - t * .78) / 2, hh = h * .3, j = (r() - .5) * h * .03;
    poly(g, [[x - ww, y + j], [x, y - hh], [x + ww, y - j], [x + ww * .4, y - h * .02], [x, y + h * .02], [x - ww * .45, y - h * .02]], c[0]);
    poly(g, [[x, y - hh], [x + ww, y - j], [x + ww * .4, y - h * .02], [x + ww * .08, y]], c[1]);
    if (snow) poly(g, [[x - ww, y + j], [x, y - hh], [x + ww * .3, y - hh * .62], [x - ww * .1, y - hh * .5], [x - ww * .3, y - hh * .22]], snow);
  }
}
function bush(g, x, base, w, h, a, b, r) {
  for (let i = 0; i < 7; i++) { const t = i / 6; disc(g, x + w * t, base - h * (.3 + .5 * Math.sin(Math.PI * t)), w * .16, h * .45, i % 2 ? a : b); }
  for (let i = 0; i < 5; i++) disc(g, x + w * r(), base - h * (.6 + r() * .35), w * .06, h * .1, a);
}
function deadTree(g, x, y, len, ang, w, col, r, rim) {
  if (len < 9) return; const x2 = x + Math.cos(ang) * len, y2 = y + Math.sin(ang) * len;
  if (rim) line(g, [[x - 1.3, y], [x2 - 1.3, y2]], rim, w + 1); line(g, [[x, y], [x2, y2]], col, w);
  const n = r() > .7 ? 3 : 2; for (let i = 0; i < n; i++) deadTree(g, x2, y2, len * (.62 + r() * .18), ang + (i - (n - 1) / 2) * (.75 + r() * .3) + (r() - .5) * .3, w * .62, col, r, rim);
}
function crystal(g, x, base, h, w, lean) {
  const tx = x + lean, y = base - h;
  poly(g, [[x - w / 2, base], [tx - w / 2, y + h * .22], [tx, y], [tx + w * .1, base]], grad(g, 0, y, 0, base, '#f4fcff', '#8cc4ec'));
  poly(g, [[tx + w * .1, base], [tx, y], [tx + w / 2, y + h * .28], [x + w / 2, base]], grad(g, 0, y, 0, base, '#a5d3f3', '#4a7fc0'));
  line(g, [[tx - w / 2, y + h * .22], [tx, y], [tx + w * .1, base]], 'rgba(255,255,255,.85)', 1.4);
}
function vine(g, x, y, len, r, col) {
  const pts = []; for (let i = 0; i <= 8; i++) pts.push([x + Math.sin(i * .9 + x) * 5, y + len * i / 8]);
  line(g, pts, col, 2); pts.forEach(p => disc(g, p[0] + (r() - .5) * 9, p[1], 4, 2.6, col));
}
// Hazy distant ridge that melts into the sky at its foot.
function haze(g, w, h, rgb, seed, extra) {
  const r = rng(seed), f = grad(g, 0, h * .2, 0, h, `rgba(${rgb},.75)`, `rgba(${rgb},.5)`, `rgba(${rgb},0)`), pts = [[0, h]];
  for (let i = 0; i <= 22; i++) { const t = i / 22, e = Math.sin(Math.PI * t); pts.push([w * t, h * (.98 - e * (.36 + .18 * r()))]); }
  pts.push([w, h]); poly(g, pts, f); g.fillStyle = f; extra && extra(r, f);
}
const spire = (g, x, y, w, h, f) => { g.fillStyle = f; g.beginPath(); g.moveTo(x - w / 2, y); g.lineTo(x - w / 2, y - h * .6); g.lineTo(x, y - h); g.lineTo(x + w / 2, y - h * .6); g.lineTo(x + w / 2, y); g.fill(); };

/* ---------- palettes ---------- */
const CAP = { rock: ['#a48fc6', '#6f5a9e', '#43336f'], lit: '#ffe3ea', top: ['#a9c98f', '#6d9a78'], rim: '#fff3e6', wall: ['#fffaf6', '#c9bbe2'], roof: ['#7d74c4', '#524791'] };
const DUSK = { rock: ['#5a3a74', '#38234f', '#1d1233'], lit: '#ff9f9a', top: ['#4c6a5c', '#2a4144'], rim: '#ffb69c' };
const ICE = { rock: ['#7fa9d2', '#5079b0', '#2f4f86'], lit: '#ffffff', top: ['#ffffff', '#cfe6f7'], rim: '#ffffff' };
const TOMB = { rock: ['#2b6468', '#184047', '#0a2129'], lit: '#8fffd4', top: ['#4c9170', '#256055'], rim: '#a4f5cd' };
const DARK = { rock: ['#1d0d33', '#100620', '#07020f'], lit: '#9a5cff', top: ['#2a1447', '#160929'], rim: '#a56bff' };
const TEA = { rock: ['#a58ac0', '#6d5796', '#3f2f68'], lit: '#fff0f8', top: ['#a6dc7c', '#58a766'], rim: '#e9ffc4' };

/* ---------- the places ---------- */
const capital = [
  { d: 150, x: 0, p: .32, w: 1500, h: 420, draw(g) { haze(g, 1500, 420, '160,146,212', 3, (r, f) => { for (let i = 0; i < 24; i++) spire(g, 180 + r() * 1140, 330, 16 + r() * 26, 90 + r() * 190, f); }); } },
  { d: 130, x: 0, p: .6, w: 960, h: 760, draw(g) {
    const r = rng(11), cx = 480, base = 430, blue = ['#7d74c4', '#524791'], rose = ['#d98aa6', '#a55f8c'], slate = ['#6f8fc4', '#48639a'];
    // castle
    const C = { ...CAP, wall: ['#f3ecfa', '#b8a9d8'] };
    tower(g, cx - 104, base - 40, 34, 190, 96, C, r); tower(g, cx + 104, base - 40, 34, 178, 92, C, r);
    tower(g, cx - 52, base - 40, 42, 246, 112, C, r); tower(g, cx + 54, base - 40, 38, 226, 104, C, r); tower(g, cx, base - 40, 54, 292, 74, C, r);
    rect(g, cx - 128, base - 138, 256, 110, grad(g, cx - 128, 0, cx + 128, 0, '#fbf6fd', '#bfb0dc'));
    for (let i = 0; i < 16; i++) rect(g, cx - 128 + i * 16.4, base - 148, 9, 12, i > 8 ? '#cdbfe6' : '#fbf6fd');
    for (let i = 0; i < 7; i++) windowLight(g, cx - 106 + i * 34, base - 116, 10, 24, i % 3 !== 1, true);
    clockTower(g, cx + 262, base, CAP, r);
    // streets, back row to front row
    for (let row = 0; row < 3; row++) {
      let x = cx - 380 + row * 22; const end = cx + 372 - row * 22;
      while (x < end) { const w = 32 + r() * 28, h = 40 + r() * 34 - row * 8; house(g, x, base - 26 + row * 14, w, h, [blue, rose, slate][Math.floor(r() * 3)], r, CAP); x += w + 1 + r() * 7; }
      if (row < 2) rect(g, cx - 390, base - 26 + row * 14, 780, 14, 'rgba(214,190,226,.35)');
    }
    // city wall
    rect(g, cx - 408, base - 12, 816, 30, grad(g, 0, base - 12, 0, base + 18, '#fff9f3', '#cabce2'));
    for (let i = 0; i < 41; i++) rect(g, cx - 408 + i * 20, base - 20, 12, 9, '#fff9f3');
    island(g, cx, base + 18, 900, 290, 5, CAP);
  } },
  rock(330, -.84, 210, 170, 21, CAP), rock(520, .86, 150, 140, 22, CAP),
  { d: 620, x: -.62, p: .65, w: 420, h: 380, draw(g) { const r = rng(24); [[70, 44, 58], [118, 38, 82], [160, 50, 50], [292, 42, 64]].forEach(([x, w, h], i) => house(g, x, 178, w, h, i % 2 ? ['#d98aa6', '#a55f8c'] : ['#7d74c4', '#524791'], r, CAP)); tower(g, 248, 178, 32, 96, 58, CAP, r); island(g, 210, 178, 370, 170, 25, CAP); } }
];

const manor = [
  { d: 1080, x: 0, p: .34, w: 1500, h: 460, draw(g) { haze(g, 1500, 460, '74,46,102', 31, (r, f) => { for (let i = 0; i < 60; i++) { const x = 90 + r() * 1320, h = 80 + r() * 150, y = 330 + r() * 40; poly(g, [[x - h * .2, y], [x, y - h], [x + h * .2, y]], f); } }); } },
  { d: 1190, x: .18, p: .62, w: 900, h: 600, draw(g) {
    const r = rng(41), base = 300, W = ['#8a6f9e', '#4e3a6b'], R = ['#3d2c5e', '#23173d'];
    for (let i = 0; i < 26; i++) pine(g, 40 + i * 33, base + 4, 110 + r() * 110, ['#2b2f4c', '#191a34'], r);
    const wing = (x, w, h, rh) => {
      rect(g, x, base - h, w, h, grad(g, x, 0, x + w, 0, W[0], W[1]));
      poly(g, [[x - 8, base - h + 2], [x + 14, base - h - rh], [x + w - 14, base - h - rh], [x + w + 8, base - h + 2]], grad(g, 0, base - h - rh, 0, base - h, R[0], R[1]));
      line(g, [[x - 8, base - h + 2], [x + 14, base - h - rh], [x + w - 14, base - h - rh]], '#ffb69c', 1.8);
      for (let y = base - h + 14; y < base - 26; y += 40) for (let q = x + 14; q < x + w - 14; q += 27) windowLight(g, q, y, 11, 22, r() > .3, true);
      for (let q = x + 30; q < x + w - 24; q += 54) { poly(g, [[q - 11, base - h - rh * .28], [q, base - h - rh * .85], [q + 11, base - h - rh * .28]], '#5a4580'); windowLight(g, q - 4, base - h - rh * .5, 8, 11, r() > .4, true); }
    };
    wing(160, 230, 92, 44); wing(510, 230, 92, 44); wing(366, 168, 124, 58);
    [215, 338, 560, 688].forEach(x => { rect(g, x, base - 158, 13, 40, '#4e3a6b'); rect(g, x - 2, base - 161, 17, 5, '#8a6f9e'); });
    poly(g, [[404, base - 122], [450, base - 160], [496, base - 122]], '#8a6f9e'); disc(g, 450, base - 136, 8, 8, '#ffdc8c');
    glow(g, 450, base - 14, 70, '255,190,110', .55); windowLight(g, 437, base - 44, 26, 44, true, true);
    for (let i = 0; i < 9; i++) if (i !== 4) bush(g, 128 + i * 74, base + 5, 58, 24 + r() * 14, '#4b6d60', '#2e4b4a', r);
    island(g, 450, base + 4, 820, 250, 42, DUSK);
  } },
  { d: 1640, x: -.6, p: .66, w: 480, h: 430, draw(g) { const r = rng(51); for (let i = 0; i < 11; i++) pine(g, 60 + i * 36, 236, 100 + r() * 100, ['#34395a', '#1c1d3a'], r); [130, 330].forEach(x => { line(g, [[x, 236], [x, 186]], '#1a1030', 4); glow(g, x, 180, 44, '255,196,110', .7); disc(g, x, 180, 6, 8, '#ffe2a0'); }); island(g, 240, 236, 430, 180, 52, DUSK); } },
  rock(1330, -.86, 190, 170, 53, DUSK), rock(1880, .84, 230, 190, 54, DUSK)
];

const frost = [
  { d: 2420, x: 0, p: .34, w: 1500, h: 480, draw(g) { haze(g, 1500, 480, '116,156,206', 61, (r, f) => { for (let i = 0; i < 12; i++) { const x = 160 + r() * 1180, h = 160 + r() * 210, w = h * .5; poly(g, [[x - w, 400], [x - w * .2, 400 - h * .8], [x, 400 - h], [x + w * .3, 400 - h * .7], [x + w, 400]], f); g.globalAlpha = .5; poly(g, [[x, 400 - h], [x + w * .3, 400 - h * .7], [x + w * .05, 400 - h * .62], [x - w * .2, 400 - h * .8]], '#f4fbff'); g.globalAlpha = 1; } }); } },
  { d: 2560, x: -.28, p: .62, w: 860, h: 640, draw(g) {
    const r = rng(71), base = 330;
    for (let i = 0; i < 17; i++) pine(g, 60 + i * 46 + r() * 14, base + 2, 130 + r() * 130, ['#7fa3cf', '#5c82b8'], r, 'rgba(255,255,255,.6)');
    for (let i = 0; i < 10; i++) { const x = 70 + i * 80 + r() * 20; if (Math.abs(x - 470) > 90) pine(g, x, base + 8, 110 + r() * 120, ['#4470a6', '#2c5188'], r, 'rgba(255,255,255,.92)'); }
    glow(g, 470, base - 80, 170, '214,242,255', .75);
    [[418, 90, 28, -22], [530, 104, 30, 26], [442, 150, 36, -14], [502, 168, 38, 16], [472, 218, 46, 2], [394, 50, 20, -16], [556, 56, 22, 18]].forEach(a => crystal(g, a[0], base + 10, a[1], a[2], a[3]));
    for (let i = 0; i < 8; i++) disc(g, 70 + r() * 720, base + 8, 40 + r() * 40, 9, '#f3faff');
    island(g, 430, base + 8, 790, 260, 72, ICE);
    for (let i = 0; i < 22; i++) { const x = 110 + i * 29, l = 14 + r() * 42; poly(g, [[x - 4, base + 20], [x + 4, base + 20], [x, base + 20 + l]], 'rgba(232,247,255,.85)'); }
  } },
  { d: 3050, x: .62, p: .66, w: 480, h: 460, draw(g) { const r = rng(81); [80, 140, 330, 392].forEach(x => pine(g, x, 250, 120 + r() * 110, ['#4470a6', '#2c5188'], r, 'rgba(255,255,255,.92)')); [[206, 120, 30, -10], [262, 90, 26, 14], [234, 160, 36, 2]].forEach(a => crystal(g, a[0], 254, a[1], a[2], a[3])); island(g, 240, 252, 430, 180, 82, ICE); } },
  rock(2760, .85, 210, 180, 83, ICE), rock(3300, -.82, 240, 200, 84, ICE)
];

const sanctuary = [
  { d: 3820, x: 0, p: .34, w: 1500, h: 480, draw(g) { haze(g, 1500, 480, '34,98,104', 91, (r, f) => { for (let i = 0; i < 15; i++) { const x = 150 + r() * 1150, h = 130 + r() * 190; arch(g, x, 390, 46 + r() * 40, h, 14, f, 'rgba(150,240,210,.18)', r() > .5); } }); } },
  { d: 3960, x: .22, p: .62, w: 880, h: 660, draw(g) {
    const r = rng(101), base = 350, S = ['#4b8784', '#1d4a50'];
    [[70, 84, 190, 0], [664, 92, 210, 1], [196, 70, 140, 1], [780, 50, 120, 0]].forEach(([x, w, h, b]) => arch(g, x, base + 4, w, h, 20, grad(g, 0, base - h, 0, base, S[0], S[1]), '#a4f5cd', b));
    // the tomb
    glow(g, 440, base - 100, 240, '90,255,190', .42);
    poly(g, [[296, base - 70], [310, base - 218], [570, base - 218], [584, base - 70]], grad(g, 296, 0, 584, 0, '#5b9892', '#215157'));
    poly(g, [[284, base - 216], [440, base - 292], [596, base - 216]], '#3c7674'); line(g, [[284, base - 216], [440, base - 292], [596, base - 216]], '#a4f5cd', 2);
    [322, 368, 494, 540].forEach(x => { rect(g, x, base - 212, 20, 142, grad(g, x, 0, x + 20, 0, '#8cc7b8', '#2f676a')); rect(g, x - 4, base - 216, 28, 8, '#8cc7b8'); });
    poly(g, [[404, base - 70], [404, base - 160], [440, base - 192], [476, base - 160], [476, base - 70]], grad(g, 0, base - 192, 0, base - 70, '#04141a', '#2ff0a8')); glow(g, 440, base - 76, 100, '120,255,200', .75);
    for (let i = 0; i < 6; i++) rect(g, 372 - i * 15, base - 70 + i * 13, 136 + i * 30, 13, grad(g, 0, base - 70 + i * 13, 0, base - 57 + i * 13, '#94d8c0', '#2a5f61'));
    for (let i = 0; i < 12; i++) vine(g, 296 + r() * 288, base - 214, 30 + r() * 90, r, i % 2 ? '#3f9c70' : '#2a7659');
    for (let i = 0; i < 9; i++) { const x = 50 + i * 94; if (x < 270 || x > 590) bush(g, x, base + 10, 60, 22 + r() * 18, '#3f8f6d', '#23604f', r); }
    island(g, 440, base + 8, 810, 270, 102, TOMB);
    for (let i = 0; i < 14; i++) vine(g, 100 + r() * 680, base + 20, 40 + r() * 110, r, '#2f7d5e');
  } },
  { d: 4460, x: -.6, p: .66, w: 480, h: 440, draw(g) { const r = rng(111); arch(g, 90, 240, 80, 176, 20, grad(g, 0, 60, 0, 240, '#4b8784', '#1d4a50'), '#a4f5cd', true); arch(g, 270, 240, 92, 130, 20, grad(g, 0, 100, 0, 240, '#4b8784', '#1d4a50'), '#a4f5cd', false); glow(g, 316, 226, 70, '110,255,190', .5); [40, 200, 400].forEach(x => bush(g, x, 244, 54, 28, '#3f8f6d', '#23604f', r)); island(g, 240, 242, 430, 170, 112, TOMB); for (let i = 0; i < 9; i++) vine(g, 60 + r() * 360, 252, 30 + r() * 90, r, '#2f7d5e'); } },
  rock(4180, -.86, 220, 200, 113, TOMB), rock(4740, .84, 180, 170, 114, TOMB)
];

const shadow = [
  { d: 5250, x: .5, p: .6, w: 560, h: 560, draw(g) { const r = rng(121); deadTree(g, 190, 312, 84, -Math.PI / 2 - .1, 13, '#090312', r, 'rgba(165,107,255,.75)'); deadTree(g, 386, 312, 54, -Math.PI / 2 + .16, 8, '#090312', r, 'rgba(165,107,255,.65)'); island(g, 280, 310, 500, 210, 122, DARK); } },
  { d: 5800, x: -.56, p: .62, w: 460, h: 500, draw(g) { const r = rng(131); [[90, 190, 46, 14], [168, 250, 58, -18], [262, 150, 44, 22], [330, 96, 36, -8]].forEach(([x, h, w, l]) => { poly(g, [[x, 290], [x + l, 290 - h], [x + l + w * .6, 290 - h * .88], [x + w, 290]], grad(g, 0, 290 - h, 0, 290, '#241040', '#0b0418')); line(g, [[x, 290], [x + l, 290 - h], [x + l + w * .6, 290 - h * .88]], 'rgba(165,107,255,.85)', 2); }); island(g, 230, 288, 400, 180, 132, DARK); } },
  rock(5500, -.84, 170, 210, 133, DARK), rock(6150, .82, 210, 230, 134, DARK)
];

function chair(g, x, y, dir) {
  const c = '#ffffff', s = '#cfd3ee';
  [[-17, 0], [17, 0], [-11, -5], [11, -5]].forEach(([a, b]) => line(g, [[x + a, y + b], [x + a * .9, y - 34]], s, 3.4));
  disc(g, x, y - 35, 23, 7, c); disc(g, x, y - 37, 19, 5, '#c9a9ec');
  const bx = x + dir * 19; line(g, [[bx, y - 36], [bx + dir * 6, y - 88]], c, 4); line(g, [[bx - dir * 14, y - 38], [bx - dir * 7, y - 92]], c, 3);
  g.beginPath(); g.ellipse(bx, y - 88, 12, 15, dir * .15, 0, TAU); g.strokeStyle = c; g.lineWidth = 4; g.stroke();
}
function cup(g, x, y) { disc(g, x, y + 7, 13, 3.4, '#dcd9f2'); g.beginPath(); g.moveTo(x - 8, y - 4); g.quadraticCurveTo(x - 7, y + 7, x, y + 7); g.quadraticCurveTo(x + 7, y + 7, x + 8, y - 4); g.closePath(); g.fillStyle = '#fff'; g.fill(); disc(g, x, y - 4, 8, 2.4, '#b8743a'); g.beginPath(); g.arc(x + 10, y, 3.6, 0, TAU); g.strokeStyle = '#fff'; g.lineWidth = 2; g.stroke(); }

const tea = [
  { d: 7000, x: 0, p: .36, w: 1500, h: 460, draw(g) { g.translate(0, 60); haze(g, 1500, 400, '150,196,214', 141, (r, f) => { for (let i = 0; i < 7; i++) disc(g, 150 + i * 200, 330, 190 + r() * 60, 90 + r() * 70, f); }); } },
  { d: 7000, x: 0, p: 1, w: 1500, h: 1100, draw(g) {
    const r = rng(151), top = 660, hy = x => top + Math.pow((x - 750) / 750, 2) * 74; // ground height
    island(g, 750, top + 72, 1480, 330, 152, TEA);
    g.beginPath(); g.moveTo(8, hy(0) + 8); for (let x = 10; x <= 1490; x += 20) g.lineTo(x, hy(x)); g.lineTo(1490, top + 92); g.quadraticCurveTo(750, top + 150, 10, top + 92); g.closePath();
    g.fillStyle = grad(g, 0, top, 0, top + 130, '#c3ec8d', '#7cc56c', '#4d9a62'); g.fill();
    // parasol and table, left of the landing spot
    const px = 470, py = hy(470) + 16;
    disc(g, px, py + 2, 150, 13, 'rgba(38,96,72,.35)'); line(g, [[px, py], [px, py - 268]], '#f4f1ff', 6);
    const cy = py - 200, R = 168;
    for (let i = 0; i < 8; i++) { const a = -1 + i / 4, b = -1 + (i + 1) / 4, sx = t => px + Math.sin(t * Math.PI / 2) * R;
      g.beginPath(); g.moveTo(px, cy - 84); g.quadraticCurveTo(px + (sx(a) - px) * .75, cy - 70, sx(a), cy); g.quadraticCurveTo((sx(a) + sx(b)) / 2, cy + 17, sx(b), cy); g.quadraticCurveTo(px + (sx(b) - px) * .75, cy - 70, px, cy - 84); g.fillStyle = i % 2 ? '#d9c9f4' : '#ffffff'; g.fill(); }
    disc(g, px, cy - 86, 6, 6, '#f2c14e');
    line(g, [[px - 40, py - 2], [px, py - 28], [px + 40, py - 2]], '#d3d6ef', 5);
    disc(g, px, py - 58, 86, 17, '#c4c4e6'); disc(g, px, py - 63, 86, 17, '#ffffff'); disc(g, px, py - 64, 66, 11, '#f1ecfb');
    cup(g, px - 48, py - 71); cup(g, px + 46, py - 69);
    disc(g, px, py - 84, 17, 14, '#fff'); disc(g, px, py - 98, 6, 3, '#d9c9f4'); disc(g, px, py - 102, 2.6, 2.6, '#f2c14e'); line(g, [[px + 15, py - 84], [px + 27, py - 95]], '#fff', 5);
    chair(g, px - 128, py + 4, -1); chair(g, px + 128, py + 6, 1);
    // one more place, kept free on the right
    const qx = 1040, qy = hy(1040) + 20; disc(g, qx, qy + 2, 90, 10, 'rgba(38,96,72,.32)'); line(g, [[qx, qy], [qx, qy - 48]], '#d3d6ef', 6); disc(g, qx, qy - 50, 50, 11, '#c4c4e6'); disc(g, qx, qy - 54, 50, 11, '#fff'); cup(g, qx - 14, qy - 62);
    disc(g, qx + 20, qy - 58, 13, 4, '#d9c9f4'); poly(g, [[qx + 12, qy - 60], [qx + 29, qy - 60], [qx + 20, qy - 73]], '#ffb3c9'); chair(g, qx + 84, qy + 4, 1);
    // grass and flowers
    for (let i = 0; i < 420; i++) { const x = 24 + r() * 1450, y = hy(x) + r() * 78, l = 6 + r() * 11; line(g, [[x, y], [x + (r() - .5) * 8, y - l]], r() > .5 ? '#dcf5a2' : '#5fae63', 1.6); }
    for (let i = 0; i < 170; i++) { const x = 24 + r() * 1450, y = hy(x) + 4 + r() * 74, s = 2 + r() * 2.2, c = ['#ffffff', '#ffc2da', '#d5bbff', '#ffe58a'][Math.floor(r() * 4)]; for (let k = 0; k < 5; k++) disc(g, x + Math.cos(k * 1.257) * s, y + Math.sin(k * 1.257) * s * .7, s * .72, s * .6, c); disc(g, x, y, s * .5, s * .4, '#f2b93e'); }
  } }
];

window.Art = { items: [...capital, ...manor, ...frost, ...sanctuary, ...shadow, ...tea] };
})();
