(() => {
const $ = id => document.getElementById(id);
const SECONDS = 25;
const TIERS = {
  10:  { name: 'Passerby',            was: 'Plankton',          c: '#d8d2e8', e: '⚪', line: 'Any stranger in the capital could have said that.' },
  15:  { name: "Jester's Guess",      was: 'Too Clever',        c: '#ff9ec4', e: '🎭', worth: -15, line: 'A trap! The jester throws you back up.' },
  30:  { name: 'Manor Guest',         was: 'Schooler',          c: '#9fd0ff', e: '🔵', line: "You've clearly been around the house." },
  60:  { name: 'Spirit Pact',         was: 'Rare',              c: '#8ff0c4', e: '🟢', line: 'That takes a real bond.' },
  85:  { name: "Witch's Secret",      was: 'Deep Cut',          c: '#c9a0ff', e: '🟣', line: "You weren't supposed to know that." },
  100: { name: 'One in a Coreylion',  was: 'One in a Krillion', c: '#ffd25e', e: '🦁', line: 'Nobody knows that. How do you know that?' }
};
const worth = p => TIERS[p]?.worth ?? p;
const ZONES = [[0,'The capital'],[900,'The manor'],[2200,'The frozen forest'],[3600,'The sanctuary'],[4900,"The witch's shadow"],[6750,'The tea party']];
const VERDICTS = [[0,"You've met Corey, probably. Try again from the start."],[900,'You know Corey well enough to be invited in.'],[2200,"You've walked a fair way with Corey."],
  [3600,'You know things about Corey that most people never ask.'],[4900,'You know Corey a little too well.'],[6750,'You reached the tea party. Corey should be worried.']];
const zoneAt = d => ZONES.filter(z => d >= z[0]).pop();

/* questions: an unpublished draft from edit.html wins on this browser only */
let data = window.COREYLION, draft = false;
try { const d = JSON.parse(localStorage.getItem('coreylion-draft')); const ready = (d?.questions || []).filter(q => q.ask?.trim() && Object.values(q.answers || {}).some(l => l.length)); if (ready.length) { data = { ...d, questions: ready }; draft = true; } } catch {}
if (draft || data.sample) {
  $('note').hidden = false;
  $('note').innerHTML = draft ? 'Playing your unpublished draft. <a href="edit.html">Edit it</a>'
    : "These are sample answers, not Corey's real ones yet.";
}

/* every question, in the same order for everyone on the same day */
function todays() {
  const n = new Date(); let s = n.getFullYear() * 10000 + (n.getMonth() + 1) * 100 + n.getDate();
  const rnd = () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const a = [...data.questions];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

/* small synth, no audio files */
let ac, muted = localStorage.getItem('coreylion-muted') === '1';
function tone(f, len, { type = 'sine', to = f, vol = .12, at = 0 } = {}) {
  if (muted) return; ac ||= new AudioContext(); if (ac.state === 'suspended') ac.resume();
  const t = ac.currentTime + at, o = ac.createOscillator(), g = ac.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(to, t + len);
  g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + .015); g.gain.exponentialRampToValueAtTime(.0001, t + len);
  o.connect(g).connect(ac.destination); o.start(t); o.stop(t + len + .05);
}
const sfx = {
  tick: () => tone(1150, .05, { type: 'triangle', vol: .05 }),
  no: () => tone(170, .18, { type: 'triangle', to: 110 }),
  heart: () => { tone(62, .2, { to: 38, vol: .5 }); tone(56, .24, { to: 34, vol: .4, at: .24 }); },
  fall: (p, s) => { tone(620, s, { to: 90, vol: .07 }); [0, 4, 7, 12, 16, 19].slice(0, Object.keys(TIERS).indexOf(String(p)) + 1).forEach((n, i) => tone(392 * 2 ** (n / 12), 1.1, { type: 'triangle', at: i * .085, vol: .08 })); },
  trap: () => { tone(110, 1.3, { to: 520, vol: .07 }); [7, 6, 3, 0].forEach((n, i) => tone(392 * 2 ** (n / 12), .3, { type: 'square', at: i * .14, vol: .03 })); },
  rewind: () => { tone(80, 2, { to: 1100, vol: .07, type: 'sawtooth' }); for (let i = 0; i < 16; i++) tone(1200, .04, { type: 'triangle', vol: .05, at: i * .12 }); }
};
const soundLabel = () => { $('sound').textContent = muted ? 'Sound off' : 'Sound on'; $('sound').setAttribute('aria-pressed', !muted); };
soundLabel();
$('sound').onclick = () => { muted = !muted; localStorage.setItem('coreylion-muted', muted ? '1' : '0'); soundLabel(); sfx.tick(); };

/* depth gauge and place names */
ZONES.forEach(z => { const i = document.createElement('i'); i.style.top = z[0] / 70 + '%'; $('marks').append(i); });
let place = ZONES[0];
Scene.init($('world'), (d, falling) => {
  $('pin').style.top = d / 70 + '%'; $('depth').textContent = Math.round(d).toLocaleString('en-US') + ' m';
  const z = zoneAt(d);
  if (z !== place) { place = z; if (falling) { const p = $('place'); p.textContent = z[1]; p.classList.remove('show'); void p.offsetWidth; p.classList.add('show'); } }
});

/* rounds: a perfect game lands at 7,000 m however many questions there are */
const depth = () => Math.round(score * 70 / qs.length);
let qs, round, score, log, deadline, clock, open = false, lastSec;
const show = s => { document.body.dataset.screen = s; ['title', 'play', 'result'].forEach(x => $(x).hidden = x !== s); };
const wait = ms => new Promise(r => setTimeout(r, ms));

function begin() {
  qs = todays(); round = 0; score = 0; log = []; show('play'); Scene.mode('play'); ask();
}
function ask() {
  $('reveal').hidden = true; $('form').hidden = false; $('form').classList.remove('late');
  $('count').textContent = `Question ${round + 1} of ${qs.length}`; $('ask').textContent = qs[round].ask;
  $('hint').textContent = ''; $('answer').value = ''; $('answer').focus();
  open = true; lastSec = SECONDS; deadline = Date.now() + SECONDS * 1000; $('secs').textContent = SECONDS;
  clearInterval(clock); clock = setInterval(tick, 100); tick();
}
function tick() {
  const left = Math.max(0, (deadline - Date.now()) / 1000), s = Math.ceil(left);
  Scene.timer(left / SECONDS); Scene.threat(left < 10 ? (1 - left / 10) * .8 : 0);
  if (s !== lastSec) { lastSec = s; $('secs').textContent = s; $('form').classList.toggle('late', s <= 10); if (s <= 10 && s > 0) s <= 5 ? sfx.heart() : sfx.tick(); }
  if (!left) timeout();
}
function close() { open = false; clearInterval(clock); Scene.timer(null); }
async function timeout() {
  if (!open) return; close(); log.push({ q: qs[round], said: 'Ran out of time', pts: 0 });
  Scene.threat(1); sfx.heart(); await wait(450);
  document.body.classList.add('dead'); $('form').hidden = true; await wait(1000);
  Scene.threat(0); document.body.classList.remove('dead');
  reveal('Out of time', "The shadow got you. You don't fall any deeper.", '#ff9db4'); ready();
}
$('form').onsubmit = async e => {
  e.preventDefault(); if (!open) return;
  const text = $('answer').value.trim(); if (!text) return;
  const m = Match.find(qs[round].answers, text);
  if (!m?.pts) {
    $('hint').textContent = m ? `“${text}” is really close to one of the answers. Check the spelling.` : `“${text}” isn't on Corey's list. Try another.`; $('answer').select(); sfx.no();
    $('form').classList.remove('no'); void $('form').offsetWidth; $('form').classList.add('no'); return;
  }
  close(); Scene.threat(0); const before = depth(); score = Math.max(0, score + worth(m.pts)); log.push({ q: qs[round], said: m.name, pts: m.pts });
  const T = TIERS[m.pts], ms = 1300 + m.pts * 26, same = Match.same(text, m.name);
  $('form').hidden = true; reveal(T.name, `${same ? m.name : `“${text}” counts as ${m.name}`}: ${worth(m.pts)} points. ${m.pts === 15 && !before ? 'A trap! Lucky you had nothing to lose.' : T.line}`, T.c);
  worth(m.pts) < 0 ? sfx.trap() : sfx.fall(m.pts, ms / 1000); Scene.burst(m.pts, T.c); Scene.dive(depth(), ms);
  await wait(ms); ready();
};
function reveal(name, line, c) {
  $('reveal').hidden = false; $('tier').style.setProperty('--c', c); $('tier').textContent = name; $('said').textContent = line;
  const t = $('tier'); t.style.animation = 'none'; void t.offsetWidth; t.style.animation = '';
  $('peek').disabled = $('next').disabled = true; $('next').textContent = round + 1 < qs.length ? 'Next question' : 'See how far you fell';
}
function ready() { $('peek').disabled = $('next').disabled = false; $('next').focus({ preventScroll: true }); }
$('next').onclick = () => { round++; round < qs.length ? ask() : finish(); };

function finish() {
  const d = depth(), best = Math.max(d, +localStorage.getItem('coreylion-best') || 0); localStorage.setItem('coreylion-best', best);
  show('result'); $('final').textContent = d.toLocaleString('en-US') + ' m';
  $('verdict').textContent = `${VERDICTS.filter(v => d >= v[0]).pop()[1]} Your deepest fall is ${best.toLocaleString('en-US')} m.`;
  $('log').replaceChildren(...log.map(l => {
    const li = document.createElement('li'), a = document.createElement('span'), s = document.createElement('small'), b = document.createElement('b');
    a.textContent = l.q.ask; s.textContent = l.said; b.textContent = l.pts ? `${TIERS[l.pts].name}, ${worth(l.pts)}` : '0';
    li.style.setProperty('--c', l.pts ? TIERS[l.pts].c : '#ff9db4'); const see = document.createElement('button'); see.type = 'button'; see.className = 'quiet see'; see.textContent = 'See answers'; see.setAttribute('aria-label', `See answers: ${l.q.ask}`); see.onclick = () => answers(l);
    li.append(a, b, s, see); return li;
  }));
  $('share').textContent = 'Copy result'; $('again').focus({ preventScroll: true });
  $('result').scrollTop = 0; $('result').firstElementChild.scrollTop = 0;
}
/* every answer to one question, rarest first, with yours marked */
function answers(l) {
  $('allask').textContent = l.q.ask;
  $('all').replaceChildren(...Object.keys(TIERS).reverse().filter(p => l.q.answers[p]?.length).map(p => {
    const row = document.createElement('div'), t = document.createElement('dt'), d = document.createElement('dd');
    row.style.setProperty('--c', TIERS[p].c); t.textContent = TIERS[p].name; const n = document.createElement('small'); n.textContent = `${worth(+p)} points`; t.append(n);
    for (const name of new Set(l.q.answers[p].map(e => e.split('|')[0].trim()))) {
      const s = document.createElement('span'); s.textContent = name;
      if (+p === l.pts && name === l.said) { s.className = 'mine'; s.textContent += ' (you)'; }
      d.append(s);
    }
    row.append(t, d); return row;
  }));
  $('answers').showModal(); $('answers').scrollTop = 0;
}
$('peek').onclick = () => answers(log[log.length - 1]);
$('share').onclick = async () => {
  const text = `Coreylion: I fell ${depth().toLocaleString('en-US')} m\n${log.map(l => l.pts ? TIERS[l.pts].e : '💀').join('')}\n${location.href.split(/[?#]/)[0]}`;
  try { await navigator.clipboard.writeText(text); $('share').textContent = 'Copied'; } catch { prompt('Copy your result:', text); }
};
$('again').onclick = async () => {
  ['title', 'play', 'result'].forEach(x => $(x).hidden = true); document.body.classList.add('rewind'); sfx.rewind();
  Scene.rewind(2200); await wait(2250); document.body.classList.remove('rewind'); begin();
};
$('lede').textContent = `${data.questions.length} questions about Corey, ${SECONDS} seconds each. The harder an answer is to know, the deeper you fall.`;
$('begin').onclick = begin;
$('how').onclick = () => $('rules').showModal();
$('tiers').innerHTML = Object.entries(TIERS).map(([p, t]) => `<tr style="--c:${t.c}"><td>${t.name}</td><td>${worth(+p)} points</td></tr>`).join('');
})();
