'use strict';
// The 3D city: streets, buildings, people, vehicles and the camera. Units are metres; "y" in game logic is the map's north-south axis.
const cv = document.querySelector('#world'), over = document.querySelector('#labels'), o2 = over.getContext('2d');
const MID = 0, ROADS = [-120, -60, 0, 60, 120], HALF = 5, EDGE = 190;
let born = null, bornAt = 0, near = null, goal = null, stick = { x: 0, y: 0 }, driving = false, vehicle = 'car', yaw = 0, speed = 0, shake = 0, walking = false;
let camYaw = 0, camPitch = .28, camDist = 7, view = 0, pedal = 0, steer = 0, fpsCount = 0, fpsTime = 0, fpsNow = 0;
const VIEWS = ['Behind', 'Driver seat', 'From above'];
const hero = { x: 3.5, y: 14, step: 0, face: 0 };
const rnd = i => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const hour = () => Number(new Intl.DateTimeFormat('en-GB', { hour: 'numeric', hourCycle: 'h23', timeZone: 'Africa/Nairobi' }).format(new Date()));
const night = () => { const h = hour(); return h >= 19 || h < 6; };

const renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: true, powerPreference: 'high-performance' });
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(60, 2, .1, 600);
const dark0 = night(), SKY = dark0 ? 0x34407a : 0x9fd0f5;
scene.background = new THREE.Color(SKY); scene.fog = new THREE.Fog(SKY, 70, 260);
const hemi = new THREE.HemisphereLight(dark0 ? 0xaebcff : 0xdfeeff, 0x8a6a48, dark0 ? 1.55 : 1.5); scene.add(hemi);
const sun = new THREE.DirectionalLight(dark0 ? 0xffc9a0 : 0xfff0d8, dark0 ? 1.1 : 2.2);
sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); Object.assign(sun.shadow.camera, { left: -35, right: 35, top: 35, bottom: -35, far: 140 }); sun.shadow.bias = -.002;
scene.add(sun, sun.target);
function size() {
  renderer.setSize(W, H, false); cam.aspect = W / H; cam.updateProjectionMatrix();
  const d = Math.min(1.75, devicePixelRatio || 1); over.width = W * d; over.height = H * d; o2.setTransform(d, 0, 0, d, 0, 0);
}
addEventListener('turned', size); size();
// Graphics quality: sharpness, shadows and how far you can see.
function applyGraphics() {
  const q = settings.quality, dpr = devicePixelRatio || 1;
  renderer.setPixelRatio(q === 'low' ? Math.min(dpr, .8) : q === 'high' ? Math.min(dpr, 2) : Math.min(dpr, 1.35));
  sun.castShadow = q !== 'low'; scene.fog.near = q === 'low' ? 45 : 80; scene.fog.far = q === 'low' ? 150 : q === 'high' ? 340 : 270; cam.far = scene.fog.far + 160; size();
}

/* ---------- materials and painted textures ---------- */
const mats = new Map();
const mat = (colour, extra) => { const key = colour + JSON.stringify(extra || ''); if (!mats.has(key)) mats.set(key, new THREE.MeshLambertMaterial({ color: colour, ...extra })); return mats.get(key); };
function painted(w, h, paint, repeatX = 1, repeatY = 1) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; paint(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeatX, repeatY); t.anisotropy = 4; return t;
}
const grain = (x, w, h, base, n, a) => { x.fillStyle = base; x.fillRect(0, 0, w, h); for (let i = 0; i < n; i++) { x.fillStyle = i % 2 ? `rgba(255,255,255,${a * rnd(i)})` : `rgba(0,0,0,${a * rnd(i + 3)})`; x.fillRect(rnd(i + 1) * w, rnd(i + 2) * h, 2, 2); } };
const textured = map => new THREE.MeshLambertMaterial({ map });
const SAND = textured(painted(256, 256, (x, w, h) => grain(x, w, h, '#c49566', 7000, .25), 90, 90));
const TAR = textured(painted(128, 256, (x, w, h) => { grain(x, w, h, '#3d3e43', 1600, .11); x.fillStyle = '#eee'; x.fillRect(5, 0, 3, h); x.fillRect(w - 8, 0, 3, h); x.fillStyle = '#f3c32c'; x.fillRect(w / 2 - 2, 20, 4, h * .5); }));
const PLAIN = textured(painted(128, 128, (x, w, h) => grain(x, w, h, '#3d3e43', 900, .11)));
const PAVE = textured(painted(128, 128, (x, w, h) => { grain(x, w, h, '#b1aca2', 900, .2); x.strokeStyle = '#8f8a80'; x.lineWidth = 2; for (let i = 0; i <= 128; i += 32) { x.strokeRect(i, 0, 32, 128); x.strokeRect(0, i, 128, 32); } }));
const walls = new Map();
// A wall painted with framed windows, a door and a darker base.
function facade(colour, cols, floors, door, trim = '#3d5a78') {
  const key = [colour, cols, floors, door, trim].join();
  if (!walls.has(key)) { walls.set(key, textured(painted(256, 128 * floors, (x, w, h) => {
    grain(x, w, h, colour, 900 * floors, .12); x.fillStyle = 'rgba(70,40,20,.35)'; x.fillRect(0, h - 22, w, 22);
    for (let f = 0; f < floors; f++) for (let c = 0; c < cols; c++) {
      const cw = w / cols, isDoor = door && f === floors - 1 && c === Math.floor(cols / 2), ww = cw * .5, wx = c * cw + cw * .25, wy = f * 128 + 34;
      if (isDoor) { x.fillStyle = trim; x.fillRect(wx, h - 92, ww, 92); x.fillStyle = 'rgba(0,0,0,.3)'; x.fillRect(wx + ww / 2 - 1, h - 92, 2, 92); x.fillStyle = '#e8c35a'; x.fillRect(wx + ww * .36, h - 48, 4, 8); continue; }
      x.fillStyle = '#efe9dc'; x.fillRect(wx - 4, wy - 4, ww + 8, 54); x.fillStyle = '#27435c'; x.fillRect(wx, wy, ww, 46); x.fillStyle = 'rgba(255,255,255,.22)'; x.fillRect(wx + 3, wy + 3, ww / 3, 40); x.fillStyle = trim; x.fillRect(wx + ww / 2 - 2, wy, 4, 46); x.fillRect(wx, wy + 21, ww, 4);
    }
  })));
    { const m = walls.get(key); m.emissiveIntensity = isDark() || land.lit ? 1 : 0; m.emissive.set(0xffffff); m.emissiveMap = painted(256, 128 * floors, (x, w, h) => { x.fillStyle = '#000'; x.fillRect(0, 0, w, h); x.fillStyle = '#b98b3a'; for (let f = 0; f < floors; f++) for (let c = 0; c < cols; c++) if (rnd(f * 7 + c + cols) > .35 && !(door && f === floors - 1 && c === Math.floor(cols / 2))) x.fillRect(c * w / cols + w / cols * .25, f * 128 + 34, w / cols * .5, 46); }); } }
  return walls.get(key);
}
const IRON = c => textured(painted(128, 128, (x, w, h) => { x.fillStyle = c; x.fillRect(0, 0, w, h); for (let i = 0; i < w; i += 8) { x.fillStyle = 'rgba(0,0,0,.22)'; x.fillRect(i, 0, 3, h); x.fillStyle = 'rgba(255,255,255,.18)'; x.fillRect(i + 4, 0, 2, h); } for (let i = 0; i < 60; i++) { x.fillStyle = 'rgba(140,70,30,.25)'; x.fillRect(rnd(i) * w, rnd(i + 9) * h, 3, 9); } }, 3, 1));
const ROOFS = [IRON('#b9bfc6'), IRON('#a4493c'), IRON('#5f7d93'), IRON('#8b9096')];
const signs = new Map();
function signBoard(text, bg, fg) {
  const key = text + bg + fg; if (!signs.has(key)) signs.set(key, paintSign(text, bg, fg)); return signs.get(key);
}
function paintSign(text, bg, fg) {
  return new THREE.MeshBasicMaterial({ map: painted(512, 96, (x, w, h) => { x.fillStyle = bg; x.fillRect(0, 0, w, h); x.fillStyle = fg; x.textAlign = 'center'; x.textBaseline = 'middle'; let s = 60; do x.font = `700 ${s--}px sans-serif`; while (x.measureText(text).width > w - 30); x.fillText(text, w / 2, h / 2 + 3); }) });
}

/* ---------- collisions ---------- */
let boxes = [], posts = [];
const hitsWall = (x, z, r, swimmer) => boxes.some(b => !(b.water && swimmer) && x > b.x0 - r && x < b.x1 + r && z > b.z0 - r && z < b.z1 + r);
const hits = (x, z, r, swimmer) => Math.abs(x) > EDGE || Math.abs(z) > EDGE || hitsWall(x, z, r, swimmer) || posts.some(p => (x - p.x) ** 2 + (z - p.y) ** 2 < (r + p.r) ** 2);

