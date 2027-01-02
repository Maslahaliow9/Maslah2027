'use strict';
// Places you can go inside, things you can buy, prayer and the helicopter.
let room = null, prompt_ = null, praying = null, washT = 0;
Object.assign(game, { cars: ['red'], paint: 'red' });
try { const s = JSON.parse(localStorage.getItem('maslahgarage')); if (s) Object.assign(game, s); } catch {}
const keepGarage = () => { try { localStorage.setItem('maslahgarage', JSON.stringify({ cars: game.cars, paint: game.paint })); } catch {} };
const CARS = { red: { name: 'Town car', price: 0, colour: 0xc4202c, top: 24 }, safari: { name: 'Safari cruiser', price: 1500, colour: 0x2f6b3c, top: 28 }, blue: { name: 'Blue sports car', price: 3000, colour: 0x1456d9, top: 34 }, gold: { name: 'Gold racer', price: 6000, colour: 0xd9a514, top: 40 } };
const paintCar = () => { myCar.paint.color.setHex((CARS[game.paint] || CARS.red).colour); };
const topSpeed = () => (CARS[game.paint] || CARS.red).top;
paintCar();
function pay(price, what) {
  if (game.cash < price) { toast(`You need KSh ${price}. Do jobs to earn money.`); return false; }
  game.cash -= price; story.spent += price; keep(); note(`${what}, KSh ${price}`); shown = ''; hud(); chime(2); return true;
}

