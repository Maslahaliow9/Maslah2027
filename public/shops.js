'use strict';
// Every shop is its own place: its own sign, colours, furniture, workers and things to do.
const SHOPS = ['cafe', 'tailor', 'cyber', 'barber', 'hotel', 'butchery', 'traders', 'phones'];
const SHOP = {
  cafe: { sign: 'MILK AND TEA', name: 'the tea house', bg: '#7a4a1e', wall: 0xf2d9a6, floor: '#8a5a34', size: [11, 10] },
  tailor: { sign: 'TAILOR', name: 'the tailor', bg: '#4a2a6b', wall: 0xd9c6ec, floor: '#6f6478', size: [10, 9] },
  cyber: { sign: 'CYBER CAFE', name: 'the cyber cafe', bg: '#1b3a6b', wall: 0x1d2b45, floor: '#2b303b', size: [11, 9] },
  barber: { sign: 'KINYOZI BARBER', name: 'the barber', bg: '#a01c2c', wall: 0xe4eef2, floor: '#c9ced4', size: [10, 8] },
  hotel: { sign: 'SAFARI HOTEL', name: 'the hotel', bg: '#0f5132', wall: 0xefe6d0, floor: '#7c2f38', size: [14, 11] },
  butchery: { sign: 'BUTCHERY', name: 'the butchery', bg: '#8c1515', wall: 0xf6f6f4, floor: '#b9b4ac', size: [9, 8] },
  traders: { sign: 'TAKABA TRADERS', name: 'the wholesale store', bg: '#5a3b12', wall: 0xbfa27a, floor: '#8d877d', size: [12, 11] },
  phones: { sign: 'PHONE SHOP', name: 'the phone shop', bg: '#0b6e6e', wall: 0xf4f7fb, floor: '#3d4653', size: [10, 8] },
  work: { sign: 'DUKA', name: 'the duka', bg: '#14529c', wall: 0xcfae7c, floor: '#a9825c', size: [9, 8] },
  clothes: { sign: 'MASLAH CLOTHES', name: 'the clothes shop', bg: '#b0306a', wall: 0xfbe3ee, floor: '#9b7653', size: [11, 9] }
};

/* ---------- your clothes ---------- */
const OUTFITS = [['White shirt', 0xf2f3f5, 0x24344a], ['Green shirt', 0x1f7a4a, 0x2a2a2a], ['Red shirt', 0xb32532, 0x1f2a44], ['Gold shirt', 0xd9a514, 0x20242c], ['Blue shirt', 0x1456d9, 0x6b6256], ['Black suit', 0x17181d, 0x17181d]];
function wear(n) {
  const [, top, legs] = OUTFITS[n % OUTFITS.length];
  const skin = me.body.children.find(c => c.isSkinnedMesh);
  skin.geometry = dressed({ skin: 0, top, legs, sleeves: n % OUTFITS.length === 5 }, 'man');
}
function buyOutfit(price, what) {
  const n = ((game.outfit || 0) + 1) % OUTFITS.length;
  if (!pay(price, `${what}: ${OUTFITS[n][0]}`)) return;
  game.outfit = n; keepGarage(); wear(n); toast(`You are wearing your new ${OUTFITS[n][0].toLowerCase()}.`);
}
let busyUntil = 0;
function earn(amount, what, say) {
  if (Date.now() < busyUntil) return toast('Come back in a moment.');
  busyUntil = Date.now() + 25000; game.cash += amount; story.earned += amount; keep(); note(`${what}, KSh ${amount}`); shown = ''; hud(); chime(3); toast(`${say} KSh ${amount}.`);
}

