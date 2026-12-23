// The world behind the game: camera, sky, weather, the lion, the clock and the hands.
// Landscapes live in art.js. All motion is a function of time, so game logic never waits on a frame.
window.Scene = (() => {
const PX = 2.4, TAU = Math.PI * 2;
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), lerp = (a, b, t) => a + (b - a) * t;
const smooth = t => t * t * (3 - 2 * t);
const fallEase = t => t < .5 ? 8 * t ** 4 : 1 - (-2 * t + 2) ** 4 / 2;

let cv, g, W, H, dpr, onDepth;
let depth = 0, vel = 0, move = null, mode = 'title', lionY = .5, clock = null, clockA = 0, clockShown = 1;
let threat = 0, threatNow = 0, bursts = [], bits = [], sprites = new Map(), last = 0, shake = 0, back = false;

/* sky: depth, top colour, bottom colour */
const SKY = [
  [0, '#8c9fe0', '#f6dbe6'], [700, '#8a80cc', '#ecb7cd'], [1300, '#40326c', '#b3658f'], [2000, '#2b2f63', '#6d7fb9'],
  [2600, '#8fbbe2', '#e4f1fa'], [3400, '#6496bb', '#a9d0d5'], [4000, '#123a46', '#2f7d70'], [4700, '#17203f', '#36235e'],
  [5400, '#0d0620', '#2c0e4e'], [6450, '#04010b', '#13061f'], [6720, '#2a2560', '#7c7fc4'], [7000, '#78c0ee', '#e2f6ea']
].map(s => [s[0], hex(s[1]), hex(s[2])]);
function hex(h) { return [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)); }
function sky(d, k) {
  let i = 0; while (i < SKY.length - 2 && d > SKY[i + 1][0]) i++;
  const a = SKY[i], b = SKY[i + 1], t = smooth(clamp((d - a[0]) / (b[0] - a[0])));
  return `rgb(${a[k].map((v, j) => Math.round(lerp(v, b[k][j], t))).join()})`;
}

/* weather per zone: [from, to, colour, drift down px/s, kind] */
const AIR = [[-1, 850, '#fff2f8', 26, 'petal'], [850, 2050, '#ffe08a', -9, 'glow'], [2050, 3500, '#ffffff', 62, 'snow'],
  [3500, 4800, '#8dffcf', -14, 'glow'], [4800, 6700, '#a56be8', -34, 'ash'], [6700, 9999, '#ffffff', 24, 'petal']];
const airAt = d => AIR.find(a => d >= a[0] && d < a[1]) || AIR[0];

function resize() {
  dpr = Math.min(2, devicePixelRatio || 1); W = innerWidth; H = innerHeight;
  cv.width = W * dpr; cv.height = H * dpr; sprites.clear();
  const n = Math.round(clamp(W * H / 15000, 30, 90));
  bits = Array.from({ length: n }, () => ({ x: Math.random() * W, y: Math.random() * H, z: .35 + Math.random() * .9, s: Math.random() * TAU }));
}

/* ---------- landscapes ---------- */
const scaleFor = it => it.w >= 1300 ? Math.max(.62, W / it.w * 1.04) : clamp(W / 1150, .5, 1.15);
function sprite(it) {
  let c = sprites.get(it); if (c) return c;
  const s = scaleFor(it), q = Math.min(dpr, 2); c = document.createElement('canvas');
  c.width = Math.ceil(it.w * s * q); c.height = Math.ceil(it.h * s * q); c.s = s;
  const x = c.getContext('2d'); x.scale(s * q, s * q); it.draw(x); sprites.set(it, c); return c;
}
let items = [];
function landscapes(ox, oy) {
  for (const it of items) {
    const s = scaleFor(it), y = H * lionY + (it.d - depth) * PX * it.p, h = it.h * s, w = it.w * s;
    if (y + h / 2 < -20 || y - h / 2 > H + 20) continue;
    const bob = calm || it.w >= 1300 ? 0 : Math.sin(last / 2600 + it.d) * 5 * it.p;
    g.drawImage(sprite(it), W / 2 + it.x * W / 2 - w / 2 + ox * it.p, y - h / 2 + bob + oy * it.p, w, h);
  }
}