/* ---------- inside buildings ---------- */
const NAMES = { myhome: 'your home', mosque: 'the mosque', family: 'the house', shop: 'the shop', work: 'the duka', hospital: 'the hospital', learn: 'the school', showroom: 'the car showroom' };
const rooms = {};
function makeRoom(type, index) {
  const size = { myhome: [17, 13], mosque: [14, 14], showroom: [16, 12], hospital: [10, 9], learn: [11, 10] }[type] || [9, 8], [w, d] = size;
  const ox = 600 + index * 60, oz = 0, group = new THREE.Group(), solids = [], spots = [], people = [];
  scene.add(group);
  const add = (geo, material, x, y, z, sx = 1, sy = 1, sz = 1) => { const m = new THREE.Mesh(geo, material); m.position.set(ox + x, y, oz + z); m.scale.set(sx, sy, sz); m.receiveShadow = true; group.add(m); return m; };
  const box = (colour, x, y, z, bw, bh, bd) => add(geoBox, typeof colour === 'object' ? colour : mat(colour), x, y, z, bw, bh, bd);
  const solid = (x, z, bw, bd) => solids.push({ x0: ox + x - bw / 2, x1: ox + x + bw / 2, z0: oz + z - bd / 2, z1: oz + z + bd / 2 });
  const floor = { mosque: textured(painted(256, 256, (x, W2, H2) => { x.fillStyle = '#7c1f2b'; x.fillRect(0, 0, W2, H2); x.fillStyle = '#e4c37a'; x.fillRect(0, 0, W2, 14); x.fillStyle = '#5d121d'; for (let i = 16; i < W2; i += 64) x.fillRect(i, 40, 34, H2 - 70); }, 7, 7)), hospital: mat(0xdfe6ea), showroom: mat(0x9aa1ab) }[type] || textured(painted(128, 128, (x, W2, H2) => grain(x, W2, H2, '#a9825c', 700, .2), 4, 4));
  const wall = mat({ mosque: 0xf4f0e2, hospital: 0xe8f1f4, learn: 0xefe3c4, showroom: 0x2a2f3a, shop: 0xdcc9a3, work: 0xcfae7c }[type] || 0xe3cfae, { side: THREE.DoubleSide });
  const plane = (pw, ph) => new THREE.PlaneGeometry(pw, ph);
  add(flat, floor, 0, 0, 0, w, 1, d);
  add(plane(w, 4), wall, 0, 2, -d / 2); add(plane(w, 4), wall, 0, 2, d / 2).rotation.y = Math.PI; add(plane(d, 4), wall, -w / 2, 2, 0).rotation.y = Math.PI / 2; add(plane(d, 4), wall, w / 2, 2, 0).rotation.y = -Math.PI / 2;
  add(plane(w, d), mat(0xf7f3ea), 0, 4, 0).rotation.x = Math.PI / 2;
  box(0x5a3722, 0, 1.25, d / 2 - .03, 1.5, 2.5, .04);
  const person = (look, x, z, face, extra) => { const h = human(look); h.root.position.set(ox + x, 0, oz + z); h.root.rotation.y = face; pose(h, extra || {}); people.push(h); return h; };
  const spot = (x, z, r, label, run) => spots.push({ x: ox + x, y: oz + z, r, label, run });
  const talk = (who_, lines) => { let i = 0; return () => { toast(`${who_}: ${lines[i++ % lines.length]}`); chime(1); }; };
  const counter = z => { box(0x6b4326, 0, .55, z, 3.4, 1.1, .7); solid(0, z, 3.4, .7); };
  const shelves = colours => { for (let r = 0; r < 3; r++) { box(0x4a2f1c, 0, .8 + r * .8, -d / 2 + .25, w - 1, .08, .45); for (let i = 0; i < 16; i++) box(colours[(i + r) % colours.length], -w / 2 + .9 + i * (w - 1.8) / 15, 1.02 + r * .8, -d / 2 + .25, .28, .36, .28); } };
  if (type === 'myhome') buildHome({ add, box, solid, spot, person, ox, oz, w, d });
  else if (type === 'mosque') {
    box(0x1f6b4a, 0, 1.5, -d / 2 + .1, 2.2, 3, .1); box(0xe4c37a, 0, 3.1, -d / 2 + .12, 2.5, .2, .1); box(0x8a5a30, 2.6, .5, -d / 2 + 1, 1, 1, .8); solid(2.6, -d / 2 + 1, 1, .8);
    for (const x of [-4.5, 4.5]) for (const z of [-2, 3]) { add(cyl, mat(0xffffff), x, 2, z, .25, 4, .25); solid(x, z, .5, .5); }
    for (const [x, z, n] of [[-1.6, -3, 2], [1.6, -3, 5], [-3.2, -.8, 2], [3.2, -.8, 4]]) person(LOOKS[n], x, z, Math.PI, { kneel: 1 });
    spot(0, -.5, 3, 'Pray', () => { praying = { t: 0 }; note('Prayed in the mosque'); toast('Taking a quiet moment to pray.'); });
    const imam = person(LOOKS[2], -2.8, -d / 2 + 1.4, 0); imam.root.visible = true; spot(-2.8, -d / 2 + 2.2, 1.8, 'Greet the imam', talk('Imam', ['Peace be upon you. You are welcome here.', 'Be kind to your parents and your neighbours.', 'Keep your word, and help whoever needs it.']));
  } else if (type === 'shop' || type === 'work') {
    shelves([0xd93a3a, 0x1f6fb2, 0xf0b62e, 0x2f8f3e, 0xeeeeee]); counter(-d / 2 + 1.8); person(LOOKS[type === 'shop' ? 2 : 4], .4, -d / 2 + 1, 0);
    spot(-.8, -d / 2 + 2.8, 1.7, 'Buy tea and mandazi, KSh 40', () => { if (pay(40, 'Bought tea and mandazi')) doing('eat'); });
    spot(1.6, -d / 2 + 2.8, 1.2, 'Talk to the owner', talk('Owner', ['Karibu! Business is good today.', 'Thieves have been seen near the airstrip. Be careful.', 'Save your money. The showroom has fine cars.']));
  } else if (type === 'family') {
    box(0x2f5d8a, -2.6, .4, -2.6, 2.6, .5, 1.2); box(0x2f5d8a, -2.6, .9, -3.15, 2.6, .8, .25); solid(-2.6, -2.7, 2.6, 1.3); box(0x8a5a30, 2.4, .45, -1.5, 1.4, .1, 1); solid(2.4, -1.5, 1.4, 1); box(0x8c2f3a, 0, .02, 0, 4, .03, 3);
    person(LOOKS[3], 2.4, -2.7, 0);
    spot(-2.4, -1.4, 1.6, 'Rest', () => { game.hp = 100; note('Rested at home'); toast('You feel rested.'); chime(3); });
    spot(2.4, -.3, 1.4, 'Greet', talk('Mother', ['Welcome home. Have you eaten?', 'Do your work well, and come back safe.', 'Your studies come first.']));
  } else if (type === 'hospital') {
    for (const x of [-3, 3]) { box(0xffffff, x, .6, -2.6, 1.4, .25, 2.4); box(0x9aa0a8, x, .3, -2.6, 1.3, .35, 2.2); solid(x, -2.6, 1.4, 2.4); }
    counter(0); person({ ...LOOKS[0], top: 0xffffff }, 0, -.9, 0);
    spot(0, 1.2, 1.8, 'See the doctor, KSh 100', () => { if (pay(100, 'Saw the doctor')) { game.hp = 100; toast('Doctor: You are fine now. Drink water and rest.'); } });
  } else if (type === 'learn') {
    box(0x123d2a, 0, 2, -d / 2 + .08, 5, 1.8, .08);
    for (const x of [-2.6, 0, 2.6]) for (const z of [-.4, 1.8]) { box(0x8a5a30, x, .7, z, 1.3, .1, .7); solid(x, z, 1.3, .7); }
    person(LOOKS[5], -2.6, .35, Math.PI, { sit: 1 }); person(LOOKS[6], 2.6, 2.55, Math.PI, { sit: 1 }); person(LOOKS[0], 1.8, -d / 2 + 1.1, 0);
    spot(1.2, -d / 2 + 2.3, 1.8, 'Answer the teacher', () => quiz());
  } else if (type === 'showroom') {
    Object.entries(CARS).forEach(([key, c], i) => {
      const x = -5.4 + i * 3.6, m = makeCar(c.colour); m.g.position.set(ox + x, .1, oz - 2); m.g.rotation.y = .45; group.add(m.g); solid(x, -2, 2.6, 4); box(0x50586a, x, .05, -2, 3, .1, 4.6);
      spot(x, 1.1, 1.7, game.cars.includes(key) ? `Take the ${c.name}` : `Buy ${c.name}, KSh ${c.price.toLocaleString()}`, () => {
        if (!game.cars.includes(key)) { if (!pay(c.price, `Bought the ${c.name}`)) return; game.cars.push(key); }
        game.paint = key; keepGarage(); paintCar(); toast(`The ${c.name} is yours. Top speed ${Math.round(c.top * 3.6)} km/h.`);
      });
    });
    person(LOOKS[7], 6.5, 3, -2.4);
  }
  const pool_ = type === 'myhome' ? { x0: ox + 1.4, x1: ox + 7.8, z0: oz - 5.5, z1: oz + 2.5 } : null;
  const r = { pool: pool_, type, group, solids, spots, people, x0: ox - w / 2, x1: ox + w / 2, z0: oz - d / 2, z1: oz + d / 2, ox, oz, d };
  r.spots.push({ x: ox, y: oz + d / 2 - .8, r: 1.4, label: 'Go out', run: () => leave() });
  return r;
}
const roomHits = (x, z, rad) => x < room.x0 + rad || x > room.x1 - rad || z < room.z0 + rad || z > room.z1 - rad || room.solids.some(b => x > b.x0 - rad && x < b.x1 + rad && z > b.z0 - rad && z < b.z1 + rad);
function enter(door) {
  const type = door.type; sfx.door();
  rooms[type] ||= makeRoom(type, Object.keys(NAMES).indexOf(type));
  const back = { x: hero.x, y: hero.y, camYaw, camDist, camPitch };
  room = rooms[type]; room.back = back; room.group.visible = true; for (const p of room.people) p.root.visible = true;
  hero.x = room.ox; hero.y = room.z1 - 2.2; hero.face = Math.PI; yaw = camYaw = 0; camDist = 4.2; camPitch = .32; goal = null; walking = false;
  eye.set(hero.x, 2.6, room.z1 - .4); note(`Went into ${NAMES[type]}`); home();
}
function leave() {
  sfx.door(); const b = room.back; praying = null; acting = null; room.group.visible = false; for (const p of room.people) p.root.visible = false; room = null;
  hero.x = b.x; hero.y = b.y; camYaw = b.camYaw + Math.PI; camDist = b.camDist; camPitch = b.camPitch; yaw = camYaw; hero.face = Math.PI - yaw; eye.set(b.x, 3, b.y); home();
}