/* ---------- building the city ---------- */
// Still things are collected by material and then joined, so the phone draws them quickly.
let bag = null;
const geoBox = new THREE.BoxGeometry(1, 1, 1), tmp = new THREE.Object3D();
function put(geo, material, x, y, z, sx = 1, sy = 1, sz = 1, ry = 0, rx = 0, rz = 0) {
  tmp.position.set(x, y, z); tmp.scale.set(sx, sy, sz); tmp.rotation.set(rx, ry, rz); tmp.updateMatrix();
  const g = (geo.index ? geo.toNonIndexed() : geo.clone()).applyMatrix4(tmp.matrix); g.clearGroups();
  if (!bag.has(material)) bag.set(material, []); bag.get(material).push(g);
}
const slab = (material, x, y, z, w, h, d, ry = 0) => put(geoBox, material, x, y, z, w, h, d, ry);
function join(group) {
  for (const [material, list] of bag) { const mesh = new THREE.Mesh(mergeGeometries(list), material); mesh.castShadow = !(material === SAND || material === TAR || material === PAVE || material === PLAIN); mesh.receiveShadow = true; group.add(mesh); list.forEach(g => g.dispose()); }
}
const flat = (() => { const g = new THREE.PlaneGeometry(1, 1); g.rotateX(-Math.PI / 2); return g; })();
const cyl = new THREE.CylinderGeometry(1, 1, 1, 12), cone = new THREE.ConeGeometry(1, 1, 16), dome = new THREE.SphereGeometry(1, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), ball = new THREE.IcosahedronGeometry(1, 1);
const gable = (() => { const s = new THREE.Shape(); s.moveTo(-.5, 0); s.lineTo(.5, 0); s.lineTo(0, 1); const g = new THREE.ExtrudeGeometry(s, { depth: 1, bevelEnabled: false }); g.translate(0, 0, -.5); return g; })();
function wallBlock(x, z, ry, w, h, d, front, side, lift = 0) {
  const c = Math.cos(ry), s = Math.sin(ry), plane = new THREE.PlaneGeometry(1, 1);
  const at = (dx, dz) => [x + dx * c + dz * s, z - dx * s + dz * c];
  for (const [dx, dz, turn, len, m] of [[0, d / 2, 0, w, front], [0, -d / 2, Math.PI, w, side], [w / 2, 0, Math.PI / 2, d, side], [-w / 2, 0, -Math.PI / 2, d, side]]) { const [px, pz] = at(dx, dz); put(plane, m, px, lift + h / 2, pz, len, h, 1, ry + turn); }
}
function acacia(x, z, s = 1) {
  put(cyl, mat(0x6b4a2f), x, 1.6 * s, z, .2 * s, 3.2 * s, .2 * s);
  for (const [dx, dz] of [[-1, .3], [1, -.2], [0, -.8], [.2, .9]]) put(cyl, mat(0x6b4a2f), x + dx * .5 * s, 3.5 * s, z + dz * .5 * s, .09 * s, 1.6 * s, .09 * s, 0, dz * .7, -dx * .7);
  for (const [dx, dy, dz, r] of [[-1.5, 4.1, .4, 1.8], [1.5, 4.3, -.3, 2], [0, 4.7, -1.1, 1.7], [.3, 4.5, 1.3, 1.5]]) put(ball, mat(0x4d7a34, { flatShading: true }), x + dx * s, dy * s, z + dz * s, r * s, r * .34 * s, r * s, dx);
  posts.push({ x, y: z, r: .35 * s });
}
// Each kind of building is designed facing south (+z) and then turned to face its street.
function building(kind, x, z, ry, seed) {
  const c = Math.cos(ry), s = Math.sin(ry), at = (dx, dz) => [x + dx * c + dz * s, z - dx * s + dz * c];
  const S = (material, dx, y, dz, w, h, d) => { const [px, pz] = at(dx, dz); slab(material, px, y, pz, w, h, d, ry); };
  const P = (geo, material, dx, y, dz, sx, sy, sz, turn = 0, rx = 0) => { const [px, pz] = at(dx, dz); put(geo, material, px, y, pz, sx, sy, sz, ry + turn, rx); };
  const solid = (w, d, dx = 0, dz = 0) => { const [px, pz] = at(dx, dz), side = Math.abs(s) > .5, a = (side ? d : w) / 2, b = (side ? w : d) / 2; boxes.push({ x0: px - a, x1: px + a, z0: pz - b, z1: pz + b }); };
  const sign = (text, bg, fg, y, dz, w = 6, dx = 0) => P(new THREE.PlaneGeometry(1, 1), signBoard(text, bg, fg), dx, y, dz, w, w * .1875, 1);
  const paints = ['#e8d9b8', '#d9a577', '#cfd8d2', '#e6c9a0', '#b9cbe0', '#e0b0a0', '#f0ead8'], paint = paints[seed % paints.length];
  if (kind === 'family') {
    wallBlock(...at(0, -1), ry, 8, 3.2, 6, facade(paint, 3, 1, true, '#7a3f2a'), facade(paint, 2, 1, false));
    P(gable, ROOFS[seed % 4], 0, 3.2, -1, 8.8, 1.8, 6.8); solid(8, 6, 0, -1);
    for (const dx of [-4.6, 4.6]) S(mat(0xb08a63), dx, .55, 3.4, 3.4, 1.1, .25);
  } else if (kind === 'work') {
    wallBlock(...at(0, -1.5), ry, 7, 3, 4.5, facade('#c9a06a', 3, 1, true, '#1f5c8a'), facade('#c9a06a', 2, 1, false)); S(ROOFS[seed % 4], 0, 3.1, -1.2, 7.8, .2, 5.6);
    P(geoBox, mat(0xd8442f), 0, 2.75, 1.7, 7, .08, 2, 0, .28); sign(seed % 2 ? 'DUKA' : 'MASLAH SHOP', '#14529c', '#ffffff', 3.75, 1.15, 5);
    for (let i = 0; i < 9; i++) { const dx = -2.9 + i * .72; S(mat(0x8a5a30), dx, .45, 1.6, .6, .9, .8); P(ball, mat([0xe8832a, 0x6fae3c, 0xd93a3a, 0xf0c52e][i % 4]), dx, 1.02, 1.6, .28, .2, .28); }
    solid(7, 5.4, 0, -.9);
  } else if (kind === 'learn') {
    wallBlock(...at(0, -3), ry, 13, 3.4, 5, facade('#efe3c4', 7, 1, false, '#1d4e89'), facade('#efe3c4', 2, 1, false)); P(gable, IRON('#2f6a48'), 0, 3.4, -3, 14, 1.5, 6);
    for (const dx of [-2.6, 2.6]) S(mat(0xf3ead6), dx, 2, 3.4, .7, 4, .7);
    S(mat(0xf3ead6), 0, 4.3, 3.4, 6.2, 1.2, .5); sign('SECONDARY SCHOOL', '#ffffff', '#123d8c', 4.3, 3.67, 5.8);
    for (const dx of [-5, 5]) S(mat(0x2a5fae), dx, .7, 3.4, 3.8, 1.4, .18);
    P(cyl, mat(0xdddddd), 4.8, 3, .8, .07, 6, .07); S(mat(0x111111), 5.5, 5.75, .8, 1.3, .25, .04); S(mat(0xb22222), 5.5, 5.45, .8, 1.3, .3, .04); S(mat(0x17813c), 5.5, 5.15, .8, 1.3, .25, .04);
    solid(13, 5, 0, -3); solid(.7, .7, -2.6, 3.4); solid(.7, .7, 2.6, 3.4);
  } else if (kind === 'mosque') {
    wallBlock(...at(0, -1.5), ry, 11, 4.6, 9, facade('#f4f1e8', 5, 1, true, '#1f6b4a'), facade('#f4f1e8', 4, 1, false, '#1f6b4a')); S(mat(0xeeeade), 0, 4.8, -1.5, 11.4, .4, 9.4);
    P(cyl, mat(0xeeeade), 0, 5.5, -1.5, 3, 1.1, 3); P(dome, mat(0x1f8a5f), 0, 6, -1.5, 3, 3.2, 3); P(cyl, mat(0xe8c35a), 0, 9.6, -1.5, .06, 1, .06);
    for (const dx of [-6.4, 6.4]) { P(cyl, mat(0xf4f1e8), dx, 5.5, 2, .65, 11, .65); P(cyl, mat(0xd9d4c4), dx, 8.6, 2, .95, .3, .95); P(cone, mat(0x1f8a5f), dx, 12, 2, .8, 2, .8); solid(1.4, 1.4, dx, 2); }
    solid(11, 9, 0, -1.5);
  } else if (kind === 'hospital') {
    wallBlock(...at(0, -2), ry, 12, 6.4, 6.5, facade('#f2f4f5', 6, 2, true, '#2b6f9e'), facade('#f2f4f5', 3, 2, false)); S(mat(0xc9d2d8), 0, 6.55, -2, 12.4, .3, 6.9);
    sign('HOSPITAL', '#ffffff', '#c1121f', 5.9, 1.3, 5); S(mat(0xc1121f), 4.4, 5.9, 1.32, .9, .28, .05); S(mat(0xc1121f), 4.4, 5.9, 1.32, .28, .9, .05);
    solid(12, 6.5, 0, -2);
  } else if (kind === 'market') {
    for (let i = 0; i < 6; i++) { const dx = -4 + (i % 3) * 4, dz = -3 + Math.floor(i / 3) * 4; P(cyl, mat(0x777777), dx, 1.3, dz, .06, 2.6, .06); P(cone, mat([0xd93a3a, 0x1f6fb2, 0xf0b62e, 0x2f8f3e][i % 4], { side: THREE.DoubleSide }), dx, 2.8, dz, 1.7, .7, 1.7); S(mat(0x8a5a30), dx, .5, dz + .5, 2, 1, 1); for (let k = 0; k < 5; k++) P(ball, mat([0xe8832a, 0x6fae3c, 0xd93a3a, 0xf0c52e][(i + k) % 4]), dx - .7 + k * .35, 1.15, dz + .5, .2, .18, .2); solid(2, 1, dx, dz + .5); }
  } else if (kind === 'myhome') {
    wallBlock(...at(0, -2), ry, 10, 4, 6.5, facade('#f0e6d2', 4, 1, true, '#1d4e89'), facade('#f0e6d2', 3, 1, false)); P(gable, ROOFS[1], 0, 4, -2, 11, 2, 7.4); sign('MY HOME', '#1d4e89', '#ffffff', 3.4, 1.28, 4); solid(10, 6.5, 0, -2);
    for (const dx of [-5.6, 5.6]) S(mat(0xb08a63), dx, .6, .5, .25, 1.2, 7);
  } else if (kind === 'showroom') {
    wallBlock(...at(0, -2), ry, 11, 4.2, 6, facade('#2a2f3a', 5, 1, true, '#9fd3ff'), facade('#2a2f3a', 3, 1, false)); S(mat(0xd8232a), 0, 4.35, -2, 11.4, .3, 6.4); sign('MASLAH MOTORS', '#d8232a', '#ffffff', 3.6, 1.08, 7); solid(11, 6, 0, -2);
  } else if (kind === 'carwash') {
    S(PLAIN, 0, .05, 2, 8, .04, 8); for (const dx of [-3.6, 3.6]) for (const dz of [-1.5, 4]) { P(cyl, mat(0x2b7fc4), dx, 1.6, dz, .14, 3.2, .14); solid(.3, .3, dx, dz); } S(mat(0x2b7fc4), 0, 3.3, 1.25, 7.8, .25, 6.2); sign('CAR WASH', '#ffffff', '#12578c', 3.9, 4.35, 5);
  } else if (kind === 'helipad') {
    P(cyl, mat(0x44474f), 0, .05, 0, 5, .06, 5); for (const dx of [-1.2, 1.2]) S(mat(0xffffff), dx, .1, 0, .5, .04, 3); S(mat(0xffffff), 0, .1, 0, 2.4, .04, .5);
  } else if (kind === 'shop') {
    const floors = 2 + seed % 3; wallBlock(...at(0, -1), ry, 9, 3 * floors, 6, facade(paint, 4, floors, true), facade(paint, 3, floors, false)); S(mat(0x8d9298), 0, 3 * floors + .15, -1, 9.3, .3, 6.3);
    sign(['SAFARI HOTEL', 'TAKABA TRADERS', 'CYBER CAFE', 'TAILOR', 'MILK AND TEA'][seed % 5], ['#0f5132', '#7a1f1f', '#1b3a6b', '#4a2a6b'][seed % 4], '#ffe9a8', 2.9, 2.08, 6); solid(9, 6, 0, -1);
  }
}
const LANDMARKS = [{ name: 'myhome', label: 'My home', x: -13, y: 30, ry: Math.PI / 2 }, { name: 'mosque', label: 'Mosque', x: -30, y: -47, ry: Math.PI }, { name: 'showroom', label: 'Car showroom', x: -30, y: 47, ry: 0 }, { name: 'carwash', label: 'Car wash', x: 47, y: 30, ry: Math.PI / 2 }, { name: 'learn', label: 'School', x: -47, y: -30, ry: -Math.PI / 2 }, { name: 'helipad', label: 'Helicopter', x: 13, y: 30, ry: -Math.PI / 2 }, { name: 'market', label: 'Market', x: 30, y: 47, ry: 0 }, { name: 'hospital', label: 'Hospital', x: 47, y: -30, ry: Math.PI / 2 }];
// Every block has a building plot facing each of its four streets. The middle of town fills first.
const LOTS = [];
for (const bx of [-90, -30, 30, 90]) for (const bz of [-90, -30, 30, 90]) LOTS.push({ x: bx, y: bz + 17, ry: 0 }, { x: bx, y: bz - 17, ry: Math.PI }, { x: bx + 17, y: bz, ry: Math.PI / 2 }, { x: bx - 17, y: bz, ry: -Math.PI / 2 });
LOTS.sort((a, b) => Math.hypot(a.x - 3, a.y - 10) - Math.hypot(b.x - 3, b.y - 10));
const FREE = LOTS.filter(l => !LANDMARKS.some(m => Math.hypot(m.x - l.x, m.y - l.y) < 8));
const built = () => [];
const front = l => ({ x: l.x + Math.sin(l.ry) * 8.5, y: l.y + Math.cos(l.ry) * 8.5 });