/* ---------- shadow hands ---------- */
function hand(x0, y0, x1, y1, w, t, seed, alpha) {
  const dx = x1 - x0, dy = y1 - y0, L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L, N = 16, pts = [];
  for (let i = 0; i <= N; i++) {
    const u = i / N, o = Math.sin(u * 4.2 + t * 1.3 + seed) * L * .085 * Math.sin(u * Math.PI);
    pts.push([x0 + dx * u + nx * o, y0 + dy * u + ny * o]);
  }
  const [px, py] = pts[N - 1], [tx, ty] = pts[N], a = Math.atan2(ty - py, tx - px), open = .8 + .2 * Math.sin(t * 2 + seed * 3);
  for (const [grow, col] of [[4, `rgba(150,86,226,${.55 * alpha})`], [0, `rgba(9,3,20,${alpha})`]]) {
    g.strokeStyle = g.fillStyle = col; g.lineCap = g.lineJoin = 'round';
    // one tapered outline, so translucent joints never show
    g.beginPath();
    const edge = pts.map((p, i) => { const q = pts[Math.min(N, i + 1)], r = pts[Math.max(0, i - 1)], b = Math.atan2(q[1] - r[1], q[0] - r[0]) + Math.PI / 2, k = w * lerp(1.15, .42, i / N) + grow / 2; return [p[0] + Math.cos(b) * k, p[1] + Math.sin(b) * k, p[0] - Math.cos(b) * k, p[1] - Math.sin(b) * k]; });
    edge.forEach((e, i) => i ? g.lineTo(e[0], e[1]) : g.moveTo(e[0], e[1]));
    edge.reverse().forEach(e => g.lineTo(e[2], e[3])); g.closePath(); g.fill();
    const cx = tx + Math.cos(a) * w * .6, cy = ty + Math.sin(a) * w * .6;
    g.beginPath(); g.ellipse(cx, cy, w * .95 + grow / 2, w * .72 + grow / 2, a, 0, TAU); g.fill();
    [[-1.25, 1.25], [-.42, 2], [-.1, 2.25], [.2, 2.1], [.52, 1.7]].forEach(([f, len], i) => {
      const b = a + f * open, c = b + (i ? .28 : .5) * Math.sin(t * 1.7 + seed + i) + (i ? -f * .5 : .7);
      const k1 = w * len * .62, k2 = w * len * .72, sx = cx + Math.cos(b) * w * .55, sy = cy + Math.sin(b) * w * .45;
      const mx = sx + Math.cos(b) * k1, my = sy + Math.sin(b) * k1;
      g.lineWidth = w * .36 + grow; g.beginPath(); g.moveTo(sx, sy); g.lineTo(mx, my); g.stroke();
      g.lineWidth = w * .24 + grow; g.beginPath(); g.moveTo(mx, my); g.lineTo(mx + Math.cos(c) * k2, my + Math.sin(c) * k2); g.stroke();
    });
  }
}
function hands(t) {
  const lx = W / 2, ly = H * lionY, big = clamp(Math.min(W, H) / 800, .55, 1.2);
  const live = smooth(clamp((depth - 4750) / 500)) * smooth(clamp((6780 - depth) / 260));
  if (live > .01) for (let i = 0; i < 10; i++) {
    const side = i % 2 ? 1 : -1, u = i / 10, bx = W / 2 + side * W * (.16 + .4 * ((i * .37) % 1)), reach = H * (.28 + .3 * ((i * .61) % 1)) * live;
    hand(bx + side * 70, H + 40, bx - side * 30 + Math.sin(t * .6 + i) * 26, H - reach + Math.sin(t * .8 + i * 2) * 16, 17 * big * (.7 + u * .6), t, i * 1.9, live);
  }
  if (threatNow > .01) for (let i = 0; i < 12; i++) {
    const a = i / 12 * TAU + .2, R = Math.hypot(W, H) * .56, bx = lx + Math.cos(a) * R, by = H / 2 + Math.sin(a) * R;
    const gap = lerp(R * .8, 48, smooth(threatNow));
    hand(bx, by, lx + Math.cos(a) * gap, ly + Math.sin(a) * gap, 19 * big, t * 1.6, i * 2.3, clamp(threatNow * 3));
  }
}