/* ---------- the school quiz ---------- */
const QUIZ = [['What is the capital city of Kenya?', 'Nairobi', 'Mombasa', 'Kisumu'], ['What is 7 × 8?', '56', '54', '63'], ['How many counties does Kenya have?', '47', '42', '50'], ['Which is the highest mountain in Kenya?', 'Mount Kenya', 'Mount Elgon', 'Longonot'], ['In which year did Kenya become independent?', '1963', '1957', '1970'], ['Which planet is closest to the Sun?', 'Mercury', 'Venus', 'Mars'], ['What is the largest lake in Africa?', 'Lake Victoria', 'Lake Turkana', 'Lake Tanganyika'], ['What is 12 × 12?', '144', '124', '132'], ['Which is the longest river in Kenya?', 'Tana', 'Athi', 'Mara'], ['Water is made of hydrogen and what?', 'Oxygen', 'Nitrogen', 'Carbon']];
let asked = Math.floor(Math.random() * QUIZ.length), answer = '', quizAt = 0;
function quiz() {
  if (Date.now() < quizAt) return toast('Teacher: Come back in a moment for the next question.');
  const [q, ...a] = QUIZ[asked++ % QUIZ.length]; answer = a[0];
  sheet(`<h2>Teacher asks</h2><p>${q}</p><div class="row">${[...a].sort().map(v => `<button class="quiet" data-a="answer" data-v="${v}">${v}</button>`).join('')}</div><div class="row"><button class="quiet" data-a="close">Close</button></div>`);
}
function answered(v) {
  close(); quizAt = Date.now() + 20000;
  if (v === answer) { game.cash += 60; story.earned += 60; keep(); note('Answered the teacher correctly, KSh 60'); shown = ''; hud(); chime(3); toast('Teacher: Correct! Here is KSh 60.'); }
  else toast(`Teacher: Not quite. The answer is ${answer}.`);
}

