// Decides whether what someone typed is one of Corey's answers.
// Forgives typos, sound-alike spellings, word order, extra words, and English or Indonesian wording.
(root => {
// Each line is one meaning. The first word is what the rest turn into. Add your own freely.
const SAME = `
blue: biru
navy: navy blue, dark blue, biru tua, biru dongker, dongker, biru navy
red: merah
pink: merah muda, merah jambu
gold: golden, emas, keemasan, warna emas
black: hitam, item
white: putih
purple: violet, ungu
gray: grey, abu, abu abu, kelabu
green: hijau, ijo
yellow: kuning
orange: oranye, jingga
brown: coklat, cokelat
sleep: sleeping, tidur, tiduran, bobo, bobok, turu, molor, ngebo, rebahan, nap
homework: pr, tugas, ngerjain tugas, nugas, pekerjaan rumah, assignment
work: working, kerja, bekerja
study: studying, belajar
watch: watching, nonton, menonton, tonton
friend: friends, teman, temen, temenan, kawan, sahabat, bestie
hangout: hang out, hanging out, nongkrong, nongki, hangout bareng
code: coding, programming, program, ngoding, koding, ngeprogram
eat: eating, makan, mamam
play: playing, main, bermain, maen
game: games, gaming, gim, permainan, video game, video games, videogame, videogames, ngegame, nge game, mabar
cook: cooking, masak, memasak
read: reading, baca, membaca
music: musik, lagu, song, songs
movie: movies, film, films, pilem, bioskop
food: foods, makanan
time: waktu
spending: spend, menghabiskan, ngabisin, habiskan
noodle: noodles, mie, mi, bakmi
indomie: indomi, mie instan, mi instan, instant noodle, instant noodles
chicken: ayam
mushroom: mushrooms, jamur
steak: stik, setik, bistik, steik
rice: nasi
fried: goreng
japan: jepang, jepun
greece: greek, yunani
switzerland: swiss, swis
china: cina, tiongkok, chinese
france: perancis, prancis
italy: italia
germany: jerman
netherlands: belanda, holland
england: inggris, uk, united kingdom
egypt: mesir
america: amerika, amerika serikat, usa, united states
singapore: singapura
isekai: another world, dunia lain, other world
myself: diri sendiri, dirinya sendiri, dirinya, dia sendiri, himself, corey, corey sendiri
two: 2, dua, ii, kedua, second
three: 3, tiga, iii, ketiga
part: bagian
spiderman: spider man, manusia laba laba, spidey
dungeondragon: dungeon and dragon, dungeons and dragons, dungeon dragon, dungeons dragons, dungeon and dragons, dungeons and dragon, dnd, d n d, d and d
swordartonline: sword art online, sao
onepiece: one piece, op, wan pis
rezero: re zero, re 0, re zero kara hajimeru isekai seikatsu, rezero kara hajimeru isekai seikatsu
minecraft: mc, maincraft, mengcraft
valorant: valo
finalfantasy: final fantasy, ff
fifa: fc 24, fc 25, fc 26, ea fc, ea sports fc, fifa mobile
`.trim().split('\n').flatMap(l => { const [to, rest] = l.split(':'); return rest.split(',').map(w => [w.trim(), to]); })
  .sort((a, b) => b[0].length - a[0].length);

const FILLER = new Set(('the a an and of to in on at for with is it its he his him likes loves love like really very probably maybe i think my ' +
  'yang yg di ke dari dan atau itu ini si sih deh dong kok kayaknya kyknya kayak mungkin pasti aku saya gue gw dia ia suka sukanya cinta sama ama bareng banget bgt ' +
  'sekali warna negara pergi lagi nya para kali pokoknya').split(' '));

const clean = s => String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/['’]/g, '').replace(/&/g, ' and ').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();

/* words with the same meaning end up as the same word */
function meaning(text) {
  let s = ` ${text} `.replace(/ (\p{L}{3,})2 /gu, ' $1 $1 '); // jalan2 -> jalan jalan
  s = s.replace(/ (\p{L}{3,})nya(?= )/gu, ' $1');
  const done = [];
  for (const [from, to] of SAME) if (s.includes(` ${from} `)) { s = s.split(` ${from} `).join(` \u0001${done.length}\u0001 `); done.push(to); }
  const words = s.replace(/\u0001(\d+)\u0001/g, (_, i) => done[i]).trim().split(/ +/);
  const kept = words.filter(w => !FILLER.has(w));
  return [...new Set(kept.length ? kept : words)];
}

/* spellings that sound alike end up as the same letters */
const sound = s => s.replace(/ph/g, 'f').replace(/oe|oo|ou/g, 'u').replace(/ee|ea/g, 'i').replace(/ck|q|c/g, 'k').replace(/x/g, 'ks')
  .replace(/v/g, 'f').replace(/z/g, 's').replace(/y/g, 'i').replace(/h/g, '').replace(/(.)\1+/g, '$1');

/* edits between two words; two swapped letters count as one */
function edits(a, b) {
  const m = Array.from({ length: a.length + 1 }, (_, i) => [i]);
  for (let j = 0; j <= b.length; j++) m[0][j] = j;
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) {
    m[i][j] = Math.min(m[i - 1][j] + 1, m[i][j - 1] + 1, m[i - 1][j - 1] + (a[i - 1] !== b[j - 1]));
    if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) m[i][j] = Math.min(m[i][j], m[i - 2][j - 2] + 1);
  }
  return m[a.length][b.length];
}

/* how far apart two strings are, or Infinity when they are different answers */
function gap(a, b) {
  if (a === b) return 0;
  const n = b.length; if (/\d/.test(a + b) || Math.min(a.length, n) < 3 || n < 4) return Infinity;
  const d = edits(a, b);
  // four letters: a missing, extra or swapped letter is a typo, a changed one is another word (Cars, Cats)
  if (n === 4) return d === 1 && (a.length !== 4 || [...a].sort().join() === [...b].sort().join()) ? 1 : Infinity;
  if (d <= (n >= 10 ? 3 : n >= 7 ? 2 : 1)) return d;
  const x = sound(a), y = sound(b);
  return y.length >= 4 && edits(x, y) <= (y.length >= 7 ? 1 : 0) ? 2 : Infinity;
}

const size = ws => ws.join('').length;
const inside = (few, many) => few.every(w => many.some(v => gap(v, w) < 3));

function compare(guess, answer) {
  const g = clean(guess), k = clean(answer); if (!g || !k) return Infinity;
  const G = meaning(g), K = meaning(k), flat = s => s.replace(/ /g, '');
  let best = Math.min(gap(flat(g), flat(k)), gap(G.join(''), K.join('')), gap([...G].sort().join(''), [...K].sort().join('')) + .1);
  // "kayaknya dia suka makan indomie goreng" still says indomie; a list of every answer doesn't count
  if (size(K) >= 3 && inside(K, G) && size(K) / size(G) >= .5) best = Math.min(best, 2.5);
  // "dead poets" is enough for "Dead Poets Society"
  if (size(G) >= 4 && inside(G, K) && size(G) / size(K) >= .5) best = Math.min(best, 2.7);
  return best;
}

root.Match = {
  same: (a, b) => clean(a).replace(/ /g, '') === clean(b).replace(/ /g, ''),
  // returns { pts, name } for a hit, { close: true } for a near miss, or null
  find(answers, text) {
    let best = null, close = false; const g = clean(text).replace(/ /g, '');
    for (const pts of Object.keys(answers)) for (const entry of answers[pts]) {
      const names = entry.split('|').map(s => s.trim()).filter(Boolean);
      for (const n of names) {
        const d = compare(text, n), k = clean(n).replace(/ /g, '');
        // the same word in two rarities counts as the rarer one
        if (d < Infinity && (!best || d < best.d || (d === best.d && +pts > best.pts))) best = { d, pts: +pts, name: names[0] };
        if (k.length >= 4 && g.length >= 3 && edits(g, k) / Math.max(k.length, g.length) <= .4) close = true;
      }
    }
    return best || (close ? { close } : null);
  }
};
})(typeof window === 'undefined' ? globalThis : window);