/* ---------- the lion ---------- */
function lion(x, y, s, t, v, ghost) {
  const fall = clamp(Math.abs(v) / 1500), up = v >= 0 ? -1 : 1, scared = threatNow > .45, joy = bursts.some(b => b.p >= 85);
  g.save(); g.translate(x, y); g.scale(s * (1 - fall * .1), s * (1 + fall * .16));
  if (!calm) g.rotate(Math.sin(t * 1.4) * .07 * (1 - fall) + Math.sin(t * 26) * .025 * fall);
  if (ghost) g.globalAlpha = ghost;
  else { const r = g.createRadialGradient(0, 0, 8, 0, 0, 92); r.addColorStop(0, 'rgba(255,226,140,.55)'); r.addColorStop(1, 'rgba(255,226,140,0)'); g.fillStyle = r; g.beginPath(); g.arc(0, 0, 92, 0, TAU); g.fill(); }
  g.lineCap = g.lineJoin = 'round';
  const sway = k => Math.sin(t * (3 + fall * 13) + k) * (5 + fall * 5), lift = 26 + fall * 52;
  // scarf, behind
  for (const [k, col] of [[0, '#6b3fb4'], [1.3, '#9464dd']]) {
    g.strokeStyle = col; g.lineWidth = 8; g.beginPath(); g.moveTo(5, 12);
    g.bezierCurveTo(24, 10 + up * lift * .2, 26 + sway(k), up * lift * .7, 34 + k * 7 + sway(k + 1), 8 + up * lift); g.stroke();
  }
  // tail
  g.strokeStyle = '#d98e2b'; g.lineWidth = 5; g.beginPath(); g.moveTo(-9, 34);
  const tx = -38 + sway(2), ty = 30 + up * lift * .75; g.bezierCurveTo(-30, 42, -40, 26, tx, ty); g.stroke();
  g.fillStyle = '#a8561f'; g.beginPath(); g.ellipse(tx, ty - 4, 7, 10, .3, 0, TAU); g.fill();
  // body and paws
  const bg = g.createLinearGradient(0, 8, 0, 46); bg.addColorStop(0, '#ffd98a'); bg.addColorStop(1, '#e7a03c');
  g.fillStyle = bg; const paw = fall * 9;
  for (const q of [-1, 1]) {
    g.beginPath(); g.ellipse(q * (17 + paw * .5), 22 - paw, 6, 10, -q * (.7 + fall), 0, TAU); g.fill();
    g.beginPath(); g.ellipse(q * 8.5, 44 + Math.sin(t * 2 + q) * 1.5, 6.5, 8, q * .2, 0, TAU); g.fill();
  }
  g.beginPath(); g.ellipse(0, 28, 15.5, 18, 0, 0, TAU); g.fill();
  g.fillStyle = '#fff0cd'; g.beginPath(); g.ellipse(0, 31, 9, 12, 0, 0, TAU); g.fill();
  // mane: two rings of tufts
  for (const [n, r, len, col] of [[13, 23, 15, '#a8561f'], [12, 19, 13, '#dd8427']]) {
    g.fillStyle = col;
    for (let i = 0; i < n; i++) {
      const a = i / n * TAU + (n === 12 ? .2 : 0), l = len + Math.sin(t * 5 + i * 1.7) * 1.6 + fall * 7 * Math.max(0, up * Math.sin(a));
      g.save(); g.translate(0, -8); g.rotate(a); g.beginPath(); g.moveTo(r - 11, -8.5); g.quadraticCurveTo(r + 3, -8, r + l * .8, 1.5); g.quadraticCurveTo(r + 1, 8.5, r - 11, 8.5); g.fill(); g.restore();
    }
  }
  // ears, face
  for (const q of [-1, 1]) { g.fillStyle = '#f0b04c'; g.beginPath(); g.arc(q * 18, -26, 7.5, 0, TAU); g.fill(); g.fillStyle = '#ffd9c0'; g.beginPath(); g.arc(q * 18, -25, 4, 0, TAU); g.fill(); }
  const fg = g.createRadialGradient(-6, -16, 3, 0, -8, 25); fg.addColorStop(0, '#fff0c4'); fg.addColorStop(1, '#f8c25f');
  g.fillStyle = fg; g.beginPath(); g.ellipse(0, -8, 23, 21, 0, 0, TAU); g.fill();
  g.fillStyle = '#fff6df'; g.beginPath(); g.ellipse(0, -1, 10, 7, 0, 0, TAU); g.fill();
  g.fillStyle = 'rgba(255,130,120,.45)'; for (const q of [-1, 1]) { g.beginPath(); g.ellipse(q * 15, -2, 4, 2.6, 0, 0, TAU); g.fill(); }
  // eyes
  const blink = !joy && !scared && (t % 4.3) < .12;
  g.strokeStyle = g.fillStyle = '#2a1442'; g.lineWidth = 2.6;
  for (const q of [-1, 1]) {
    if (joy) { g.beginPath(); g.arc(q * 9, -8, 4.2, Math.PI * 1.1, Math.PI * 1.9); g.stroke(); }
    else if (blink) { g.beginPath(); g.moveTo(q * 9 - 4, -10); g.lineTo(q * 9 + 4, -10); g.stroke(); }
    else {
      g.beginPath(); g.ellipse(q * 9, -10, scared ? 5 : 4.2, scared ? 6.4 : 5.6, 0, 0, TAU); g.fill();
      g.fillStyle = '#b58bff'; g.beginPath(); g.ellipse(q * 9, -8, 2.6, 2.6, 0, 0, TAU); g.fill();
      g.fillStyle = '#fff'; g.beginPath(); g.arc(q * 9 - 1.4, -12.4, scared ? 1.3 : 1.9, 0, TAU); g.fill(); g.fillStyle = '#2a1442';
    }
  }
  g.beginPath(); g.moveTo(-3, -4); g.lineTo(3, -4); g.lineTo(0, -1); g.fill();
  g.lineWidth = 1.8; g.beginPath();
  if (scared || fall > .35) { g.ellipse(0, 3.6, 3, 3.8, 0, 0, TAU); g.fill(); }
  else { g.arc(-2.7, 0, 2.7, .1, Math.PI * .9); g.moveTo(5.4, 0); g.arc(2.7, 0, 2.7, .1, Math.PI * .9); g.stroke(); }
  // scarf wrap and crystal
  g.strokeStyle = '#8450cf'; g.lineWidth = 8; g.beginPath(); g.arc(0, 2, 16, .35, Math.PI - .35); g.stroke();
  g.fillStyle = '#c7f0ff'; g.beginPath(); g.moveTo(0, 15); g.lineTo(5, 21); g.lineTo(0, 30); g.lineTo(-5, 21); g.fill();
  g.fillStyle = '#7fc6ee'; g.beginPath(); g.moveTo(0, 15); g.lineTo(5, 21); g.lineTo(0, 30); g.fill();
  g.restore();
}