/* ---------- helicopter ---------- */
const HELIPAD = { x: 13, y: 30 };
const heli = { x: HELIPAD.x, y: HELIPAD.y, a: -Math.PI / 2, alt: 0, lift: 0 };
const copter = new THREE.Group(), rotor = new THREE.Group(), tailRotor = new THREE.Group();
{
  const body = mat(0xe3b019), dark = mat(0x22252b);
  mesh(new THREE.SphereGeometry(1, 20, 14), body, copter, 0, 1.35, .1, .95, .9, 1.5); mesh(new THREE.SphereGeometry(1, 20, 14, 0, Math.PI * 2, 0, Math.PI * .55), glass, copter, 0, 1.45, .75, .82, .75, .9).rotation.x = Math.PI / 2;
  mesh(cyl, body, copter, 0, 1.6, -2.2, .16, 2.4, .16).rotation.x = Math.PI / 2; mesh(geoBox, body, copter, 0, 2, -3.35, .08, .9, .5); mesh(cyl, dark, copter, 0, 2.45, 0, .1, .5, .1);
  mesh(geoBox, dark, rotor, 0, 0, 0, 7.4, .05, .22); mesh(geoBox, dark, rotor, 0, 0, 0, .22, .05, 7.4); rotor.position.y = 2.72; copter.add(rotor);
  mesh(geoBox, dark, tailRotor, 0, 0, 0, .04, 1.2, .1); tailRotor.position.set(.14, 2, -3.35); copter.add(tailRotor);
  for (const x of [-.75, .75]) { mesh(geoBox, dark, copter, x, .1, 0, .09, .09, 2.6); for (const z of [-.7, .7]) mesh(geoBox, dark, copter, x * .9, .42, z, .07, .65, .07); }
  scene.add(copter);
}
let chopT = 0;
function fly(dt) {
  const gas = -stick.y, turn = stick.x;
  heli.alt = Math.max(0, Math.min(120, heli.alt + pedal * 9 * dt));
  const want = heli.alt > .6 ? gas * 28 : 0; speed += (want - speed) * Math.min(1, dt * 1.2);
  if (heli.alt > .6) heli.a += turn * dt * 1.5;
  const nx = heli.x + Math.sin(heli.a) * speed * dt, ny = heli.y - Math.cos(heli.a) * speed * dt;
  // high enough to clear the roofs, or blocked by them
  const tall = (x, y) => boxes.some(b => heli.alt < (b.h || 13) && x > b.x0 - 2 && x < b.x1 + 2 && y > b.z0 - 2 && y < b.z1 + 2);
  if (!tall(nx, ny) || tall(heli.x, heli.y)) { heli.x = Math.max(-EDGE, Math.min(EDGE, nx)); heli.y = Math.max(-EDGE, Math.min(EDGE, ny)); story.flown += Math.abs(speed) * dt; } else speed = 0;
  if (pedal < 0) { const roof = Math.max(0, ...boxes.filter(b => heli.x > b.x0 - 1.5 && heli.x < b.x1 + 1.5 && heli.y > b.z0 - 1.5 && heli.y < b.z1 + 1.5).map(b => b.h || 13)); if (roof > 2 && heli.alt < roof) heli.alt = roof; }
  yaw = heli.a; hero.x = heli.x; hero.y = heli.y;
  return turn;
}
function board() { sfx.door(); driving = true; vehicle = 'heli'; view = 0; speed = 0; pedal = 0; goal = null; yaw = camYaw = heli.a; camDist = 12; camPitch = .3; hero.x = heli.x; hero.y = heli.y; note('Flew the helicopter'); toast('Hold Up to take off. Push the pad to fly.'); home(); }