function makeShop(type, t) {
  const { add, box, solid, spot, person, talk, counter, shelves, ox, oz, w, d } = t, back = -d / 2;
  const post = (colour, x, y, z, r, h) => add(cyl, mat(colour), x, y, z, r, h, r);
  const orb = (colour, x, y, z, sx, sy = sx, sz = sx) => add(ball, mat(colour), x, y, z, sx, sy, sz);
  const table = (x, z, tw = 1.1, td = .8, colour = 0x8a5a30) => { box(colour, x, .75, z, tw, .08, td); for (const a of [-1, 1]) for (const b of [-1, 1]) box(0x4a2f1c, x + a * (tw / 2 - .08), .37, z + b * (td / 2 - .08), .07, .74, .07); solid(x, z, tw, td); };
  const chair = (x, z, face, colour = 0x5a3722) => { box(colour, x, .46, z, .46, .07, .46); box(colour, x - Math.sin(face) * .22, .78, z - Math.cos(face) * .22, face % Math.PI ? .06 : .46, .6, face % Math.PI ? .46 : .06); post(0x333333, x, .23, z, .05, .46); };
  const board = (text, x, y, z, bw, bg = SHOP[type].bg) => add(new THREE.PlaneGeometry(1, 1), signBoard(text, bg, '#ffffff'), x, y, z, bw, bw * .1875, 1);
  const dummy = (x, z, colour) => { post(0x6b4a2f, x, .45, z, .05, .9); post(colour, x, 1.25, z, .24, .75); orb(0xd8c4a8, x, 1.82, z, .14); post(0x333333, x, .03, z, .25, .06); solid(x, z, .5, .5); };
  board(SHOP[type].sign, 0, 3.4, back + .06, 4.2);

  if (type === 'cafe') {
    counter(back + 1.6); person(LOOKS[3], -.6, back + .8, 0);
    for (const x of [-1, -.4, .2]) { post(0xc0392b, x, 1.33, back + 1.6, .14, .42); post(0xffffff, x, 1.58, back + 1.6, .07, .08); }
    for (let i = 0; i < 6; i++) orb(0xd9a052, .7 + (i % 3) * .24, 1.18 + (i > 2 ? .14 : 0), back + 1.6, .13, .09, .13);
    for (const [x, z, n] of [[-3.4, -.6, 5], [3.4, -.6, 9], [-3.4, 2.4, 0]]) {
      table(x, z); chair(x - .95, z, Math.PI / 2); chair(x + .95, z, -Math.PI / 2); person(LOOKS[n], x - .9, z, Math.PI / 2, { sit: 1 });
      for (const dx of [-.25, .25]) post(0xf4efe8, x + dx, .86, z, .07, .13);
    }
    table(3.4, 2.4); chair(4.35, 2.4, -Math.PI / 2); chair(2.45, 2.4, Math.PI / 2);
    spot(1.2, back + 2.7, 1.5, 'Drink chai and mandazi, KSh 40', () => { if (pay(40, 'Had chai and mandazi')) doing('eat'); });
    spot(-1.4, back + 2.7, 1.3, 'Talk to Mama Chai', talk('Mama Chai', ['Sit down, the tea is hot.', 'My mandazi finish before ten. You came in time.', 'Everybody brings their news here.']));
  } else if (type === 'tailor') {
    for (const [x, z] of [[-2.8, -1.4], [.2, -1.4]]) {
      table(x, z, 1.4, .75); box(0x20242c, x - .1, .9, z, .6, .2, .22); box(0x20242c, x - .35, 1.1, z, .12, .3, .2); box(0x20242c, x - .05, 1.24, z, .6, .1, .18); post(0xc9ced4, x + .2, 1.05, z, .02, .25); box(0xe8832a, x + .25, .82, z + .1, .6, .03, .45);
      chair(x, z - .8, 0); person(LOOKS[x < 0 ? 7 : 2], x, z - .75, 0, { sit: 1 });
    }
    [0xd93a3a, 0x1f6fb2, 0xf0b62e, 0x2f8f3e, 0x8c2f6b, 0xe8832a, 0x1f7a8c].forEach((c, i) => { const m = post(c, -w / 2 + .35, .5 + (i % 3) * .55, -2.6 + Math.floor(i / 3) * 1.5, .2, 1.2); m.rotation.x = Math.PI / 2; });
    dummy(3.6, -2.6, 0x8c2f6b); dummy(3.9, -.7, 0x1f7a4a); dummy(3.6, 1.2, 0xd9a514);
    board('SUITS  DRESSES  UNIFORMS', 0, 2.5, back + .06, 5.5, '#2d1b45');
    spot(1.9, -.2, 1.5, 'Have new clothes sewn, KSh 300', () => buyOutfit(300, 'The tailor sewed'));
    spot(-1.3, 0, 1.4, 'Talk to the tailor', talk('Tailor', ['Stand still, let me measure you.', 'Eid and Christmas, I do not sleep.', 'Good cloth lasts for years.']));
  } else if (type === 'cyber') {
    let seated = 0;
    for (const z of [back + 1.1, .6]) for (const x of [-3.6, -1.2, 1.2, 3.6]) {
      table(x, z, 1.5, .7, 0x3a4152); box(0x101218, x, 1.22, z - .12, .82, .52, .06); add(new THREE.PlaneGeometry(.74, .44), new THREE.MeshBasicMaterial({ color: [0x3aa0ff, 0x46d39a, 0xb98cff, 0xffb347][Math.abs(Math.round(x + z)) % 4] }), x, 1.22, z - .085); box(0x101218, x, .87, z - .12, .08, .18, .08); box(0xd7dbe2, x, .81, z + .2, .6, .03, .2);
      chair(x, z + .72, Math.PI, 0x22252b); if (seated++ % 3 === 0) person(LOOKS[[5, 9, 0][seated % 3]], x, z + .68, Math.PI, { sit: 1 });
    }
    spot(-1.2, 2.5, 1.3, 'Type a letter for a customer', () => earn(30, 'Typed a letter at the cyber cafe', 'Customer: Thank you! Here is'));
    spot(2.2, 2.5, 1.3, 'Talk to the attendant', talk('Attendant', ['Printing is at the counter.', 'The network is fast today.', 'Never give anyone your password.'])); person(LOOKS[6], 4.5, 2.6, -2.2);
  } else if (type === 'barber') {
    for (const [i, x] of [-2.8, 0, 2.8].entries()) {
      box(0x9fd6ea, x, 2, back + .08, 1.5, 1.6, .05); box(0x50586a, x, 2.85, back + .09, 1.6, .1, .07); box(0x8a5a30, x, 1.05, back + .3, 1.6, .1, .45); for (const dx of [-.4, 0, .4]) post([0xd93a3a, 0x1f6fb2, 0x2f8f3e][(dx > 0) + (dx >= 0)], x + dx, 1.25, back + .3, .06, .28);
      box(0x8c1515, x, .6, back + 1.5, .7, .14, .65); box(0x8c1515, x, 1.05, back + 1.85, .7, .8, .12); post(0xc9ced4, x, .3, back + 1.5, .12, .55); post(0xc9ced4, x, .04, back + 1.5, .35, .07); solid(x, back + 1.6, .8, .8);
      if (i < 2) { person(LOOKS[i ? 9 : 0], x, back + 1.5, Math.PI, { sit: 1 }); if (i === 0) person(LOOKS[5], x + .75, back + 1.9, -2.3); }
    }
    for (let i = 0; i < 12; i++) post([0xd93a3a, 0xffffff, 0x1456d9][i % 3], w / 2 - .3, .9 + i * .14, d / 2 - 1, .14, .14);
    for (let i = 0; i < 3; i++) chair(-w / 2 + .5, -.4 + i * .8, Math.PI / 2);
    spot(2.8, back + 2.6, 1.3, 'Get a haircut, KSh 100', () => { if (pay(100, 'Had a haircut')) doing('haircut', ox + 2.8, oz + back + 1.5, 0); });
    spot(-1.4, 1.2, 1.4, 'Talk to the barber', talk('Barber', ['Fade or just a trim?', 'Yesterday the whole football team came at once.', 'Sit, you are next.']));
  } else if (type === 'hotel') {
    box(0x5a3722, 3.6, .6, -2.6, 3.2, 1.2, .7); box(0xe4c37a, 3.6, 1.23, -2.6, 3.4, .06, .85); solid(3.6, -2.6, 3.2, .7); person(LOOKS[8], 3.6, -3.4, 0);
    for (let r = 0; r < 3; r++) for (let i = 0; i < 6; i++) box(0xd9a514, 2.4 + i * .48, 2.5 - r * .35, back + .08, .1, .2, .04);
    box(0x9b1c2c, -4.2, .02, 1, 3.6, .03, 4); box(0x1f4d3a, -6, .45, 1, .9, .5, 2.8); box(0x1f4d3a, -6.4, .95, 1, .25, .8, 2.8); solid(-6.1, 1, 1.1, 2.8); table(-4.2, 1, .9, .9);
    box(0x6b4a2f, -4.4, .25, back + 2, 2, .4, 3); box(0xffffff, -4.4, .55, back + 2, 1.9, .2, 2.9); box(0x1456d9, -4.4, .68, back + 2.5, 1.95, .08, 1.9); box(0xffffff, -4.4, .74, back + .9, 1.2, .18, .5); box(0x6b4a2f, -4.4, .9, back + .45, 2.1, 1.3, .12); solid(-4.4, back + 2, 2, 3);
    box(0xd9c9a8, -2.6, 1.3, back + 1.9, .1, 2.6, 3.8); solid(-2.6, back + 1.9, .15, 3.8);
    for (const [x, z] of [[-6.3, 4.6], [6.3, 4.6], [1, back + .6]]) { post(0x8a4b2a, x, .25, z, .28, .5); orb(0x2f8f3e, x, .95, z, .5, .6, .5); solid(x, z, .6, .6); }
    spot(-2.6, .6, 1.5, 'Take a room and sleep, KSh 200', () => { if (pay(200, 'Slept at the hotel')) doing('sleep', ox - 4.4, oz + back + 2, 0); });
    spot(3.6, -1.4, 1.5, 'Talk at the reception', talk('Receptionist', ['Welcome to Safari Hotel.', 'Breakfast is tea, eggs and chapati.', 'We have guests from many countries.']));
  } else if (type === 'butchery') {
    counter(-.6); box(0x9fd6ea, 0, 1.25, -.6, 3.4, .25, .7); for (let i = 0; i < 7; i++) orb(0xa3202a, -1.4 + i * .46, 1.18, -.6, .19, .1, .24);
    box(0xc9ced4, 0, 2.75, back + .5, w - 1.5, .06, .06);
    for (let i = 0; i < 6; i++) { const x = -3 + i * 1.2; post(0xc9ced4, x, 2.6, back + .5, .015, .3); orb(0xa3202a, x, 1.95, back + .5, .3, .55, .22); orb(0xf0d9c8, x + .06, 2.1, back + .62, .13, .25, .1); }
    post(0x8a5a30, 2.9, .45, -2, .45, .9); box(0xc9ced4, 2.9, .95, -2, .35, .03, .14); solid(2.9, -2, .9, .9);
    box(0x17181d, -3.4, .6, -1.9, 1.2, .5, .7); box(0xff7a1a, -3.4, .87, -1.9, 1.1, .05, .6); for (const x of [-3.7, -3.4, -3.1]) orb(0x6e2a14, x, .97, -1.9, .13, .08, .18); solid(-3.4, -1.9, 1.2, .7);
    person(LOOKS[7], 0, -1.5, 0);
    spot(-1, .7, 1.5, 'Eat nyama choma, KSh 150', () => { if (pay(150, 'Ate nyama choma')) doing('eat'); });
    spot(1.6, .7, 1.3, 'Talk to the butcher', talk('Butcher', ['Fresh from this morning.', 'Goat or beef?', 'The grill is ready.']));
  } else if (type === 'traders') {
    const sack = (x, z, n) => { for (let i = 0; i < n; i++) orb([0xd9c9a0, 0xcdb98a][i % 2], x + (i % 2 ? .12 : -.1), .28 + i * .42, z, .6, .27, .45); solid(x, z, 1.2, .9); };
    for (const [x, z, n] of [[-4.8, -4.2, 4], [-3.4, -4.4, 5], [-2, -4.2, 3], [-4.9, -2.6, 3], [4.8, -1, 4], [4.8, .6, 3], [4.6, 2.2, 5]]) sack(x, z, n);
    for (const [x, y, z] of [[1.6, .45, -4.4], [2.6, .45, -4.4], [3.6, .45, -4.4], [2.1, 1.35, -4.4], [3.1, 1.35, -4.4], [2.6, 2.25, -4.4]]) box(0xa0742f, x, y, z, .88, .86, .88); solid(2.6, -4.4, 3, 1);
    for (let i = 0; i < 6; i++) { box([0xf0c52e, 0x1f6fb2][i % 2], -5.4, .35, -.4 + i * .55, .35, .6, .45); } solid(-5.4, 1, .5, 3.4);
    table(0, -1.6, 1.6, 1); box(0x50586a, 0, .95, -1.6, .8, .3, .6); post(0xc9ced4, 0, 1.15, -1.6, .35, .06);
    person(LOOKS[2], 0, -2.6, 0); person(LOOKS[5], -3.2, -2.2, -.6);
    spot(2.6, 1.4, 1.5, 'Help carry sacks', () => earn(50, 'Carried sacks at the wholesale store', 'Trader: Strong work! Take'));
    spot(0, 0, 1.4, 'Talk to the trader', talk('Trader', ['Rice, flour, sugar, everything by the sack.', 'The lorry from Mandera comes on Friday.', 'Count your change twice.']));
  } else if (type === 'phones') {
    for (const [x, z] of [[-2.6, -1.2], [2.6, -1.2], [-2.6, 1.4]]) { table(x, z, 2.2, .9, 0xf2f4f7); for (let i = 0; i < 5; i++) { box(0x101218, x - .8 + i * .4, .9, z, .17, .3, .04).rotation.x = -.35; add(new THREE.PlaneGeometry(.14, .25), new THREE.MeshBasicMaterial({ color: [0x3aa0ff, 0xff6b81, 0x46d39a, 0xffb347, 0xb98cff][i] }), x - .8 + i * .4, .91, z + .04).rotation.x = -.35; } }
    for (const x of [-3.2, 0, 3.2]) { box(0x0b6e6e, x, 1.8, back + .08, 1.5, 2, .05); box(0x101218, x, 1.8, back + .13, .7, 1.4, .04); add(new THREE.PlaneGeometry(.6, 1.24), new THREE.MeshBasicMaterial({ color: x ? 0x5ad1ff : 0xff9f5a }), x, 1.8, back + .16); }
    counter(-d / 2 + 1.6); person(LOOKS[4], 0, back + .8, 0);
    spot(.9, back + 2.6, 1.4, 'Buy airtime, KSh 50', () => { if (pay(50, 'Bought airtime')) toast('Your airtime has arrived.'); });
    spot(-1, back + 2.6, 1.3, 'Talk to the seller', talk('Seller', ['New models arrive every month.', 'Keep your PIN secret.', 'I can fix that screen.']));
  } else if (type === 'clothes') {
    for (const x of [-3.6, 0]) { box(0xc9ced4, x, 1.75, -1.6, 2.6, .05, .05); for (const e of [-1.3, 1.3]) post(0xc9ced4, x + e, .87, -1.6, .03, 1.74); for (let i = 0; i < 9; i++) box([0xd93a3a, 0x1f6fb2, 0xf0b62e, 0x2f8f3e, 0xffffff, 0x17181d][(i + (x ? 2 : 0)) % 6], x - 1.1 + i * .27, 1.28, -1.6, .1, .85, .6); solid(x, -1.6, 2.7, .7); }
    dummy(3.4, -2.8, 0xb32532); dummy(4.4, -1.4, 0x1456d9); dummy(3.4, 0, 0xf2f3f5);
    box(0x9fd6ea, -w / 2 + .08, 1.5, 1.4, .05, 2.4, 1.2); counter(back + 1.4); person(LOOKS[6], -.5, back + .7, 0);
    spot(-3.4, 1.4, 1.5, 'Buy a new outfit, KSh 500', () => buyOutfit(500, 'Bought clothes'));
    spot(.8, back + 2.4, 1.4, 'Talk to the seller', talk('Seller', ['That colour suits you.', 'New stock from Nairobi.', 'Try it in front of the mirror.']));
  } else {
    shelves([0xd93a3a, 0x1f6fb2, 0xf0b62e, 0x2f8f3e, 0xeeeeee]); counter(back + 1.8); person(LOOKS[4], .4, back + 1, 0);
    for (const x of [-3.4, 3.4]) { orb(0xd9c9a0, x, .35, -.4, .5, .4, .5); solid(x, -.4, .9, .9); }
    box(0xc0141c, 3.9, 1.05, 1.8, .7, 2.1, .9); box(0x9fd6ea, 3.54, 1.15, 1.8, .03, 1.6, .7); solid(3.9, 1.8, .7, .9);
    spot(-.8, back + 2.8, 1.5, 'Buy a cold soda, KSh 50', () => { if (pay(50, 'Bought a soda')) doing('eat'); });
    spot(1.8, back + 2.8, 1.3, 'Talk to the shopkeeper', talk('Shopkeeper', ['Karibu! What do you need today?', 'Thieves have been seen near the airstrip. Be careful.', 'Save your money. The showroom has fine cars.']));
  }
}
