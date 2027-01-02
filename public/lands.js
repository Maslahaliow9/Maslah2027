'use strict';
// Twenty places to travel to. Each is the same kind of town grid with its own sky, ground, buildings and landmark.
const L = (id, name, about, extra) => ({ id, name, about, sky: 0x5fa8ee, haze: 0xcfe6fb, sun: 0xfff0d8, ground: 'sand', tree: 'acacia', trees: 110, style: ['family', 'shop', 'family', 'work', 'family', 'shop'], back: 'hills', ...extra });
const CITY = ['tower', 'tower', 'shop', 'tower', 'shop', 'tower'];
const LANDS = [
  L('home', 'Maslah City', 'Your home town, with the grand mosque', { home: true }),
  L('market', 'Market Town', 'Busy stalls and umbrellas', { style: ['stall', 'shop', 'stall', 'work', 'stall', 'family'], tree: 'leaf', trees: 70 }),
  L('village', 'Hill Village', 'Iron roofs, green hills, dusty paths', { ground: 'green', road: 'dirt', style: ['hut', 'hut', 'family', 'hut', 'work', 'hut'], tree: 'leaf', trees: 220, back: 'green', goats: true }),
  L('farm', 'The Farm', 'Red barns and a windmill', { ground: 'green', style: ['barn', 'none', 'hut', 'none', 'barn', 'none'], tree: 'leaf', trees: 90, back: 'green', goats: true }),
  L('forest', 'Forest Road', 'Tall trees on every side', { ground: 'green', style: ['none', 'none', 'hut', 'none', 'none', 'none'], tree: 'leaf', trees: 650, back: 'green' }),
  L('kili', 'Kilimanjaro', 'Acacias under the snowy mountain', { ground: 'savanna', style: ['hut', 'none', 'none', 'hut', 'none', 'none'], trees: 260, back: 'kili', goats: true }),
  L('desert', 'Desert Highway', 'A long straight road', { style: ['none', 'none', 'none', 'work', 'none', 'none'], tree: 'none', trees: 0, back: 'flat' }),
  L('dunes', 'Sunset Dunes', 'Gold sand and camels', { sky: 0xd9601f, haze: 0xffc56b, sun: 0xffa552, style: ['none', 'none', 'none', 'none', 'none', 'none'], tree: 'none', trees: 0, back: 'dunes', disc: true }),
  L('coast', 'Sunset Beach', 'Palms, waves and boats', { sky: 0x8a6bb0, haze: 0xffb47a, sun: 0xffb070, sea: true, style: ['villa', 'none', 'villa', 'work', 'none', 'villa'], tree: 'palm', trees: 150, disc: true, back: 'flat' }),
  L('islands', 'Island Villas', 'Walk out over clear water', { sea: true, sand: 0xf2e2bd, style: ['villa', 'none', 'villa', 'none', 'villa', 'none'], tree: 'palm', trees: 130, back: 'flat' }),
  L('avenue', 'Palm Avenue', 'A bright city of palms', { style: ['tower', 'shop', 'shop', 'family', 'tower', 'shop'], tree: 'palm', trees: 120, back: 'city', low: true }),
  L('dubai', 'Dubai', 'The tallest tower and the fountain', { sky: 0x3f62b5, haze: 0xf2c3b0, sun: 0xffd0a0, style: CITY, tree: 'palm', trees: 90, back: 'city', lit: true, sea: true }),
  L('marina', 'Twin Towers Marina', 'City lights on the water', { sky: 0x050a24, haze: 0x1b2a5c, sun: 0x8899ff, night: true, style: CITY, tree: 'palm', trees: 60, back: 'city', sea: true }),
  L('newyork', 'New York', 'Bright screens and yellow taxis', { sky: 0x070a1f, haze: 0x2a1f52, sun: 0x9aa0ff, night: true, ground: 'pave', style: CITY, trees: 0, tree: 'none', back: 'city', cabs: true }),
  L('toronto', 'Toronto', 'The needle tower by the lake', { sky: 0x4a63b8, haze: 0xf0b6c8, sun: 0xffc8b0, ground: 'pave', style: CITY, tree: 'leaf', trees: 50, back: 'city', sea: true, lit: true }),
  L('bridge', 'Golden Bridge', 'Drive under the red bridge', { sky: 0x0d1a48, haze: 0x5a4a8a, sun: 0xffb080, ground: 'green', night: true, sea: true, style: ['family', 'none', 'shop', 'family', 'none', 'family'], tree: 'leaf', trees: 70, back: 'green' }),
  L('london', 'London', 'The great clock and red buses', { haze: 0xdde8f4, ground: 'pave', style: ['canal', 'shop', 'canal', 'shop', 'canal', 'shop'], tree: 'leaf', trees: 60, back: 'city', low: true, bus: true }),
  L('paris', 'Paris', 'The iron tower and the river', { ground: 'green', style: ['canal', 'shop', 'canal', 'work', 'canal', 'shop'], tree: 'leaf', trees: 170, back: 'flat', sea: true }),
  L('rome', 'Rome', 'The ancient arena', { sun: 0xffd9a0, ground: 'pave', style: ['family', 'canal', 'shop', 'family', 'canal', 'work'], tree: 'leaf', trees: 70, back: 'hills' }),
  L('amsterdam', 'Amsterdam', 'Narrow houses, boats and canals', { haze: 0xdcebf6, ground: 'pave', style: ['canal', 'canal', 'canal', 'shop', 'canal', 'canal'], tree: 'leaf', trees: 80, back: 'flat', sea: true })
];
let land = LANDS[0];
try { land = LANDS.find(l => l.id === localStorage.getItem('maslahland')) || land; } catch {}