/* the timer is a clock face around the lion */
function dial(x, y, r) {
  if (clockA < .01) return;
  const f = clockShown, warn = f < .4, col = back ? '#e7ddff' : warn ? '#ff8fae' : '#ffe08a';
  g.save(); g.translate(x, y); g.globalAlpha = clockA; g.lineCap = 'round';
  g.fillStyle = 'rgba(28,16,48,.34)'; g.beginPath(); g.arc(0, 0, r + 15, 0, TAU); g.arc(0, 0, r - 13, 0, TAU, true); g.fill();
  g.strokeStyle = 'rgba(243,239,251,.75)'; g.lineWidth = 1.5; for (const q of [r + 15, r - 13]) { g.beginPath(); g.arc(0, 0, q, 0, TAU); g.stroke(); }
  for (let i = 0; i < 12; i++) {
    const a = i / 12 * TAU - Math.PI / 2, on = i / 12 < f; g.save(); g.rotate(a); g.translate(r + 1, 0);
    g.fillStyle = on ? col : 'rgba(243,239,251,.28)'; const k = i % 3 ? 4 : 7;
    g.beginPath(); g.moveTo(k + 1, 0); g.lineTo(0, k * .55); g.lineTo(-k - 1, 0); g.lineTo(0, -k * .55); g.fill(); g.restore();
  }
  g.strokeStyle = col; g.lineWidth = 4; g.beginPath(); g.arc(0, 0, r + 15, -Math.PI / 2, -Math.PI / 2 + TAU * f); g.stroke();
  const a = -Math.PI / 2 + TAU * f; g.fillStyle = col; g.beginPath(); g.arc(Math.cos(a) * (r + 15), Math.sin(a) * (r + 15), 6, 0, TAU); g.fill();
  g.restore();
}