let city = null, cityKey = null, doors = [];
function rebuild() {
  if (city) { scene.remove(city); city.traverse(o => o.geometry?.dispose()); }
  city = new THREE.Group(); bag = new Map(); boxes = []; posts = []; doors = [];
  const door = (l, type) => { if (NAMES[type]) doors.push({ type, x: l.x + Math.sin(l.ry) * 5, y: l.y + Math.cos(l.ry) * 5 }); };
  applyMood();
  const groundMat = land.ground === 'sand' ? (land.sand ? mat(land.sand) : SAND) : (grounds[land.ground] ||= GROUNDS[land.ground]());
  put(flat, groundMat, 0, -.02, land.sea ? -286 : 0, 700, 1, land.sea ? 828 : 700);
  const strip = (x, z, len, turn) => { const g = flat.clone(); const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setY(i, uv.getY(i) * len / 10); put(g, land.road === 'dirt' ? mat(0xa9754a) : TAR, x, .02, z, HALF * 2, 1, len, turn); };
  for (const r of ROADS) { if (land.sea) strip(r, -32, 316, 0); else strip(r, 0, EDGE * 2, 0); for (let i = -2; i < 2; i++) strip(i * 60 + 30, r, 50, Math.PI / 2); strip(-155, r, 60, Math.PI / 2); strip(155, r, 60, Math.PI / 2); for (const q of ROADS) put(flat, land.road === 'dirt' ? mat(0x9d6c45) : PLAIN, r, .035, q, HALF * 2, 1, HALF * 2); }
  for (const bx of [-90, -30, 30, 90]) for (const bz of [-90, -30, 30, 90]) for (const [dx, dz, w, d] of [[0, -23.5, 50, 3], [0, 23.5, 50, 3], [-23.5, 0, 3, 44], [23.5, 0, 3, 44]]) slab(PAVE, bx + dx, .05, bz + dz, w, .1, d);
  const mine = built(), taken = l => mine.find(b => b.x === l.x && b.y === l.y);
  // big landmarks need their block to themselves
  const cleared = l => !land.home && monuments[land.id] && l.y < -60 && l.y > -120 && Math.abs(l.x) < 60;
  FREE.forEach((l, i) => { const b = taken(l); if (!b && cleared(l)) return; if (b) { if (b.m.kind === 'kind') { acacia(l.x, l.y, 1.5); acacia(l.x + 4, l.y + 2, .8); } else { building(b.m.kind, l.x, l.y, l.ry, i); door(l, b.m.kind); } } else if (i % 7 === 5) tree(l.x, l.y, 1); else { const type = land.style[i % 6]; if (type === 'none') tree(l.x + rnd(i) * 6 - 3, l.y, 1); else if (['family', 'shop', 'work'].includes(type)) { building(type, l.x, l.y, l.ry, i + 1); door(l, type); } else door(l, landBuilding(type, l.x, l.y, l.ry, i + 1)); } });
  for (const l of LANDMARKS) { building(l.name, l.x, l.y, l.ry, 0); door(l, l.name); }
  for (const bx of [-90, -30, 30, 90]) for (const bz of [-90, -30, 30, 90]) if (!cleared({ x: bx, y: bz })) tree(bx + rnd(bx + bz) * 6 - 3, bz + rnd(bx - bz) * 6 - 3, .9 + rnd(bx * bz) * .5);
  for (let i = 0; i < land.trees; i++) { const x = rnd(i + 5) * 370 - 185, z = rnd(i + 60) * 370 - 185; if ((land.sea && z > 122) || cleared({ x, y: z })) continue; if (Math.max(Math.abs(x), Math.abs(z)) > 132 && ROADS.every(r => Math.abs(x - r) > 10 && Math.abs(z - r) > 10) && Math.hypot(x - 30, z - 158) > 30 && Math.hypot(x + 90, z - 158) > 32 && Math.abs(z + 158) > 16) tree(x, z, .8 + rnd(i) * .7); }
  // street lamps
  const glow = isDark() ? new THREE.MeshBasicMaterial({ color: 0xfff2b0 }) : mat(0xe8edf2);
  for (const r of ROADS) for (let x = -150; x <= 150; x += 60) { put(cyl, mat(0x5a5f66), x + 12, 2.6, r - 6, .09, 5.2, .09); slab(mat(0x5a5f66), x + 12, 5.2, r - 5.4, .12, .1, 1.3); slab(glow, x + 12, 5.12, r - 4.8, .35, .1, .5); posts.push({ x: x + 12, y: r - 6, r: .2 }); }
  if (land.home) {
  // stadium, lake and airstrip outside town
  put(flat, mat(0x2f8f3e), 30, .04, 158, 44, 1, 28);
  for (const [dx, dz, w, d] of [[0, -13, 42, .25], [0, 13, 42, .25], [-21, 0, .25, 26], [21, 0, .25, 26], [0, 0, .25, 26]]) put(flat, mat(0xffffff), 30 + dx, .06, 158 + dz, w, 1, d);
  for (const s of [-1, 1]) { for (const dz of [-3.5, 3.5]) { put(cyl, mat(0xffffff), 30 + s * 21, 1.25, 158 + dz, .1, 2.5, .1); posts.push({ x: 30 + s * 21, y: 158 + dz, r: .15 }); } slab(mat(0xffffff), 30 + s * 21, 2.5, 158, .2, .2, 7.2); }
  for (let i = 0; i < 4; i++) slab(mat(i % 2 ? 0x1f6fb2 : 0xb8bec6), 30, .4 + i * .7, 174 + i * 1.2, 36, .8, 1.4); boxes.push({ x0: 12, x1: 48, z0: 173, z1: 179 });
  put(cyl, mat(0xb08a63), -90, .03, 158, 23, .08, 16); put(cyl, mat(0x2f86bd), -90, .06, 158, 21, .1, 14.5); boxes.push({ x0: -108, x1: -72, z0: 148, z1: 168 });
  put(flat, PLAIN, 30, .045, -158, 130, 1, 13); for (let i = -60; i <= 60; i += 10) put(flat, mat(0xffffff), 30 + i, .06, -158, 4, 1, .4);
  put(cyl, mat(0xf2f2f2), -15, 1.6, -158, 1, 9, 1, 0, 0, Math.PI / 2); put(cone, mat(0xf2f2f2), -9.4, 1.6, -158, 1, 2.2, 1, 0, 0, -Math.PI / 2); slab(mat(0xd33a2c), -15, 2.2, -158, 2, .15, 13); slab(mat(0xd33a2c), -19, 2.8, -158, 1, 2, .2); boxes.push({ x0: -20, x1: -9, z0: -160, z1: -156 });
  } else monuments[land.id]?.();
  scenery(); roadSigns();
  join(city); scene.add(city); dressTraffic();
}