/* ---------- sky, light and ground ---------- */
const GROUNDS = { sand: () => SAND, green: () => textured(painted(256, 256, (x, w, h) => grain(x, w, h, '#5d8f3a', 7000, .22), 90, 90)), savanna: () => textured(painted(256, 256, (x, w, h) => grain(x, w, h, '#b3a050', 7000, .25), 90, 90)), pave: () => textured(painted(256, 256, (x, w, h) => grain(x, w, h, '#77767c', 4000, .18), 60, 60)) };
const grounds = {};
const hex = c => '#' + c.toString(16).padStart(6, '0');
let skyTex = null;
const isDark = () => !!land.night || (!!land.home && night());
function applyMood() {
  const dark = isDark(), evening = land.home && night(), top = evening ? 0x1c2656 : land.sky, haze = evening ? 0x515c9a : land.haze;
  skyTex?.dispose(); skyTex = painted(16, 256, (x, w, h) => { const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, hex(top)); g.addColorStop(.52, hex(haze)); g.addColorStop(1, hex(haze)); x.fillStyle = g; x.fillRect(0, 0, w, h); });
  scene.background = skyTex; scene.fog.color.set(haze);
  hemi.color.set(dark ? 0xaebcff : 0xdfeeff); hemi.intensity = dark ? 1.4 : 1.5; sun.color.set(evening ? 0xffc9a0 : land.sun); sun.intensity = dark ? 1 : 2.2;
  for (const m of walls.values()) m.emissiveIntensity = dark || land.lit ? 1 : 0;
}