/* ---------- what can be done where you are ---------- */
const near2 = (a, b, r) => Math.hypot(a.x - b.x, a.y - b.y) < r;
function findPrompt() {
  if (praying) return null;
  const social = lifePrompt(); if (social) return social;
  if (room) return room.spots.find(s => near2(hero, s, s.r)) || null;
  if (driving) {
    const wash = LANDMARKS.find(l => l.name === 'carwash');
    if (vehicle === 'car' && near2(car, front(wash), 7)) return { label: 'Wash the car, KSh 50', run: () => { if (pay(50, 'Washed the car')) { washT = 3; speed = 0; } } };
    return null;
  }
  if (near2(hero, heli, 4.5) && heli.alt < .5) return { label: 'Fly the helicopter', run: board };
  const market = LANDMARKS.find(l => l.name === 'market');
  if (near2(hero, front(market), 5)) return { label: 'Buy fruit, KSh 20', run: () => { if (pay(20, 'Bought fruit at the market')) doing('eat'); } };
  const door = doors.find(d => near2(hero, d, 3.6));
  return door ? { label: `Go into ${NAMES[door.type]}`, run: () => enter(door) } : null;
}
const drops = Array.from({ length: 40 }, () => { const m = new THREE.Mesh(new THREE.SphereGeometry(.05, 6, 5), new THREE.MeshBasicMaterial({ color: 0xcdeeff })); m.visible = false; scene.add(m); return m; });
function placesUpdate(dt) {
  // helicopter
  const flying = driving && vehicle === 'heli';
  copter.position.set(heli.x, heli.alt, heli.y); copter.rotation.set(flying && heli.alt > .6 ? speed / 28 * .18 : 0, Math.PI - heli.a, 0);
  if (flying) { rotor.rotation.y += dt * 30; tailRotor.rotation.x += dt * 40; if ((chopT -= dt) <= 0) { chopT = .11; if (live()) { noise(ac.currentTime, .09, .35, 180); noise(ac.currentTime, .05, .1, 900); } } }
  if (driving && vehicle !== 'heli') heli.alt = 0;
  if (flying) { const d = document.querySelector('#speed'); if (d) d.textContent = `${Math.round(Math.abs(speed) * 3.6)} km/h, ${Math.round(heli.alt)} m high`; }
  // washing water
  washT = Math.max(0, washT - dt);
  drops.forEach((m, i) => { m.visible = washT > 0; if (!m.visible) return; const k = (performance.now() / 500 + i * .137) % 1; m.position.set(car.x + Math.sin(i * 2.4) * 1.4, 2.8 * (1 - k), car.y + Math.cos(i * 1.7) * 2.2); });
  if (washT > 0 && live() && Math.random() < .2) noise(ac.currentTime, .15, .1, 3000);
  // prayer: standing, bowing, prostrating, sitting
  if (praying) {
    praying.t += dt; const t = praying.t, ease = (a, b) => Math.max(0, Math.min(1, (t - a) / .8)) * Math.max(0, Math.min(1, (b - t) / .8));
    place(me, hero.x, hero.y, Math.PI); pose(me, { bow: ease(3, 6), kneel: ease(8, 17), sujud: Math.max(ease(9, 11.5), ease(13, 15.5)) });
    musicBus?.gain.setValueAtTime(0, ac.currentTime);
    if (t > 18) { praying = null; toast('May your prayer be accepted.'); }
  }
  lifeUpdate(dt);
  const p = playing && !film ? findPrompt() : null, b = document.querySelector('#act');
  prompt_ = p; if (b) { b.hidden = !p; if (p && b.textContent !== p.label) b.textContent = p.label; }
}