/* ---------- people ---------- */
const capsule = (r, len) => new THREE.CapsuleGeometry(r, len, 3, 8);
const G = { torso: capsule(.17, .34), hip: capsule(.15, .08), thigh: capsule(.085, .3), shin: capsule(.065, .32), upper: capsule(.057, .2), fore: capsule(.048, .2), head: new THREE.SphereGeometry(.14, 20, 16), hand: new THREE.SphereGeometry(.052, 8, 6), foot: new THREE.BoxGeometry(.12, .08, .27), neck: new THREE.CylinderGeometry(.055, .06, .1, 8), hair: new THREE.SphereGeometry(.147, 18, 12, 0, Math.PI * 2, 0, Math.PI * .42), scarf: new THREE.SphereGeometry(.165, 18, 14, Math.PI * .82, Math.PI * 1.36), nose: new THREE.ConeGeometry(.024, .06, 6), ear: new THREE.SphereGeometry(.028, 8, 6), drape: new THREE.CylinderGeometry(.17, .31, 1, 14, 1, true) };
const joints = { shoulder: new THREE.SphereGeometry(.075, 10, 8), elbow: new THREE.SphereGeometry(.052, 8, 6), knee: new THREE.SphereGeometry(.076, 8, 6) };
// the part of a headscarf that falls over the shoulders
G.cape = new THREE.LatheGeometry([[.08, 0], [.105, -.06], [.19, -.11], [.225, -.19], [.215, -.3]].map(([r, y]) => new THREE.Vector2(r, y)), 18);
const faces = new Map();
// Eyes, brows, lips and (for some men) a beard, painted on the front of the head.
function faceMat(skin, beard) {
  const key = skin + beard; if (!faces.has(key)) faces.set(key, textured(painted(512, 256, (x, w, h) => {
    grain(x, w, h, skin, 1500, .08); const cx = w * .25;
    for (const s of [-1, 1]) { x.fillStyle = '#fbf6ef'; x.beginPath(); x.ellipse(cx + s * 27, 118, 13, 8, 0, 0, 7); x.fill(); x.fillStyle = '#2a170c'; x.beginPath(); x.arc(cx + s * 26, 119, 6.5, 0, 7); x.fill(); x.fillStyle = '#fff'; x.fillRect(cx + s * 26, 115, 3, 3); x.strokeStyle = '#1c100a'; x.lineWidth = 5; x.beginPath(); x.moveTo(cx + s * 12, 103); x.quadraticCurveTo(cx + s * 27, 95, cx + s * 44, 104); x.stroke(); }
    if (beard) { x.fillStyle = '#17100c'; x.beginPath(); x.moveTo(cx - 46, 150); x.quadraticCurveTo(cx, 235, cx + 46, 150); x.quadraticCurveTo(cx, 190, cx - 46, 150); x.fill(); }
    x.fillStyle = '#6e2f2a'; x.beginPath(); x.ellipse(cx, 165, 19, 6, 0, 0, 7); x.fill(); x.strokeStyle = '#3d1612'; x.lineWidth = 2; x.beginPath(); x.moveTo(cx - 18, 164); x.quadraticCurveTo(cx, 169, cx + 18, 164); x.stroke();
  })));
  return faces.get(key);
}
const checks = c => textured(painted(128, 128, (x, w, h) => { x.fillStyle = c; x.fillRect(0, 0, w, h); x.fillStyle = 'rgba(255,255,255,.25)'; for (let i = 0; i < w; i += 24) { x.fillRect(i, 0, 6, h); x.fillRect(0, i, w, 6); } x.fillStyle = 'rgba(0,0,0,.25)'; for (let i = 12; i < w; i += 24) { x.fillRect(i, 0, 3, h); x.fillRect(0, i, w, 3); } }, 3, 2));
const SKINS = ['#8a5636', '#6f4128', '#9c6843', '#5c3520', '#c68a63', '#e3b491'];
// Real body shapes (see tools/bodies.py), dressed by colouring each part.
const unpack = (text, Type) => { const bin = atob(text), bytes = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i); return new Type(bytes.buffer); };
const LABELS = unpack(BODIES.label, Uint8Array), INDEX = unpack(BODIES.index, Uint16Array), SKIN_I = unpack(BODIES.skin, Uint8Array), SKIN_W = unpack(BODIES.weight, Uint8Array);
const shapes = {};
function shapeOf(name) {
  if (!shapes[name]) {
    const data = BODIES.people[name], raw = unpack(data.pos, Int16Array), g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(Float32Array.from(raw, v => v / 10000), 3)); g.setIndex(new THREE.BufferAttribute(INDEX, 1));
    g.setAttribute('skinIndex', new THREE.BufferAttribute(Uint16Array.from(SKIN_I), 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(Float32Array.from(SKIN_W, v => v / 255), 4));
    g.computeVertexNormals(); shapes[name] = g;
  }
  return shapes[name];
}
const clothed = new Map(), cloth = new THREE.MeshLambertMaterial({ vertexColors: true });
function dressed(o, name) {
  const skin = SKINS[o.skin % SKINS.length], c = v => new THREE.Color(v), S = c(skin), top = c(o.top), legs = c(o.legs), hair = c(o.hair ?? (name === 'elder' ? 0x9a9a9a : 0x15100d));
  const colours = [S, top, o.sleeves ? top : S, legs, c(o.shoes ?? 0x1c130e), o.scarf !== undefined ? c(o.scarf) : o.hat !== undefined ? c(o.hat) : hair,
    S.clone().lerp(c(o.woman ? 0x8c2a34 : 0x6e2f2a), .65), hair.clone().lerp(S, .15), o.beard ? hair : S, o.bare ? S : legs, c(0xf4efe8), c(0x24140b)];
  const key = name + colours.map(k => k.getHex()).join();
  if (!clothed.has(key)) {
    const base = shapeOf(name), g = new THREE.BufferGeometry();
    for (const a of ['position', 'normal', 'skinIndex', 'skinWeight']) g.setAttribute(a, base.attributes[a]);
    g.setIndex(base.index);
    const col = new Float32Array(LABELS.length * 3); LABELS.forEach((l, i) => colours[l].toArray(col, i * 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, .9, 0), 1.3); clothed.set(key, g);
  }
  return clothed.get(key);
}
function human(o) {
  const name = o.body || (o.woman ? (o.skin > 3 ? 'lady' : 'woman') : ['man', 'man', 'big', 'asian'][o.kind ?? 0]);
  const flesh = mat(new THREE.Color(SKINS[o.skin % SKINS.length]).getHex()), root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const data = BODIES.people[name], J = data.joints, bones = {};
  const parents = { pelvis: null, chest: 'pelvis', head: 'chest', thighL: 'pelvis', kneeL: 'thighL', armL: 'chest', elbowL: 'armL', thighR: 'pelvis', kneeR: 'thighR', armR: 'chest', elbowR: 'armR' };
  for (const n of BODIES.bones) { const b = bones[n] = new THREE.Bone(), p = parents[n], at = J[n], from = p ? J[p] : [0, 0, 0]; b.position.set(at[0] - from[0], at[1] - from[1], at[2] - from[2]); (p ? bones[p] : body).add(b); }
  const skinned = new THREE.SkinnedMesh(dressed(o, name), cloth); skinned.castShadow = true; skinned.frustumCulled = false; body.add(skinned);
  root.updateMatrixWorld(true); skinned.bind(new THREE.Skeleton(BODIES.bones.map(n => bones[n])));
  const part = (parent, geo, material, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, material); m.position.set(x, y, z); m.castShadow = true; parent.add(m); return m; };
  const { pelvis, chest, head } = bones, eye = data.eyes[0], ex = Math.abs(eye[0]), ey = eye[1] - J.head[1], ez = eye[2] - J.head[2];
  if (o.scarf !== undefined) {
    part(head, G.scarf, mat(o.scarf, { side: THREE.DoubleSide }), 0, .012, .004).scale.set(.72, .86, .8);
    part(chest, G.cape, mat(o.scarf, { side: THREE.DoubleSide }), 0, J.head[1] - J.chest[1] - .085, 0).scale.set(1.08, 1, .96);
  }
  if (o.robe !== undefined) {
    const length = J.pelvis[1] - .12, m = part(pelvis, G.drape, o.pattern ? checks(o.pattern) : mat(o.robe, { side: THREE.DoubleSide }), 0, -length / 2 + .08, .005);
    m.scale.set(o.woman ? .9 : .82, length + .06, o.woman ? .72 : .66);
  }
  const mouth = part(head, G.hand, mat(0x2a0c0a), 0, ey - .074, ez + .012); mouth.visible = false; mouth.scale.set(.3, .3, .12);
  const lids = [-1, 1].map(s => { const l = part(head, geoBox, flesh, s * ex, ey, ez + .017); l.scale.set(.026, .016, .004); l.visible = false; return l; });
  root.scale.setScalar(o.height || 1); scene.add(root);
  return { root, body, pelvis, chest, head, L: { hip: bones.thighL, knee: bones.kneeL, shoulder: bones.armL, elbow: bones.elbowL }, R: { hip: bones.thighR, knee: bones.kneeR, shoulder: bones.armR, elbow: bones.elbowR }, mouth, lids, phase: rnd(o.skin * 7 + (o.kind || 0)) * 6 };
}
// Poses a figure: walking or running legs and arms, punches, kicks, raised hands, sitting.
function pose(h, { amount = 0, phase = 0, punch = 0, kick = 0, hands = 0, sit = 0, fallen = 0, kneel = 0, bow = 0, sujud = 0 }) {
  const a = Math.min(1.4, amount);
  for (const [limb, k] of [[h.L, 0], [h.R, Math.PI]]) {
    const s = Math.sin(phase + k), c = Math.cos(phase + k);
    limb.hip.rotation.x = -s * .55 * a - sit * 1.25;
    limb.knee.rotation.x = Math.max(0, c) * .95 * a + sit * 1.4;
    limb.shoulder.rotation.x = s * .5 * a - sit * .9 - hands * 2.9;
    limb.elbow.rotation.x = -(.15 + Math.max(0, -s) * .5 * a + (a > 1 ? .9 : 0) + sit * .4);
  }
  if (punch) { h.R.shoulder.rotation.x = -1.55 * punch; h.R.elbow.rotation.x = -(1 - punch) * 1.6; h.L.elbow.rotation.x = -1.9; h.L.shoulder.rotation.x = -.5; }
  if (kick) { h.R.hip.rotation.x = -1.6 * kick; h.R.knee.rotation.x = (1 - kick) * 1.2; h.L.elbow.rotation.x = -1.2; }
  h.chest.rotation.x = a > 1 ? .22 : 0; h.chest.rotation.y = punch * .4;
  h.body.rotation.x = -fallen * Math.PI / 2; h.body.position.y = fallen * .18 + Math.abs(Math.sin(phase)) * .035 * a - sit * .06 - kneel * .72 - sit * .32;
  h.head.rotation.x = sujud * .3;
  h.mouth.visible = hands > 0 || punch > .3; h.mouth.scale.y = hands ? .75 : .35;
  const blink = (performance.now() / 1000 + h.phase) % 4 < .13 || fallen > .5; for (const l of h.lids) l.visible = blink;
  if (kneel || bow) { h.chest.rotation.x = bow * 1.45 + sujud * 1.55; for (const l of [h.L, h.R]) { l.hip.rotation.x = -kneel * 1.4; l.knee.rotation.x = kneel * 2.75; l.shoulder.rotation.x = -bow * 1.3 - kneel * .5 * (1 - sujud) - sujud * 2.5; l.elbow.rotation.x = -sujud * .5; } }
}
const place = (h, x, z, face) => { h.root.position.x = x; h.root.position.z = z; h.root.rotation.y = face; };
const me = human({ skin: 0, top: 0xf2f3f5, legs: 0x24344a, height: 1.01 });
const LOOKS = [
  { skin: 1, top: 0x2d6cb5, legs: 0x20242c }, { skin: 0, woman: true, top: 0x1c1c24, legs: 0x1c1c24, robe: 0x1c1c24, scarf: 0x1c1c24, sleeves: true },
  { skin: 2, body: 'elder', top: 0xf6f6f2, legs: 0xf6f6f2, robe: 0xf6f6f2, hat: 0xffffff, sleeves: true, beard: true }, { skin: 3, woman: true, top: 0x8c2f6b, legs: 0x8c2f6b, robe: 0x8c2f6b, scarf: 0xd99a2b, sleeves: true },
  { skin: 0, top: 0xcfd8e8, legs: 0x334455, robe: 0x2a6b52, pattern: '#2a6b52', bare: true }, { skin: 5, kind: 2, top: 0x2f8f57, legs: 0x6b6256, hair: 0x6a4520, beard: true },
  { skin: 2, woman: true, top: 0x1f7a8c, legs: 0x1f7a8c, robe: 0x1f7a8c, scarf: 0x0f3d4c, sleeves: true }, { skin: 4, kind: 3, top: 0xd0562f, legs: 0x2a2a2a },
  { skin: 5, woman: true, top: 0xe8a23a, legs: 0x2b3550, hair: 0x7a4a1c }, { skin: 1, kind: 2, top: 0x7a2230, legs: 0x1f2a44, sleeves: true },
  { skin: 4, woman: true, top: 0xffffff, legs: 0x7c2f45, hair: 0x1a1010, robe: 0xb23a5a }, { skin: 3, body: 'elder', top: 0x5a6b7a, legs: 0x3a3a3a, sleeves: true, beard: true }
];
// Townspeople walk the pavements around their block.
const folk = Array.from({ length: 22 }, (_, i) => {
  const bx = [-30, 30][i % 2], bz = [-30, 30, -90, 90][Math.floor(i / 2) % 4], dir = i % 3 ? 1 : -1, s = 23.2 - (i % 2) * .9;
  const path = [[bx - s, bz - s], [bx + s, bz - s], [bx + s, bz + s], [bx - s, bz + s]];
  const leg = i % 4, t = rnd(i), a = path[leg], b = path[(leg + dir + 4) % 4];
  return { h: human(LOOKS[i % LOOKS.length]), path, dir, next: (leg + dir + 4) % 4, x: a[0] + (b[0] - a[0]) * t, y: a[1] + (b[1] - a[1]) * t, speed: 1 + rnd(i + 3) * .7, face: 0, scared: 0, fx: 0, fy: 0, phase: i };
});
function walkFolk(dt) {
  for (const p of folk) {
    p.h.root.visible = Math.hypot(p.x - cam.position.x, p.y - cam.position.z) < 75;
    if (feel(p, dt)) continue;
    let tx, ty, v;
    if (p.scared > 0) { p.scared -= dt; const d = Math.hypot(p.x - p.fx, p.y - p.fy) || 1; tx = p.x + (p.x - p.fx) / d; ty = p.y + (p.y - p.fy) / d; v = 4.2; }
    else { [tx, ty] = p.path[p.next]; v = p.speed; if (Math.hypot(tx - p.x, ty - p.y) < .4) p.next = (p.next + p.dir + 4) % 4; }
    const dx = tx - p.x, dy = ty - p.y, d = Math.hypot(dx, dy) || 1, nx = p.x + dx / d * v * dt, ny = p.y + dy / d * v * dt;
    // people stop for you rather than walk through you
    const blocked = (!driving && Math.hypot(nx - hero.x, ny - hero.y) < .7 && p.scared <= 0) || hitsWall(nx, ny, .25);
    if (!blocked) { p.x = nx; p.y = ny; p.phase += dt * v * 3.6; p.face = Math.atan2(dx, dy); }
    place(p.h, p.x, p.y, p.face); if (p.h.root.visible) pose(p.h, { amount: blocked ? 0 : p.scared > 0 ? 1.4 : .85, phase: p.phase, hands: p.scared > 0 ? 1 : 0 });
  }
}
// Danger nearby: people scream and run from it.
let screamT = 0;
function frighten(x, y, radius) {
  let any = false;
  for (const p of folk) if (p.scared <= 0 && Math.hypot(p.x - x, p.y - y) < radius) { p.scared = 3.5; p.fx = x; p.fy = y; any = true; }
  if (any && screamT <= 0) { screamT = 1.6; sfx.scream(); }
}