/* ---------- pieces ---------- */
const up = new THREE.Vector3(0, 1, 0);
function strut(material, ax, ay, az, bx, by, bz, r) {
  const a = new THREE.Vector3(ax, ay, az), d = new THREE.Vector3(bx, by, bz).sub(a), len = d.length(), q = new THREE.Quaternion().setFromUnitVectors(up, d.normalize());
  const g = cyl.clone().toNonIndexed(); g.clearGroups(); g.applyMatrix4(new THREE.Matrix4().compose(a.addScaledVector(d, len / 2), q, new THREE.Vector3(r, len, r)));
  if (!bag.has(material)) bag.set(material, []); bag.get(material).push(g);
}
const block = (x0, z0, x1, z1, h = 13) => boxes.push({ x0, z0, x1, z1, h });
const sea = (x0, z0, x1, z1) => boxes.push({ x0, z0, x1, z1, h: 2, water: true });
const basic = colour => { const k = 'b' + colour; if (!mats.has(k)) mats.set(k, new THREE.MeshBasicMaterial({ color: colour })); return mats.get(k); };
const glassWall = tint => {
  const key = 'glass' + tint;
  if (!walls.has(key)) {
    const grid = (x, w, h, lit) => { for (let f = 0; f < 4; f++) for (let c = 0; c < 6; c++) { if (lit && rnd(f * 11 + c * 3 + tint.length + tint.charCodeAt(2)) < .45) continue; x.fillStyle = lit ? '#c9a45a' : tint; x.fillRect(c * w / 6 + 3, f * h / 4 + 5, w / 6 - 6, h / 4 - 10); if (!lit) { x.fillStyle = 'rgba(255,255,255,.3)'; x.fillRect(c * w / 6 + 3, f * h / 4 + 5, w / 18, h / 4 - 10); } } };
    const m = textured(painted(256, 256, (x, w, h) => { x.fillStyle = '#c3ccd6'; x.fillRect(0, 0, w, h); grid(x, w, h, false); }));
    m.emissive.set(0xffffff); m.emissiveMap = painted(256, 256, (x, w, h) => { x.fillStyle = '#000'; x.fillRect(0, 0, w, h); grid(x, w, h, true); }); m.emissiveIntensity = 0; walls.set(key, m);
  }
  return walls.get(key);
};
const TINTS = ['#2a5f8f', '#1f6f78', '#3a4f7a', '#55708a', '#7a5a3a'];
function highRise(x, z, w, h, d, tint) {
  const m = glassWall(tint);
  for (const [dx, dz, turn, len] of [[0, d / 2, 0, w], [0, -d / 2, Math.PI, w], [w / 2, 0, Math.PI / 2, d], [-w / 2, 0, -Math.PI / 2, d]]) {
    const g = new THREE.PlaneGeometry(1, 1), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setY(i, uv.getY(i) * h / 13);
    put(g, m, x + dx, h / 2, z + dz, len, h, 1, turn);
  }
  slab(mat(0x8d9298), x, h + .2, z, w + .3, .4, d + .3); block(x - w / 2, z - d / 2, x + w / 2, z + d / 2, h + 1);
}
function palm(x, z, s = 1) {
  let px = x, py = 0; const lean = rnd(x * z) * .16 - .08;
  for (let i = 0; i < 5; i++) { put(cyl, mat(0x8a6a42), px, py + .6 * s, z, (.24 - i * .025) * s, 1.25 * s, (.24 - i * .025) * s, 0, 0, -lean); px += lean * 1.2 * s; py += 1.18 * s; }
  for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2; put(ball, mat(0x2f8b3a, { flatShading: true }), px + Math.cos(a) * 1.3 * s, py - .15 * s, z + Math.sin(a) * 1.3 * s, 1.5 * s, .12 * s, .38 * s, -a, 0, -.28); }
  posts.push({ x, y: z, r: .3 * s });
}
function leafTree(x, z, s = 1) {
  put(cyl, mat(0x5f432b), x, 1.7 * s, z, .24 * s, 3.4 * s, .24 * s);
  const green = mat([0x2f7a33, 0x3f8c34, 0x27632f][Math.floor(rnd(x + z) * 3)], { flatShading: true });
  for (const [dx, dy, dz, r] of [[0, 4.6, 0, 2.1], [-1.1, 3.6, .4, 1.4], [1.1, 3.8, -.3, 1.5], [.2, 5.8, .3, 1.3]]) put(ball, green, x + dx * s, dy * s, z + dz * s, r * s, r * .85 * s, r * s, dx + x);
  posts.push({ x, y: z, r: .35 * s });
}
const tree = (x, z, s) => land.tree === 'palm' ? palm(x, z, s) : land.tree === 'leaf' ? leafTree(x, z, s) : land.tree === 'acacia' ? acacia(x, z, s) : null;
// Extra building kinds used outside the home town.
function landBuilding(kind, x, z, ry, seed) {
  const c = Math.cos(ry), s = Math.sin(ry), at = (dx, dz) => [x + dx * c + dz * s, z - dx * s + dz * c];
  const S = (m, dx, y, dz, w, h, d) => { const [px, pz] = at(dx, dz); slab(m, px, y, pz, w, h, d, ry); };
  const P = (geo, m, dx, y, dz, sx, sy, sz, turn = 0, rx = 0, rz = 0) => { const [px, pz] = at(dx, dz); put(geo, m, px, y, pz, sx, sy, sz, ry + turn, rx, rz); };
  const solid = (w, d, dx = 0, dz = 0, h = 8) => { const [px, pz] = at(dx, dz), side = Math.abs(s) > .5, a = (side ? d : w) / 2, b = (side ? w : d) / 2; block(px - a, pz - b, px + a, pz + b, h); };
  if (kind === 'tower') { const [px, pz] = at(0, -2), h = (land.low ? 10 : 18) + Math.floor(rnd(seed + land.id.length) * (land.low ? 14 : 34)); highRise(px, pz, 9, h, 8, TINTS[seed % TINTS.length]);
    if (land.id === 'newyork') for (let k = 0; k < 2; k++) P(new THREE.PlaneGeometry(1, 1), signBoard(['DREAM BIG', 'MASLAH COLA', 'FLY AIR MASLAH', 'NIGHT SHOW', 'BIG SALE', 'HELLO KENYA'][(seed + k * 3) % 6], ['#d8232a', '#6a2cd8', '#0a8fd0', '#e0a800'][(seed + k) % 4], '#ffffff'), 0, 6 + k * 6, 2.15, 8.4, 3.6, 1);
    const own = SHOPS[seed % SHOPS.length], [sx, sz] = at(0, 2.3); put(new THREE.PlaneGeometry(1, 1), signBoard(SHOP[own].sign, SHOP[own].bg, '#ffffff'), sx, 3.2, sz, 6, 1.12, 1, ry); return own; }
  if (kind === 'canal') { for (let i = -1; i <= 1; i++) { const [px, pz] = at(i * 3, -1), h = 8 + ((seed + i + 3) % 3) * 1.2, paint = ['#8c3b2e', '#c9a06a', '#e6ded0', '#5a6b7a', '#a4553a'][(seed + i + 5) % 5];
      wallBlock(px, pz, ry, 2.95, h, 6, facade(paint, 2, 3, i === 0, '#2c3a30'), facade(paint, 2, 3, false)); put(gable, IRON('#4a4a52'), px, h, pz, 3, 1.8, 6.2, ry); } solid(9, 6, 0, -1, 11); return 'family'; }
  if (kind === 'hut') { wallBlock(...at(0, -1), ry, 6, 2.6, 4.4, facade(['#e8dfc9', '#c98f62', '#b9cfd6'][seed % 3], 3, 1, true, '#5a3a22'), facade(['#e8dfc9', '#c98f62', '#b9cfd6'][seed % 3], 2, 1, false)); P(gable, ROOFS[seed % 4], 0, 2.6, -1, 7, 1.4, 5.2); solid(6, 4.4, 0, -1); return 'family'; }
  if (kind === 'villa') { for (const dx of [-3, 3]) for (const dz of [-3, 1]) P(cyl, mat(0x6b4a2f), dx, .4, dz, .15, .8, .15); S(mat(0x8a6a48), 0, .85, -1, 7, .2, 5); wallBlock(...at(0, -1.3), ry, 6, 2.6, 4, facade('#a8784a', 3, 1, true, '#3a2414'), facade('#a8784a', 2, 1, false), .9); P(cone, mat(0x8a6a34, { flatShading: true }), 0, 4.7, -1.3, 5, 2.6, 4); solid(7, 5, 0, -1); return 'family'; }
  if (kind === 'barn') { wallBlock(...at(0, -2), ry, 8, 4, 7, facade('#a3271f', 3, 1, true, '#f1e8d8'), facade('#a3271f', 3, 1, false, '#f1e8d8')); P(gable, IRON('#c8ccd2'), 0, 4, -2, 8.8, 2.6, 7.6); solid(8, 7, 0, -2); for (let i = -4; i <= 4; i++) S(mat(0x6b4a2f), i * 2, .6, 5, .15, 1.2, .15); for (const y of [.55, 1]) S(mat(0x8a6a48), 0, y, 5, 16, .1, .08); solid(16, .3, 0, 5, 1); return null; }
  if (kind === 'stall') { for (let i = 0; i < 4; i++) { const dx = -4.5 + i * 3; P(cyl, mat(0x777777), dx, 1.3, 2, .05, 2.6, .05); P(cone, mat([0xd93a3a, 0x1f6fb2, 0xf0b62e, 0x2f8f3e][(i + seed) % 4], { side: THREE.DoubleSide }), dx, 2.75, 2, 1.6, .6, 1.6); S(mat(0x8a5a30), dx, .5, 2, 2.2, 1, 1); for (let k = 0; k < 6; k++) P(ball, mat([0xe8832a, 0x6fae3c, 0xd93a3a, 0xf0c52e, 0x8a4fd0][(i + k + seed) % 5]), dx - .85 + k * .34, 1.14, 2, .19, .17, .19); solid(2.2, 1, dx, 2, 1.5); } return null; }
  return null;
}

