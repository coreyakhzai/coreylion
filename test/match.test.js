// node test/match.test.js
require('../match.js');
const Q = {
  movie: { 10: ['Spiderman'], 15: ['Cars'], 30: ['Spirited Away'], 60: ['Dune', 'Dune Part Two'], 85: ['Little Women', 'Dead Poets Society'], 100: ['Dungeon and Dragons Honor Among Thieves', 'DnD', 'Dungeon and Dragons'] },
  anime: { 10: ['One Piece'], 15: ['Sword Art Online'], 30: ['Dr Stone'], 60: ['Steins;Gate'], 100: ['Re:Zero | Re Zero | Re:Zero Starting Life in Another World'] },
  food: { 10: ['Indomie'], 15: ['Sushi'], 30: ['Mie Ayam'], 60: ['Pecel Ayam'], 85: ['Steak'], 100: ['Mushroom Chicken Pesto'] },
  day: { 10: ['Sleep | Sleep in'], 15: ['Homework | Work'], 30: ['Watch anime | Anime', 'Hang out with friends | Friends'], 60: ['Code | Coding'], 85: ['Eating | Eat'], 100: ['Play games | Video games | Gaming'] },
  trip: { 10: ['Macchu Pichu'], 15: ['Another world | Isekai'], 30: ['Japan'], 60: ['Greece | Greek'], 85: ['Swiss | Switzerland'], 100: ['China | Chonqing'] },
  color: { 10: ['Blue', 'Red'], 15: ['Gold'], 30: ['Black'], 60: ['Purple | Violet'], 85: ['Navy'], 100: ['Gray'] },
  game: { 10: ['Minecraft', 'Fortnite'], 30: ['Final Fantasy'], 60: ['Valorant'], 85: ['Persona'], 100: ['FIFA'] },
  twice: { 10: ['Games'], 85: ['Video Games | Games'] }
};
const cases = `
movie|spider-man|10
movie|spidermen|10
movie|manusia laba-laba|10
movie|car|15
movie|cats|0
movie|spirted awey|30
movie|dune 2|60
movie|dune part 2|60
movie|dead poet|85
movie|litle woman|85
movie|d&d|100
movie|dungeons & dragons|100
movie|dungeon dan dragon|100
movie|honor among thieves|100
movie|avengers|0
movie|frozen|0
anime|wan pis|10
anime|sao|15
anime|dr. stone|30
anime|steins gate|60
anime|stein gate|60
anime|rezero|100
anime|re zerro|100
anime|re:zero kara hajimeru isekai seikatsu|100
anime|naruto|0
anime|one piece sao rezero dr stone|0
food|indomi goreng|10
food|kayaknya indomie deh|10
food|susi|15
food|mi ayam|30
food|chicken noodle|30
food|pecel ayam|60
food|pecel lele|0
food|stik|85
food|pasta pesto ayam jamur|100
food|nasi goreng|0
day|tidur|10
day|dia tidur|10
day|ngerjain PR|15
day|nonton anime|30
day|nongkrong sama temen|30
day|ngoding|60
day|makan|85
day|main game|100
day|maen gim|100
day|mandi|0
trip|machu picchu|10
trip|jepang|30
trip|ke jepang|30
trip|yunani|60
trip|swis|85
trip|cina|100
trip|chongqing|100
trip|korea|0
color|biru|10
color|warna biru|10
color|biru tua|85
color|navy blue|85
color|merah|10
color|ungu|60
color|abu-abu|100
color|abu2|100
color|grey|100
color|hijau|0
color|blue red gold black purple navy gray|0
game|mincraf|10
game|minecraf|10
game|valo|60
game|persona 5|85
game|fifa 23|100
game|final fantasy 7|30
game|roblox|0
twice|game|85`.trim().split('\n');
let bad = 0;
for (const c of cases) { const [q, t, want] = c.split('|'), r = Match.find(Q[q], t), got = r?.pts || 0; if (got !== +want) { bad++; console.log(`${q}: "${t}" gave ${got} (${r?.name}), wanted ${want}`); } }
console.log(`${cases.length - bad}/${cases.length} passed`); process.exitCode = bad ? 1 : 0;