/* ---------- goats ---------- */
const goats = Array.from({ length: 7 }, (_, i) => {
  const g = new THREE.Group(), white = mat(i % 2 ? 0xe9e2d6 : 0x8a6a4a), add = (geo, m, x, y, z, sx, sy, sz) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.scale.set(sx, sy, sz); o.castShadow = true; g.add(o); return o; };
  add(ball, white, 0, .55, 0, .24, .25, .42); add(ball, white, 0, .85, .45, .14, .14, .2); for (const s of [-1, 1]) { add(cone, mat(0x3a2a1c), s * .07, 1.02, .4, .03, .16, .03); add(ball, mat(0x111111), s * .1, .89, .58, .022, .022, .022); }
  const legs = [[-.13, .22], [.13, .22], [-.13, -.22], [.13, -.22]].map(([x, z]) => add(cyl, white, x, .22, z, .035, .44, .035)); scene.add(g);
  return { g, legs, x: -50 + i * 16 + rnd(i) * 5, y: 10 + rnd(i + 2) * 20, a: rnd(i) * 6, t: 0 };
});
function walkGoats(dt) {
  for (const p of goats) {
    if ((p.t -= dt) <= 0) { p.t = 2 + Math.random() * 5; p.a = Math.random() * 6.3; p.rest = Math.random() < .35; }
    const nx = p.x + Math.sin(p.a) * dt * .7, ny = p.y + Math.cos(p.a) * dt * .7;
    if (!p.rest) { if (hits(nx, ny, .4)) p.a += 2.5; else { p.x = nx; p.y = ny; } }
    p.g.position.set(p.x, 0, p.y); p.g.rotation.y = p.a; p.legs.forEach((l, i) => l.rotation.x = p.rest ? 0 : Math.sin(performance.now() / 110 + (i === 0 || i === 3 ? 0 : Math.PI)) * .4);
  }
}