// London has a red double-decker bus and New York has yellow taxis.
const redBus = new THREE.Group();
{
  const red = mat(0xc8102e), pane = mat(0x22364a);
  mesh(geoBox, red, redBus, 0, 1.95, 0, 2.1, 3.1, 5.4); for (const y of [1.75, 2.9]) { mesh(geoBox, pane, redBus, 0, y, 0, 2.14, .65, 4.9); mesh(geoBox, pane, redBus, 0, y, 0, 1.85, .65, 5.44); }
  mesh(geoBox, mat(0xf2efe4), redBus, 0, 2.33, 0, 2.15, .16, 5.45);
  for (const x of [-1, 1]) for (const z of [-1.8, 1.8]) { mesh(tyre, mat(0x151518), redBus, x, .42, z, 1.2, 1.2, 1.2); }
  redBus.visible = false; scene.add(redBus);
}
const ownColours = traffic.map(t => t.m.paint.color.getHex());
function dressTraffic() {
  traffic.forEach((t, i) => t.m.paint.color.setHex(land.cabs ? 0xf5c400 : ownColours[i]));
  traffic[0].m.g.visible = !land.bus; redBus.visible = !!land.bus;
}

/* ---------- landmarks and scenery ---------- */
const monuments = {
  dubai() {
    const cx = -30, cz = -90, m = glassWall('#6f93b8');
    let y = 0; for (const [r, h] of [[9, 18], [7.4, 17], [5.8, 16], [4.2, 14], [2.8, 12], [1.6, 10]]) { const g = new THREE.CylinderGeometry(r * .92, r, h, 9, 1, true), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * Math.ceil(r), uv.getY(i) * h / 13); put(g, m, cx, y + h / 2, cz); y += h; }
    put(cone, mat(0xd8e2ec), cx, y + 9, cz, 1.2, 18, 1.2); block(cx - 9, cz - 9, cx + 9, cz + 9, 100);
    for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2, px = 30 + Math.cos(a) * 9, pz = -90 + Math.sin(a) * 9; strut(basic(0xdaf4ff), px, .2, pz, px - Math.cos(a) * 3, 5 + (i % 3), pz - Math.sin(a) * 3, .12); }
    put(cyl, mat(0x2f86bd), 30, .1, -90, 13, .15, 13); put(cyl, mat(0x66b7e0), 30, .2, -90, 5, .2, 5); block(18, -102, 42, -78, .5);
  },
  paris() {
    const iron = mat(0x6b4f36), cx = -30, cz = -90, levels = [[15, 0], [8.5, 15], [5, 30], [2.6, 46], [.7, 66]];
    for (let i = 0; i < levels.length - 1; i++) { const [w0, y0] = levels[i], [w1, y1] = levels[i + 1];
      for (const [sx, sz] of [[1, 1], [-1, 1], [-1, -1], [1, -1]]) strut(iron, cx + sx * w0, y0, cz + sz * w0, cx + sx * w1, y1, cz + sz * w1, 1.1 - i * .22);
      for (const k of [1, -1]) for (const [a, b] of [[-1, 1], [1, -1]]) { strut(iron, cx + a * w0, y0, cz + k * w0, cx + b * w1, y1, cz + k * w1, .18); strut(iron, cx + k * w0, y0, cz + a * w0, cx + k * w1, y1, cz + b * w1, .18); }
      slab(iron, cx, y1, cz, w1 * 2 + 1.6, .6, w1 * 2 + 1.6); }
    for (const [dx, dz] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) for (let i = 0; i < 10; i++) { const p = t => [cx + dx * 11.6 + (dz ? (t - .5) * 22 * dz : 0), 4 + Math.sin(t * Math.PI) * 8, cz + dz * 11.6 + (dx ? (t - .5) * 22 * dx : 0)]; strut(iron, ...p(i / 10), ...p((i + 1) / 10), .25); }
    strut(iron, cx, 66, cz, cx, 74, cz, .25);
    for (const sx of [-15, 15]) for (const sz of [-15, 15]) block(cx + sx - 2, cz + sz - 2, cx + sx + 2, cz + sz + 2, 12);
  },
  london() {
    const cx = -13, cz = -80, stone = facade('#c9a865', 2, 4, false, '#6b5428');
    wallBlock(cx, cz, 0, 7, 34, 7, stone, stone); slab(mat(0xd8b96f), cx, 38, cz, 8, 8, 8); put(cone, mat(0x3f5a4a), cx, 48, cz, 4.6, 12, 4.6, Math.PI / 4); put(cyl, mat(0xe8c35a), cx, 56, cz, .15, 4, .15);
    const face = new THREE.MeshBasicMaterial({ map: painted(256, 256, x => { x.fillStyle = '#c9a865'; x.fillRect(0, 0, 256, 256); x.fillStyle = '#fdfaf0'; x.beginPath(); x.arc(128, 128, 112, 0, 7); x.fill(); x.strokeStyle = '#1c1c1c'; x.lineWidth = 10; x.stroke(); for (let i = 0; i < 12; i++) { const a = i / 6 * Math.PI; x.beginPath(); x.moveTo(128 + Math.cos(a) * 86, 128 + Math.sin(a) * 86); x.lineTo(128 + Math.cos(a) * 104, 128 + Math.sin(a) * 104); x.stroke(); } x.beginPath(); x.moveTo(128, 128); x.lineTo(128, 48); x.moveTo(128, 128); x.lineTo(186, 150); x.stroke(); }) });
    for (const [dx, dz, t] of [[0, 4.05, 0], [0, -4.05, Math.PI], [4.05, 0, Math.PI / 2], [-4.05, 0, -Math.PI / 2]]) put(new THREE.PlaneGeometry(1, 1), face, cx + dx, 38, cz + dz, 6, 6, 1, t);
    block(cx - 4, cz - 4, cx + 4, cz + 4, 60);
    const hall = facade('#b9995a', 8, 3, false, '#5a4520'); wallBlock(-35, -84, 0, 34, 11, 12, hall, hall); slab(mat(0x6b5a3a), -35, 11.2, -84, 34.5, .4, 12.5); for (let x = -52; x <= -18; x += 4.25) for (const z of [-78, -90]) put(cone, mat(0x8a6f3e), x, 13, z, .6, 3.6, .6); block(-52, -90, -18, -78, 16);
  },
  rome() {
    const cx = -30, cz = -90, stone = mat(0xd9b27a), R = 17;
    for (let i = 0; i < 36; i++) { const a = i / 36 * Math.PI * 2, x = cx + Math.cos(a) * R, z = cz + Math.sin(a) * R, tiers = i > 20 && i < 30 ? 2 : 4;
      for (let t = 0; t < tiers; t++) { put(geoBox, stone, x, t * 4 + 1.8, z, 1.1, 3.6, 1.5, -a); const m = a + Math.PI / 36; put(geoBox, stone, cx + Math.cos(m) * R, t * 4 + 3.75, cz + Math.sin(m) * R, 1.2, .6, 3.2, -m); }
      put(geoBox, mat(0x8a6a48), cx + Math.cos(a) * (R - 2.5), tiers * 1.4, cz + Math.sin(a) * (R - 2.5), .6, tiers * 2.8, 2.4, -a); posts.push({ x, y: z, r: 1.3 }); }
    put(cyl, mat(0xc9a36a), cx, .08, cz, 12, .12, 12);
  },
  toronto() {
    const cx = -30, cz = -90, c = mat(0xc7c3bb);
    put(new THREE.CylinderGeometry(1.5, 4.5, 50, 12), c, cx, 25, cz); put(cyl, mat(0x8a8f99), cx, 52, cz, 6, 2, 6); put(cyl, basic(0xffb14a), cx, 54, cz, 6.4, 1.6, 6.4); put(dome, c, cx, 55, cz, 5.6, 3, 5.6); put(cyl, c, cx, 66, cz, 1.1, 18, 1.1); put(cyl, mat(0xd8232a), cx, 84, cz, .35, 18, .35);
    block(cx - 5, cz - 5, cx + 5, cz + 5, 96); put(cyl, mat(0xdfe4ea), 30, 3, -90, 17, 6, 17); put(dome, mat(0xffffff), 30, 6, -90, 17, 9, 17); block(13, -107, 47, -73, 16);
  },
  marina() {
    for (const cx of [-40, -20]) { let y = 0; for (const [w, h] of [[10, 26], [8, 16], [6, 12], [4, 8]]) { for (const t of [0, Math.PI / 4]) { const g = new THREE.CylinderGeometry(w / 2, w / 2, h, 4, 1, true), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 4, uv.getY(i) * h / 13); put(g, glassWall('#8fa0b0'), cx, y + h / 2, -90, 1, 1, 1, t); } y += h; } put(cone, basic(0xfff1c0), cx, y + 5, -90, 1, 10, 1); block(cx - 5, -95, cx + 5, -85, 74); }
    slab(mat(0xd8dde5), -30, 30, -90, 12, 1.6, 2.4);
  },
  newyork() {
    highRise(-13, -80, 9, 50, 9, '#3a4f7a');
    ['MASLAH CITY', 'DREAM BIG', 'FLY HIGH', '2027'].forEach((t, i) => put(new THREE.PlaneGeometry(1, 1), signBoard(t, ['#d8232a', '#0a8fd0', '#6a2cd8', '#0b0b12'][i], '#ffffff'), -13, 10 + i * 9, -75.4, 8.8, 6, 1));
  },
  bridge() {
    const red = mat(0xd1432a), glow = basic(0xffe7b0), zs = [-72, -152];
    for (const z of zs) { for (const x of [-7.5, 7.5]) { slab(red, x, 19, z, 2, 38, 2.6); block(x - 1, z - 1.3, x + 1, z + 1.3, 39); } for (const y of [10, 22, 31, 38]) slab(red, 0, y, z, 15, 1.4, 1.8); }
    for (const x of [-7.5, 7.5]) { const line = (z0, y0, z1, y1, sag) => { for (let i = 0; i < 16; i++) { const p = t => [x, y0 + (y1 - y0) * t - Math.sin(t * Math.PI) * sag, z0 + (z1 - z0) * t]; strut(red, ...p(i / 16), ...p((i + 1) / 16), .22); const [, y, z] = p(i / 16); if (y > 1.5) { strut(red, x, y, z, x, 0, z, .05); put(ball, glow, x, y, z, .25, .25, .25); posts.push({ x, y: z, r: .15 }); } } };
        line(-72, 38, -152, 38, 30); line(-22, 1, -72, 38, 5); line(-152, 38, -188, 2, 4); }
  },
  farm() {
    const cx = -13, cz = -30, steel = mat(0x777b82);
    for (const [a, b] of [[1, 1], [-1, 1], [-1, -1], [1, -1]]) { strut(steel, cx + a * 2, 0, cz + b * 2, cx + a * .4, 14, cz + b * .4, .12); strut(steel, cx + a * 1.4, 5, cz + b * 1.4, cx - b * 1.1, 8, cz + a * 1.1, .05); }
    for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2; put(geoBox, mat(0x555a62), cx + Math.cos(a) * 1.7, 14.4 + Math.sin(a) * 1.7, cz + .4, 2.3, .34, .05, 0, 0, a); } block(cx - 2, cz - 2, cx + 2, cz + 2, 17);
  }
};
// Things that stand beyond the streets: water, hills, dunes, mountains and distant towers.
function scenery() {
  if (land.sea) {
    const water = mat(land.night ? 0x10335a : land.id === 'islands' ? 0x27b8c4 : 0x2a7fb5);
    put(flat, water, 0, .06, 420, 900, 1, 584); put(flat, mat(0xe9d3a0), 0, .05, 126, 400, 1, 6);
    const walk = land.id === 'islands' || land.id === 'coast';
    if (walk) { slab(mat(0x9a7146), 30, .12, 157, 5, .1, 60); for (let z = 132; z < 186; z += 5) for (const x of [27.4, 32.6]) put(cyl, mat(0x6b4a2f), x, .6, z, .1, 1.2, .1); sea(-200, 129, 27.5, 400); sea(32.5, 129, 200, 400); sea(27, 186, 33, 400); } else sea(-200, 129, 200, 400);
    if (land.id === 'islands') for (const [x, z] of [[18, 150], [42, 162], [18, 176], [-10, 155], [60, 148]]) { for (const dx of [-2.5, 2.5]) for (const dz of [-2, 2]) put(cyl, mat(0x6b4a2f), x + dx, .6, z + dz, .15, 1.2, .15); slab(mat(0x9a7146), x, 1.25, z, 7, .2, 6); slab(mat(0xb58a55), x, 2.5, z, 5, 2.4, 4); put(cone, mat(0x8a6a34, { flatShading: true }), x, 5.1, z, 4.6, 2.8, 4); }
    for (let i = 0; i < 9; i++) { const x = -150 + i * 36 + rnd(i) * 10, z = 145 + rnd(i + 4) * 34; if (x > 10 && x < 50) continue; const c = mat([0xffffff, 0x14529c, 0xb3261e, 0x1f6b4a][i % 4]); slab(c, x, .6, z, 7, .9, 2.4); put(cone, c, x + 4.3, .6, z, .6, 1.7, 1.2, 0, 0, -Math.PI / 2); slab(mat(0xdfe6ea), x - .8, 1.5, z, 3, 1, 1.8); }
  }
  if (land.disc) { const m = new THREE.MeshBasicMaterial({ color: 0xffe9a8, fog: false }); const sunDisc = new THREE.Mesh(new THREE.SphereGeometry(14, 24, 16), m); sunDisc.position.set(-60, 30, land.sea ? 340 : -340); city.add(sunDisc); }
  if (land.back === 'hills') for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2; put(dome, mat(0x9a7a5c), Math.cos(a) * 310, -2, Math.sin(a) * 310, 60, 22 + rnd(i) * 22, 60); }
  if (land.back === 'green') for (let i = 0; i < 18; i++) { const a = i / 18 * Math.PI * 2; if (land.sea && Math.sin(a) > .3) continue; put(dome, mat(i % 2 ? 0x3f6f3a : 0x4f7f42), Math.cos(a) * 280, -3, Math.sin(a) * 280, 65, 30 + rnd(i) * 30, 65); }
  if (land.back === 'dunes') { for (let i = 0; i < 40; i++) { const a = i / 40 * Math.PI * 2, r = 215 + rnd(i) * 70; put(dome, mat(i % 2 ? 0xc47f45 : 0xd99555), Math.cos(a) * r, -1, Math.sin(a) * r, 50, 8 + rnd(i + 2) * 16, 24, rnd(i + 8) * 3); }
    for (const [x, z] of [[-30, -40], [36, -95], [-95, 35], [80, 85], [-40, 95]]) { const c = mat(0xb07b45); for (const [dx, dz] of [[-.5, .25], [.5, .25], [-.5, -.25], [.5, -.25]]) put(cyl, c, x + dx, .7, z + dz, .1, 1.4, .1); put(ball, c, x, 1.75, z, 1, .6, .5); put(ball, c, x - .1, 2.3, z, .45, .4, .38); strut(c, x + .8, 1.9, z, x + 1.35, 2.9, z, .14); put(ball, c, x + 1.55, 3, z, .32, .2, .18); posts.push({ x, y: z, r: 1 }); } }
  if (land.back === 'kili') { const m = (c) => { const k = 'far' + c; if (!mats.has(k)) mats.set(k, new THREE.MeshLambertMaterial({ color: c, fog: false })); return mats.get(k); };
    put(new THREE.CylinderGeometry(45, 220, 105, 24, 1, true), m(0x5a6f9e), 20, 50, -420); put(new THREE.CylinderGeometry(30, 78, 24, 24), m(0xf4f7fb), 20, 112, -420); }
  if (land.back === 'city') for (let i = 0; i < 44; i++) { const a = i / 44 * Math.PI * 2; if (land.sea && Math.sin(a) > .2 && land.id !== 'marina') continue; const r = 230 + rnd(i) * 60, h = 20 + rnd(i + 7) * 60; highRise(Math.cos(a) * r, Math.sin(a) * r, 16, h, 16, TINTS[i % 5]); }
}
function roadSigns() {
  const i = LANDS.indexOf(land), next = LANDS[(i + 1) % LANDS.length], prev = LANDS[(i + LANDS.length - 1) % LANDS.length];
  for (const r of ROADS) for (const [x, to, turn] of [[168, next, -Math.PI / 2], [-168, prev, Math.PI / 2]]) { const z = r + (x > 0 ? -7 : 7); put(cyl, mat(0x777b82), x, 1.6, z, .12, 3.2, .12); put(new THREE.PlaneGeometry(1, 1), signBoard(`${to.name}  ${40 + to.name.length * 13} km`, '#0b6b3a', '#ffffff'), x, 3.8, z, 6, 1.4, 1, turn); posts.push({ x, y: z, r: .2 }); }
}