function drawBursts(x, y, now) {
  bursts = bursts.filter(b => now - b.t0 < b.life);
  for (const b of bursts) {
    const t = (now - b.t0) / b.life, fade = 1 - t;
    g.save(); g.translate(x, y); g.globalCompositeOperation = 'lighter';
    if (b.p === 100) {
      const R = Math.hypot(W, H); g.rotate(now / 2600);
      for (let i = 0; i < 14; i++) {
        g.rotate(TAU / 14); const q = g.createLinearGradient(0, 0, R * .75, 0); q.addColorStop(0, `rgba(255,214,110,${.5 * fade})`); q.addColorStop(1, 'rgba(255,190,80,0)');
        g.fillStyle = q; g.beginPath(); g.moveTo(0, 0); g.lineTo(R, -R * .07); g.lineTo(R, R * .07); g.fill();
      }
    }
    g.strokeStyle = b.c; g.globalAlpha = fade;
    for (let i = 0; i < 1 + b.p / 34; i++) { const q = clamp(t * 1.5 - i * .1); if (!q) continue; g.lineWidth = 7 * (1 - q) + .5; g.beginPath(); g.arc(0, 0, 45 + q * (150 + b.p * 4), 0, TAU); g.stroke(); }
    g.fillStyle = b.c;
    for (const s of b.sparks) {
      const q = 1 - (1 - t) ** 3, r = 34 + s.v * q, X = Math.cos(s.a) * r, Y = Math.sin(s.a) * r - vel * .03 * q, k = s.k * fade;
      g.beginPath(); g.moveTo(X, Y - k * 2); g.lineTo(X + k * .7, Y); g.lineTo(X, Y + k * 2); g.lineTo(X - k * .7, Y); g.fill();
    }
    g.restore();
  }
}

function air(dt, t) {
  const [, , col, drift, kind] = airAt(depth); g.fillStyle = col; g.strokeStyle = col;
  const streak = Math.abs(vel) * PX;
  for (const b of bits) {
    b.y += (drift * b.z - vel * PX * b.z * .8) * dt; b.x += Math.sin(t * .8 + b.s) * 14 * b.z * dt;
    if (b.y < -60) { b.y = H + 50; b.x = Math.random() * W; } if (b.y > H + 60) { b.y = -50; b.x = Math.random() * W; }
    const r = b.z * (kind === 'snow' ? 3 : kind === 'glow' ? 2.6 : 4), pulse = kind === 'glow' ? .45 + .55 * Math.sin(t * 2 + b.s) ** 2 : .8;
    g.globalAlpha = pulse * .8;
    if (streak > 500 && !calm) { g.globalAlpha = .5; g.lineWidth = r * .7; g.beginPath(); g.moveTo(b.x, b.y); g.lineTo(b.x, b.y + Math.sign(vel) * Math.min(190, streak * .035 * b.z)); g.stroke(); }
    else if (kind === 'petal' || kind === 'ash') { g.beginPath(); g.ellipse(b.x, b.y, r, r * .45, t * b.z + b.s, 0, TAU); g.fill(); }
    else { if (kind === 'glow') { g.globalAlpha = pulse * .22; g.beginPath(); g.arc(b.x, b.y, r * 3.4, 0, TAU); g.fill(); g.globalAlpha = pulse; } g.beginPath(); g.arc(b.x, b.y, r, 0, TAU); g.fill(); }
  }
  g.globalAlpha = 1;
}