/* ---------- vehicles ---------- */
const mesh = (geo, material, parent, x, y, z, sx = 1, sy = 1, sz = 1) => { const m = new THREE.Mesh(geo, material); m.position.set(x, y, z); m.scale.set(sx, sy, sz); m.castShadow = true; parent.add(m); return m; };
const tyre = (() => { const g = new THREE.CylinderGeometry(.34, .34, .26, 20); g.rotateZ(Math.PI / 2); return g; })(), rim = (() => { const g = new THREE.CylinderGeometry(.2, .2, .28, 8); g.rotateZ(Math.PI / 2); return g; })();
const sideShape = pts => { const s = new THREE.Shape(); pts.forEach(([z, y], i) => i ? s.lineTo(z, y) : s.moveTo(z, y)); return s; };
const hull = (pts, width) => { const g = new THREE.ExtrudeGeometry(sideShape(pts), { depth: width, bevelEnabled: true, bevelThickness: .06, bevelSize: .06, bevelSegments: 2 }); g.translate(0, 0, -width / 2); g.rotateY(-Math.PI / 2); return g; };
const LOWER = hull([[-2.1, .35], [-2.15, .85], [-1.5, .95], [.7, .93], [2.05, .74], [2.15, .36], [1.75, .3], [1.1, .3], [-1.1, .3], [-1.75, .3]], 1.66);
const CABIN = hull([[-1.4, .94], [-.95, 1.48], [.25, 1.48], [.9, .94]], 1.5), TOP = hull([[-1, 1.47], [-.9, 1.54], [.2, 1.54], [.34, 1.47]], 1.52);
const glass = new THREE.MeshPhongMaterial({ color: 0x223445, shininess: 90, specular: 0x99bbdd, transparent: true, opacity: .72 });
function makeCar(colour, inside = false) {
  const g = new THREE.Group(), outer = new THREE.Group(), paint = new THREE.MeshPhongMaterial({ color: colour, shininess: 70, specular: 0x555555 }); g.add(outer);
  const body = mesh(LOWER, paint, g, 0, 0, 0); mesh(CABIN, glass, outer, 0, 0, 0); mesh(TOP, paint, outer, 0, 0, 0);
  for (const x of [-.76, .76]) mesh(geoBox, paint, outer, x, 1.2, -.32, .07, .55, .1);
  const wheels = [[-.84, 1.35], [.84, 1.35], [-.84, -1.35], [.84, -1.35]].map(([x, z]) => { const turn = new THREE.Group(); turn.position.set(x, .34, z); const spin = new THREE.Group(); mesh(tyre, mat(0x151518), spin, 0, 0, 0); mesh(rim, mat(0xc9ced6), spin, 0, 0, 0); turn.add(spin); g.add(turn); return { turn, spin, front: z > 0 }; });
  for (const x of [-.55, .55]) { mesh(geoBox, new THREE.MeshBasicMaterial({ color: 0xfff6cf }), g, x, .66, 2.19, .34, .14, .04); mesh(geoBox, new THREE.MeshBasicMaterial({ color: 0xd8232a }), g, x, .74, -2.19, .34, .14, .04); }
  mesh(geoBox, mat(0xf4f4f4), g, 0, .55, -2.21, .5, .14, .02);
  const car = { g, outer, body, wheels, paint };
  if (inside) {
    const seat = new THREE.Group(); g.add(seat); car.seat = seat;
    mesh(geoBox, mat(0x22252b), seat, 0, .99, .72, 1.6, .14, .34); mesh(geoBox, mat(0x0f1114), seat, -.36, 1.08, .64, .4, .1, .1);
    mesh(geoBox, paint, seat, 0, .88, 1.5, 1.7, .1, 1.35); mesh(geoBox, mat(0x101114), seat, 0, .34, -.1, 1.7, .08, 2.2); mesh(geoBox, mat(0x181a1e), seat, 0, .65, .92, 1.7, .6, .06);
    for (const x of [-.84, .84]) { mesh(geoBox, paint, seat, x, .66, -.1, .1, .56, 2.1); mesh(geoBox, mat(0x2b2e33), seat, x * .93, .86, -.1, .06, .16, 1.9); }
    mesh(geoBox, mat(0x2b2e33), seat, .36, .6, -.55, .55, .12, .55); mesh(geoBox, mat(0x2b2e33), seat, .36, .95, -.85, .55, .75, .14);
    for (const x of [-.76, .76]) { const pillar = mesh(geoBox, mat(0x17191d), seat, x, 1.3, .55, .07, .75, .08); pillar.rotation.x = -.6; }
    mesh(geoBox, mat(0x17191d), seat, 0, 1.68, .3, 1.6, .06, .1); mesh(geoBox, mat(0x111114), seat, 0, 1.57, .34, .24, .07, .03);
    const column = new THREE.Group(); column.position.set(-.36, .93, .42); column.rotation.x = -.35; seat.add(column);
    car.wheel = new THREE.Group(); column.add(car.wheel); mesh(new THREE.TorusGeometry(.2, .028, 10, 28), mat(0x101012), car.wheel, 0, 0, 0); mesh(geoBox, mat(0x2b2e33), car.wheel, 0, 0, 0, .38, .035, .03); mesh(geoBox, mat(0x2b2e33), car.wheel, 0, -.09, 0, .035, .18, .03); mesh(new THREE.CircleGeometry(.055, 16), mat(0xc9ced6, { side: THREE.DoubleSide }), car.wheel, 0, 0, -.02);
    for (const x of [-.17, .17]) { mesh(new THREE.SphereGeometry(.045, 8, 6), mat(0x8a5636), car.wheel, x, .09, -.02); const arm = mesh(capsule(.038, .22), mat(0xf2f3f5), car.wheel, x * 1.25, -.04, -.14); arm.rotation.set(.9, 0, x * 2); }
    car.pedals = [[-.5, 0x9aa0a8], [-.24, 0x9aa0a8]].map(([x, c]) => mesh(geoBox, mat(c), seat, x, .62, .72, .13, .2, .05));
    const dial = document.createElement('canvas'); dial.width = 256; dial.height = 96; car.dial = dial.getContext('2d'); car.dialTex = new THREE.CanvasTexture(dial);
    const screen = mesh(new THREE.PlaneGeometry(.26, .098), new THREE.MeshBasicMaterial({ map: car.dialTex }), seat, -.36, 1.085, .585); screen.rotation.y = Math.PI;
    seat.visible = false;
  }
  scene.add(g); return car;
}
const myCar = makeCar(0xc4202c, true), car = { x: -2.4, y: 9, a: 0 };
const traffic = [0x1f6fb2, 0xf0b62e, 0xe9ecef, 0x2f8f3e, 0x5a3d8c].map((c, i) => ({ m: makeCar(c), road: ROADS[i], dir: i % 2 ? 1 : -1, along: -100 + i * 47, upright: i % 2 === 0, v: 7 + i }));
function driveTraffic(dt) {
  if (redBus.visible) { redBus.position.copy(traffic[0].m.g.position); redBus.rotation.y = traffic[0].m.g.rotation.y; }
  for (const t of traffic) {
    const lane = t.road + (t.upright ? -t.dir : t.dir) * 2.5, next = t.along + t.dir * t.v * dt;
    const where = a => t.upright ? { x: lane, y: a } : { x: a, y: lane };
    const ahead = where(next + t.dir * 4), near2 = [hero, driving ? car : null].some(o => o && Math.hypot(o.x - ahead.x, o.y - ahead.y) < 3.2) || folk.some(p => Math.hypot(p.x - ahead.x, p.y - ahead.y) < 2);
    if (!near2) t.along = next; if (t.along > 180) t.along = -180; if (t.along < -180) t.along = 180;
    const p = where(t.along); Object.assign(t, p); t.m.g.position.set(p.x, 0, p.y); t.m.g.rotation.y = t.upright ? (t.dir > 0 ? 0 : Math.PI) : t.dir * Math.PI / 2;
    for (const w of t.m.wheels) if (!near2) w.spin.rotation.x += t.v * dt / .34;
  }
}
function makeBike() {
  const g = new THREE.Group(), frame = mat(0x1f6fb2), wheels = [-.62, .62].map(z => { const w = new THREE.Group(); w.position.set(0, .36, z); const ring = mesh(new THREE.TorusGeometry(.33, .035, 8, 28), mat(0x17181b), w, 0, 0, 0); ring.rotation.y = Math.PI / 2; for (let i = 0; i < 4; i++) { const spoke = mesh(geoBox, mat(0xc9ced6), w, 0, 0, 0, .012, .64, .012); spoke.rotation.x = i * Math.PI / 4; } g.add(w); return w; });
  const bar = (a, b) => { const va = new THREE.Vector3(0, ...a), vb = new THREE.Vector3(0, ...b), m = mesh(cyl, frame, g, 0, 0, 0, .025, va.distanceTo(vb), .025); m.position.copy(va).add(vb).multiplyScalar(.5); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), vb.clone().sub(va).normalize()); };
  bar([.36, -.62], [.38, -.05]); bar([.36, -.62], [.82, -.2]); bar([.38, -.05], [.88, -.24]); bar([.38, -.05], [.86, .42]); bar([.82, -.2], [.86, .42]); bar([.36, .62], [1.08, .38]);
  mesh(geoBox, mat(0x111111), g, 0, .9, -.22, .12, .06, .28); mesh(geoBox, mat(0x222222), g, 0, 1.09, .38, .55, .035, .04);
  scene.add(g); return { g, wheels };
}
const myBike = makeBike(), bike = { x: 4.2, y: 7, a: 0 };
const ride = () => vehicle === 'car' ? car : vehicle === 'bike' ? bike : heli;
const who = () => driving ? ride() : hero;
// A vehicle is long, so its front, middle and back are all checked, including other cars.
const vehicleHits = (x, y, a, kind) => (kind === 'car' ? [-1.5, 0, 1.5] : [-.55, .55]).some(k => { const px = x + Math.sin(a) * k, py = y - Math.cos(a) * k, r = kind === 'car' ? .92 : .3; return hits(px, py, r) || traffic.some(t => Math.hypot(px - t.x, py - t.y) < r + 1.3) || (kind !== 'car' && Math.hypot(px - car.x, py - car.y) < 1.6) || folk.some(p => Math.hypot(px - p.x, py - p.y) < r + .25) || game.thieves.some(e => !e.down && Math.hypot(px - e.x, py - e.y) < r + .25); });