/* ---------- travelling ---------- */
function travel(id, byRoad) {
  const to = LANDS.find(l => l.id === id); if (!to) return;
  if (room) leave();
  const keepRide = byRoad && driving, from = { x: hero.x, y: hero.y };
  land = to; try { localStorage.setItem('maslahland', id); } catch {}
  cityKey = null; game.job = null; clearThieves(); game.wait = 3; speed = 0; goal = null; near = null;
  if (keepRide) { const v = ride(); v.x = from.x > 0 ? -160 : 160; v.a = from.x > 0 ? Math.PI / 2 : -Math.PI / 2; hero.x = v.x; hero.y = v.y; yaw = camYaw = v.a; eye.set(v.x, 5, v.y); }
  else { driving = false; vehicle = 'car'; view = 0; Object.assign(hero, { x: 3.5, y: 14, face: Math.PI }); Object.assign(car, { x: -2.4, y: 9, a: 0 }); Object.assign(bike, { x: 4.2, y: 7, a: 0 }); camYaw = yaw = 0; camDist = 7; camPitch = .24; eye.set(3.5, 4, 22); }
  Object.assign(heli, { x: HELIPAD.x, y: HELIPAD.y, alt: 0, a: -Math.PI / 2 });
  story.visited ||= []; if (!story.visited.includes(id)) { story.visited.push(id); saveStory(); } note(`${byRoad ? 'Drove' : 'Flew'} to ${to.name}`);
  announce(`Welcome to ${to.name}`); chime(3); home();
}
function showMap() {
  sheet(`<h2>Travel</h2><p class="muted">Choose a place to fly to, or drive off the east or west end of any road.</p><div class="lands">${LANDS.map(l => `<button data-a="fly" data-id="${l.id}" class="${l === land ? 'here' : ''}"><img src="/pics/lands/${l.id}.webp" alt="" loading="lazy"><b>${l.name}</b><small>${l === land ? 'You are here' : l.about}</small></button>`).join('')}</div><div class="row"><button class="quiet" data-a="close">Close</button></div>`);
}
function flyTo(id) {
  const to = LANDS.find(l => l.id === id); close(); if (!playing) playing = true;
  if (to === land) return home();
  const card = document.createElement('div'); card.id = 'flight'; card.innerHTML = `<img src="/pics/lands/${id}.webp" alt=""><p>Flying to ${to.name}…</p>`; document.body.append(card);
  setTimeout(() => { travel(id); card.remove(); }, 2200);
}