function frame(now) {
  const dt = clamp((now - last) / 1000, .001, .05); last = now; const t = now / 1000, was = depth;
  if (move) {
    const u = clamp((now - move.t0) / move.ms); depth = lerp(move.from, move.to, (back ? smooth : fallEase)(u));
    if (u >= 1) { if (move.ms > 1200 && !back) shake = 1; move = null; back = false; }
  }
  vel = lerp(vel, (depth - was) / dt, .4); if (!move && Math.abs(vel) < 1) vel = 0;
  onDepth(depth, vel >= 0);
  const k = 1 - Math.exp(-dt * 4);
  lionY = lerp(lionY, mode === 'title' ? .47 : H < 620 ? .22 : .33, k);
  clockA = lerp(clockA, clock === null && !back ? 0 : 1, k * 1.6);
  if (back) clockShown = (clockShown + dt * 1.9) % 1; else if (clock !== null) clockShown = clock;
  threatNow = lerp(threatNow, threat, 1 - Math.exp(-dt * 7)); shake *= Math.exp(-dt * 5);

  const rumble = calm ? 0 : Math.min(5, Math.abs(vel) / 500) + shake * 7;
  const ox = Math.sin(t * 61) * rumble, oy = Math.cos(t * 53) * rumble;
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  const s = g.createLinearGradient(0, 0, 0, H); s.addColorStop(0, sky(depth - 130, 1)); s.addColorStop(1, sky(depth + 130, 2)); g.fillStyle = s; g.fillRect(0, 0, W, H);
  landscapes(ox, oy);
  air(dt, t);
  const x = W / 2 + ox, y = H * lionY + oy + (calm ? 0 : Math.sin(t * 1.7) * 6 * (1 - clamp(Math.abs(vel) / 400)));
  const size = clamp(H / 760, .72, 1.25) * (mode === 'title' ? 1.25 : 1), r = 84 * size;
  drawBursts(x, y, now);
  hands(t);
  dial(x, y, r);
  if (!calm && Math.abs(vel) > 250) for (let i = 4; i; i--) lion(x + Math.sin(t * 9 + i) * 5, y - Math.sign(vel) * i * 24 * clamp(Math.abs(vel) / 900), size, t - i * .05, vel, .13);
  lion(x, y, size, t, vel);
  requestAnimationFrame(frame);
}

const go = (to, ms) => { move = { from: depth, to, ms: calm ? Math.min(ms, 500) : ms, t0: performance.now() }; };
return {
  init(canvas, cb) {
    cv = canvas; g = cv.getContext('2d'); onDepth = cb; items = [...window.Art.items].sort((a, b) => a.p - b.p);
    resize(); addEventListener('resize', resize); last = performance.now(); requestAnimationFrame(frame);
    // draw later scenery while idle, so the first fall doesn't stutter
    const queue = [...items].sort((a, b) => a.d - b.d), warm = () => { const it = queue.shift(); if (it) { sprite(it); setTimeout(warm, 60); } }; setTimeout(warm, 400);
  },
  mode(m) { mode = m; },
  timer(f) { clock = f; },
  threat(v) { threat = v; },
  dive(to, ms) { back = false; go(to, ms); },
  rewind(ms) { back = true; bursts = []; go(0, ms); },
  burst(p, c) {
    bursts.push({ p, c, t0: performance.now(), life: calm ? 500 : 1100 + p * 24, sparks: Array.from({ length: calm ? 0 : 10 + p * .7 | 0 }, () => ({ a: Math.random() * TAU, v: 90 + Math.random() * (120 + p * 3.4), k: 2 + Math.random() * 5 })) });
  }
};
})();