function toggleCar(kind = 'car') {
  if (driving && vehicle === 'heli' && heli.alt > .5) return toast('Land first. Hold Down.');
  sfx.door(); goal = null; speed = 0; pedal = 0; steer = 0; stick = { x: 0, y: 0 };
  if (!driving) {
    vehicle = kind; const v = ride();
    if (Math.hypot(v.x - hero.x, v.y - hero.y) > 9) {
      // bring it to the nearest road
      const rx = ROADS.reduce((a, b) => Math.abs(b - hero.x) < Math.abs(a - hero.x) ? b : a), ry = ROADS.reduce((a, b) => Math.abs(b - hero.y) < Math.abs(a - hero.y) ? b : a);
      if (Math.abs(rx - hero.x) < Math.abs(ry - hero.y)) Object.assign(v, { x: rx - 2.5, y: hero.y, a: 0 }); else Object.assign(v, { x: hero.x, y: ry + 2.5, a: Math.PI / 2 });
      for (let i = 1; i < 30 && vehicleHits(v.x, v.y, v.a, vehicle); i++) { const d = (i % 2 ? 1 : -1) * i * 1.5; if (v.a === 0) v.y = hero.y + d; else v.x = hero.x + d; }
    }
    driving = true; yaw = v.a; camYaw = v.a; camDist = kind === 'car' ? 8 : 5.5; hero.x = v.x; hero.y = v.y;
  } else {
    if (vehicle === 'heli' && heli.alt > .5) { driving = true; return toast('Land first. Hold Down.'); }
    const v = ride(); driving = false; view = 0;
    const off = vehicle === 'bike' ? .9 : 2.2, side = [-1, 1].find(s => !hits(v.x + Math.cos(v.a) * off * s, v.y + Math.sin(v.a) * off * s, .35)) || -1;
    hero.x = v.x + Math.cos(v.a) * off * side; hero.y = v.y + Math.sin(v.a) * off * side; hero.face = Math.PI - v.a; camDist = 6.5;
  }
  home();
}
const nextView = () => { view = (view + 1) % VIEWS.length; if (view === 1 && vehicle !== 'car') view = 2; toast(VIEWS[view] + ' view'); };

/* ---------- each frame ---------- */
let last = 0, stride = 0;
function drive(dt) {
  if (vehicle === 'heli') return fly(dt);
  story.driven += Math.abs(speed) * dt;
  const v = ride(), isCar = vehicle === 'car', max = isCar ? topSpeed() : 8.5;
  const gas = settings.wheel ? pedal : -stick.y, turn = settings.wheel ? steer : stick.x;
  if (gas > .15) speed += (speed < 0 ? 22 : isCar ? 9 : 4) * gas * dt;
  else if (gas < -.15) speed += (speed > 0 ? 22 : 5) * gas * dt;
  else speed -= Math.sign(speed) * Math.min(Math.abs(speed), (isCar ? 4 : 2) * dt);
  speed = Math.max(-5, Math.min(max, speed));
  const a = v.a + turn * dt * (isCar ? 1.7 : 2.2) * Math.max(-1, Math.min(1, speed / 5)) / (1 + Math.abs(speed) / 22);
  const stuck = vehicleHits(v.x, v.y, v.a, vehicle), nx = v.x + Math.sin(a) * speed * dt, ny = v.y - Math.cos(a) * speed * dt;
  if (stuck || !vehicleHits(nx, ny, a, vehicle)) { v.x = nx; v.y = ny; v.a = a; v.x = Math.max(-EDGE, Math.min(EDGE, v.x)); v.y = Math.max(-EDGE, Math.min(EDGE, v.y)); }
  else if (Math.abs(speed) > 1) { const hard = Math.min(1, Math.abs(speed) / 14); if (hard > .2) { story.crashes++; if (hard > .6) note('Had a hard crash'); sfx.crash(hard); shake = hard; navigator.vibrate?.(140 * hard); frighten(v.x, v.y, 9); } speed *= -.2; }
  else speed = 0;
  if (isCar && Math.abs(speed) > 11) frighten(v.x + Math.sin(v.a) * 6, v.y - Math.cos(v.a) * 6, 5);
  yaw = v.a; hero.x = v.x; hero.y = v.y;
  return turn;
}
function walk(dt) {
  if (praying || acting) return;
  let x = stick.x, y = stick.y, run = Math.hypot(x, y) > .92;
  if (!x && !y && goal) { const d = Math.hypot(goal.x - hero.x, goal.y - hero.y); if (d < .4) goal = null; else { const dir = Math.atan2(goal.x - hero.x, -(goal.y - hero.y)) - camYaw; x = Math.sin(dir); y = -Math.cos(dir); run = false; } }
  const m = Math.min(1, Math.hypot(x, y)); if (m < .12) return;
  // the stick is read from the camera's point of view, so pulling down walks towards you and shows your face
  yaw = camYaw + Math.atan2(x, -y);
  const v = (swimming ? .45 : 1) * (run ? 5.2 + Math.min(1.5, (story.fitness || 0) * .1) : 2.2 * Math.max(.5, m)) * dt, nx = hero.x + Math.sin(yaw) * v, ny = hero.y - Math.cos(yaw) * v;
  const blocked = (px, py) => room ? roomHits(px, py, .35) : hits(px, py, .35, true) || (Math.hypot(px - car.x, py - car.y) < 1.5) || folk.some(p => p.scared <= 0 && Math.hypot(px - p.x, py - p.y) < .55) || traffic.some(t => Math.hypot(px - t.x, py - t.y) < 1.5);
  const stuck = blocked(hero.x, hero.y), mx = stuck || !blocked(nx, hero.y), my = stuck || !blocked(hero.x, ny);
  if (mx) hero.x = nx; if (my) hero.y = ny;
  if (mx || my) story.walked += v;
  hero.face = Math.PI - yaw;
  if (mx || my) { walking = run ? 1.4 : .9; hero.step += dt * (run ? 11 : 7.5); if (Math.floor(hero.step / Math.PI) !== stride) { stride = Math.floor(hero.step / Math.PI); sfx.foot(); } } else goal = null;
}
const setLens = fov => { if (cam.fov !== fov) { cam.fov = fov; cam.updateProjectionMatrix(); } };
const look = new THREE.Vector3(), eye = new THREE.Vector3(3.5, 5, 24);
function aim(dt) {
  const t = who(), lift = driving && vehicle === 'heli' ? heli.alt : 0;
  setLens(driving && view === 1 && !film ? 74 : 60);
  if (film) {
    const a = film.at, f = a.ry === undefined ? { x: Math.sin(performance.now() / 4000) * 30, y: 30 } : { x: a.x + Math.sin(a.ry) * 17 + Math.cos(a.ry) * 5, y: a.y + Math.cos(a.ry) * 17 - Math.sin(a.ry) * 5 };
    if (film.shown !== a) { film.shown = a; eye.set(f.x + 5, 8, f.y + 5); look.set(a.x, a.sky ? 30 : 3, a.y); }
    eye.lerp(new THREE.Vector3(f.x, a.sky ? 3 : 4, f.y), Math.min(1, dt * 1.2)); look.lerp(new THREE.Vector3(a.x, a.sky ? 30 : 2.5, a.y), Math.min(1, dt * 2));
    cam.position.copy(eye); cam.lookAt(look); return;
  }
  // before you start, the camera circles the city
  if (!playing) { const a = performance.now() / 14000; cam.position.set(Math.sin(a) * 34, 13, Math.cos(a) * 34); cam.lookAt(0, 2, 0); return; }
  if (room) {
    const side = praying ? camYaw - 1.2 : camYaw, flatD = camDist * Math.cos(camPitch), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
    eye.lerp(new THREE.Vector3(clamp(t.x - Math.sin(side) * flatD, room.x0 + .3, room.x1 - .3), clamp(1.4 + Math.sin(camPitch) * camDist, .5, 3.8), clamp(t.y + Math.cos(side) * flatD, room.z0 + .3, room.z1 - .3)), Math.min(1, dt * 8)); cam.position.copy(eye); cam.lookAt(t.x, praying ? .7 : 1.3, t.y); return;
  }
  if (driving && view === 1) {
    // forward is (fx, fz); the driver sits on the right, as in Kenya
    const fx = Math.sin(car.a), fz = -Math.cos(car.a), side = .36, back = .32;
    cam.position.set(car.x - fx * back - fz * side, 1.46, car.y - fz * back + fx * side);
    look.set(cam.position.x + Math.sin(camYaw) * 10, 1.46 - camPitch * 5 - 1.1, cam.position.z - Math.cos(camYaw) * 10); cam.lookAt(look);
    return;
  }
  const pitch = driving && view === 2 ? 1.25 : camPitch, dist0 = driving && view === 2 ? 30 : camDist, height = driving ? 1.3 : 1.45;
  let dist = dist0;
  // move in closer rather than look through a wall
  while (dist > 1.8 && [.5, .75, 1].some(k => { const d = dist * Math.cos(pitch) * k; return lift + height + Math.sin(pitch) * dist * k < 7 && hitsWall(t.x - Math.sin(camYaw) * d, t.y + Math.cos(camYaw) * d, .3, true); })) dist -= .4;
  const flatD = dist * Math.cos(pitch), want = new THREE.Vector3(t.x - Math.sin(camYaw) * flatD, Math.max(.4, lift + height + Math.sin(pitch) * dist), t.y + Math.cos(camYaw) * flatD);
  eye.lerp(want, Math.min(1, dt * 12)); cam.position.copy(eye);
  if (shake > 0) cam.position.add(new THREE.Vector3((Math.random() - .5) * shake * .5, (Math.random() - .5) * shake * .5, 0));
  look.set(t.x, lift + height, t.y); cam.lookAt(look);
}
const photoCards = new Map();
function memoryPhotos() {
  for (const b of built()) {
    if (!b.m.has_photo) continue;
    let card = photoCards.get(b.m.id);
    if (card === undefined && Math.hypot(b.x - hero.x, b.y - hero.y) < 30) { photoCards.set(b.m.id, null); api('/memories/' + b.m.id).then(r => {
      const tex = new THREE.TextureLoader().load(r.memory.photo); tex.colorSpace = THREE.SRGBColorSpace;
      const g = new THREE.Group(), at = front(b); mesh(geoBox, mat(0x5a3722), g, 0, .6, 0, .12, 1.2, .12); mesh(geoBox, mat(0xffffff), g, 0, 1.75, 0, 1.4, 1.4, .06); mesh(new THREE.PlaneGeometry(1.25, 1.25), new THREE.MeshBasicMaterial({ map: tex }), g, 0, 1.75, .04);
      g.position.set(at.x + Math.cos(b.ry) * 4.5, 0, at.y - Math.sin(b.ry) * 4.5); g.rotation.y = b.ry; scene.add(g); photoCards.set(b.m.id, g);
    }).catch(() => photoCards.delete(b.m.id)); }
  }
  for (const [id, g] of photoCards) if (g && !memories.some(m => m.id === id)) { scene.remove(g); photoCards.delete(id); }
}
const project = (x, y, z) => { const v = new THREE.Vector3(x, y, z), d = v.distanceTo(cam.position); v.project(cam); return v.z > 1 ? null : [(v.x + 1) * W / 2, (1 - v.y) * H / 2, d]; };
let dialShown = -1;
function update(dt, now) {
  const key = land.id + memories.map(m => m.id).join(); if (key !== cityKey) { cityKey = key; rebuild(); }
  screamT -= dt; walking = 0;
  let turn = 0;
  if (playing && !film) { if (driving) turn = drive(dt); else walk(dt); if (!room) gameUpdate(dt); else hud();
    const n = !driving && !room && built().find(b => { const f = front(b); return Math.hypot(f.x - hero.x, f.y - hero.y) < 5; }) || null;
    if (n?.m.id !== near?.m.id) { near = n; const b = document.querySelector('#open'); if (b) { b.hidden = !n; if (n) b.textContent = 'Open: ' + n.m.title.slice(0, 22); } }
    // while you drive, the camera settles back behind you
    if (driving && !drag && Math.abs(speed) > 1) { let off = yaw - camYaw; off = Math.atan2(Math.sin(off), Math.cos(off)); camYaw += off * Math.min(1, dt * 3); }
  }
  shake = Math.max(0, shake - dt * 2.5);
  walkFolk(dt); walkGoats(dt); driveTraffic(dt); gameActors(dt);
  if (playing && !film && driving && vehicle !== 'heli' && Math.abs(hero.x) > 182) { const i = LANDS.indexOf(land); travel(LANDS[(i + (hero.x > 0 ? 1 : LANDS.length - 1)) % LANDS.length].id, true); }
  goats.forEach(g => g.g.visible = !!(land.home || land.goats));
  myCar.g.position.set(car.x, 0, car.y); myCar.g.rotation.y = Math.PI - car.a;
  const inside = driving && vehicle === 'car' && view === 1; myCar.outer.visible = myCar.body.visible = !inside; myCar.seat.visible = inside; document.body.classList.toggle('seat', inside);
  if (driving && vehicle === 'car') {
    for (const w of myCar.wheels) { w.spin.rotation.x += speed * dt / .34; if (w.front) w.turn.rotation.y = -turn * .45; }
    myCar.wheel.rotation.z = turn * 1.3;
    const g = settings.wheel ? pedal : -stick.y; myCar.pedals[1].rotation.x = g < -.15 ? .5 : 0; myCar.pedals[0].rotation.x = g > .15 ? .5 : 0;
    const kmh = Math.round(Math.abs(speed) * 3.6); if (kmh !== dialShown) { dialShown = kmh; const d = myCar.dial; d.fillStyle = '#05070a'; d.fillRect(0, 0, 256, 96); d.fillStyle = '#6fe0ff'; d.font = '700 56px sans-serif'; d.textAlign = 'center'; d.fillText(kmh + ' km/h', 128, 68); myCar.dialTex.needsUpdate = true; }
    const dash = document.querySelector('#speed'); if (dash) dash.textContent = kmh + ' km/h';
  }
  myBike.g.position.set(bike.x, 0, bike.y); myBike.g.rotation.y = Math.PI - bike.a;
  const onBike = driving && vehicle === 'bike'; if (onBike) for (const w of myBike.wheels) w.rotation.x += speed * dt / .36;
  me.root.visible = !(driving && vehicle !== 'bike');
  if (onBike) { place(me, bike.x - Math.sin(bike.a) * .22, bike.y + Math.cos(bike.a) * .22, Math.PI - bike.a); hero.step += speed * dt * 2.2; pose(me, { sit: .85, amount: .7, phase: hero.step }); me.root.position.y = .06; }
  else if (!praying && !acting && !swimming) { place(me, hero.x, hero.y, hero.face); me.root.position.y = 0; const s = game.swing, k = s ? Math.sin((1 - s.t / .25) * Math.PI) : 0; pose(me, { amount: walking, phase: hero.step, punch: s && !s.kick ? k : 0, kick: s?.kick ? k : 0 }); }
  memoryPhotos();
  placesUpdate(dt);
  weather(dt);
  aim(dt);
  const t = who(); sun.position.set(t.x + 25, 45, t.y + 18); sun.target.position.set(t.x, 0, t.y);
  soundscape(dt, night(), driving && vehicle === 'car' ? speed * 28 : 0, goats.some(p => Math.hypot(p.x - hero.x, p.y - hero.y) < 7));
}
function frame(now) {
  if (now - last < 1000 / settings.fps - 4) return requestAnimationFrame(frame);
  fpsCount++; if (now - fpsTime > 1000) { fpsNow = Math.round(fpsCount * 1000 / (now - fpsTime)); fpsCount = 0; fpsTime = now; }
  const dt = Math.min(.05, (now - last) / 1000) || .016; last = now;
  // Nothing moves or draws behind an open screen, which saves battery.
  if (document.querySelector('#sheet').hidden) {
    update(dt, now); renderer.render(scene, cam);
    o2.clearRect(0, 0, W, H);
    if (playing && !film && !room) { o2.font = '700 13px Karla,sans-serif'; o2.textAlign = 'center'; o2.lineWidth = 4;
      for (const b of [...built().map(b => ({ x: b.x, y: b.y, t: b.m.title })), ...LANDMARKS.map(l => ({ x: l.x, y: l.y, t: l.label }))]) { const p = project(b.x, 7.5, b.y); if (p && p[2] < 55) { const label = b.t.length > 24 ? b.t.slice(0, 23) + '…' : b.t; o2.strokeStyle = '#1a1020cc'; o2.strokeText(label, p[0], p[1]); o2.fillStyle = '#fff'; o2.fillText(label, p[0], p[1]); } }
      for (const p of folk) if (p.scared > 2.4) { const s = project(p.x, 2.2, p.y); if (s && s[2] < 30) { o2.strokeStyle = '#1a1020'; o2.strokeText('Aaah!', s[0], s[1]); o2.fillStyle = '#ffd34d'; o2.fillText('Aaah!', s[0], s[1]); } }
    }
    gameHUD(); if (!room) drawBubbles();
    if (settings.showFps) { o2.font = '700 12px monospace'; o2.textAlign = 'left'; o2.fillStyle = '#7dff9a'; o2.fillText(fpsNow + ' FPS', 12, H - 6); }
  }
  requestAnimationFrame(frame);
}

/* ---------- touch, mouse and keys ---------- */
let drag = null; const touches = new Map(); let pinch = 0;
cv.addEventListener('pointerdown', e => { if (!playing || film) return; cv.setPointerCapture(e.pointerId); touches.set(e.pointerId, e); if (touches.size === 1) { const p = at(e); drag = { x: p.x, y: p.y, lx: p.x, ly: p.y, moved: false }; } else { const [a, b] = [...touches.values()]; pinch = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY); } });
cv.addEventListener('pointermove', e => {
  if (!touches.has(e.pointerId)) return; touches.set(e.pointerId, e);
  if (touches.size > 1) { const [a, b] = [...touches.values()], d = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY); camDist = Math.max(2.5, Math.min(18, camDist * pinch / (d || 1))); pinch = d; if (drag) drag.moved = true; return; }
  if (!drag) return; const p = at(e), gain = settings.look / 100; if (Math.hypot(p.x - drag.x, p.y - drag.y) > 8) drag.moved = true;
  if (drag.moved) { camYaw += (p.x - drag.lx) * .007 * gain; camPitch = Math.max(-.05, Math.min(1.2, camPitch + (p.y - drag.ly) * .005 * gain)); goal = null; } drag.lx = p.x; drag.ly = p.y;
});
const release = e => {
  if (!touches.delete(e.pointerId) || touches.size) return; const d = drag; drag = null; if (!d || d.moved || driving || e.type !== 'pointerup') return;
  const c = at(e);
  for (const b of built()) { const p = project(b.x, 2.5, b.y); if (p && p[2] < 45 && Math.hypot(p[0] - c.x, p[1] - c.y) < 500 / p[2] + 30) return openMemory(b.m.id); }
  const ray = new THREE.Raycaster(); ray.setFromCamera(new THREE.Vector2(c.x / W * 2 - 1, 1 - c.y / H * 2), cam);
  const hit = ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), new THREE.Vector3()); if (hit && hit.distanceTo(cam.position) < 40) goal = { x: hit.x, y: hit.z };
};
cv.addEventListener('pointerup', release); cv.addEventListener('pointercancel', release);
cv.addEventListener('wheel', e => camDist = Math.max(2.5, Math.min(18, camDist + e.deltaY * .01)), { passive: true });
const keys = {};
const keyPad = () => { stick = { x: (keys.ArrowRight ? 1 : 0) - (keys.ArrowLeft ? 1 : 0), y: (keys.ArrowDown ? 1 : 0) - (keys.ArrowUp ? 1 : 0) }; if (driving) { steer = stick.x; pedal = -stick.y; } };
addEventListener('keydown', e => { if (!document.querySelector('#sheet').hidden || !e.key.startsWith('Arrow')) return; keys[e.key] = 1; keyPad(); });
addEventListener('keyup', e => { if (!e.key.startsWith('Arrow')) return; delete keys[e.key]; keyPad(); });
