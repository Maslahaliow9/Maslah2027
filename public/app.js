'use strict';
const $ = s => document.querySelector(s);
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const KIND = { learn: 'Something I learned (a school)', family: 'Time with family (a home)', work: 'Work I finished (a market stall)', kind: 'A kind deed (a tree)', dream: 'A big dream (a star)' };
const LINE = { welcome: 'Welcome to my city.', year: 'This is my year, 2027.', building: 'A new building has grown.', learn: 'I learned something new.', family: 'Time with my family.', work: 'Work well done.', kind: 'A kind deed, a new tree.', dream: 'A new star for my dream.', morning: 'Good morning.', night: 'Good night.', thanks: 'Thank you for visiting. Come again.' };
const PIC = { walker: 'Person who walks (full body, standing)', learn: 'School', family: 'Home', work: 'Market stall', kind: 'Tree', well: 'Well', camel: 'Cow or camel', goat: 'Goat' };
const pics = {}, photos = {};
const picture = src => { const i = new Image(); i.src = src; return i; };
// Pictures that come with the app. The keeper can replace any of them.
const BUILTIN = { walker: 'man', learn: 'school', family: 'home', work: 'duka', kind: 'tree', camel: 'cow', goat: 'goat' };
const stock = Object.fromEntries(['man', 'man2', 'woman', 'school', 'home', 'duka', 'tree', 'cow', 'goat', 'mosque', 'market', 'hospital', 'sand'].map(n => [n, picture(`/pics/${n}.webp`)]));
const ready = i => i?.complete && i.naturalWidth;
let user = null, memories = [], stars = [], voice = {}, film = null, keeperPhoto = null;

async function api(path, method = 'GET', body) {
  let r;
  try { r = await fetch('/api' + path, { method, headers: body ? { 'content-type': 'application/json' } : {}, body: body ? JSON.stringify(body) : undefined }); }
  catch { throw new Error('No connection. Check your internet and try again.'); }
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(d.error || 'Something went wrong.');
  return d;
}
let toastT; const toast = m => { $('#toast').textContent = m; clearTimeout(toastT); toastT = setTimeout(() => $('#toast').textContent = '', 4000); };

/* ---------- sound: everything is made in the browser, so nothing extra is downloaded ---------- */
let ac, speaking, master, musicBus, engine, muted = false;
try { muted = localStorage.getItem('muted') === '1'; } catch {}
const NOTE = n => 220 * 2 ** (n / 12);
function tone(freq, at, length, level, type = 'sine', out = master, slide) {
  const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(freq, at); if (slide) o.frequency.exponentialRampToValueAtTime(slide, at + length);
  g.gain.setValueAtTime(.0001, at); g.gain.exponentialRampToValueAtTime(level, at + .015); g.gain.exponentialRampToValueAtTime(.0001, at + length); o.connect(g); g.connect(out); o.start(at); o.stop(at + length + .05);
}
let hiss;
function noise(at, length, level, freq, out = master) {
  if (!hiss) { hiss = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = hiss.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
  const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = hiss; f.type = 'bandpass'; f.frequency.value = freq; g.gain.setValueAtTime(level, at); g.gain.exponentialRampToValueAtTime(.0001, at + length); s.connect(f); f.connect(g); g.connect(out); s.start(at, Math.random() * .5); s.stop(at + length);
}
// A gentle four-chord tune with a hand drum, written for this city.
const CHORDS = [[0, 3, 7], [-4, 0, 3], [3, 7, 10], [-2, 2, 5]];
const TUNE = [12, null, 15, 17, 19, null, 17, 15, 12, null, 10, 12, 15, null, null, null, 19, null, 22, 19, 17, null, 15, 17, 12, null, 10, 7, 12, null, null, null];
let step = 0, nextAt = 0;
function schedule() {
  if (!ac || ac.state !== 'running') return;
  if (nextAt < ac.currentTime) nextAt = ac.currentTime + .05;
  while (nextAt < ac.currentTime + .6) {
    const chord = CHORDS[Math.floor(step / 8) % 4], beat = step % 8;
    if (beat === 0) for (const n of chord) tone(NOTE(n), nextAt, 2.5, .05, 'triangle', musicBus);
    if (beat === 0 || beat === 5) tone(NOTE(chord[0] - 12), nextAt, .5, .16, 'sine', musicBus);
    if (beat === 0 || beat === 3 || beat === 6) tone(130, nextAt, .18, .18, 'sine', musicBus, 60);
    noise(nextAt, beat % 2 ? .09 : .04, beat % 2 ? .06 : .03, 6500, musicBus);
    const m = TUNE[step % TUNE.length]; if (m !== null) { tone(NOTE(m), nextAt, .55, .09, 'sine', musicBus); tone(NOTE(m + 12), nextAt, .25, .018, 'sine', musicBus); }
    nextAt += .31; step++;
  }
}
function startSound() {
  if (ac) { if (ac.state === 'suspended' && !document.hidden) ac.resume(); return; }
  try {
    ac = new (window.AudioContext || window.webkitAudioContext)();
    master = ac.createGain(); master.gain.value = muted ? 0 : 1; master.connect(ac.destination);
    musicBus = ac.createGain(); musicBus.gain.value = .75; musicBus.connect(master);
    const o = ac.createOscillator(), f = ac.createBiquadFilter(), g = ac.createGain(); o.type = 'sawtooth'; o.frequency.value = 45; f.type = 'lowpass'; f.frequency.value = 260; g.gain.value = 0; o.connect(f); f.connect(g); g.connect(master); o.start(); engine = { o, f, g };
    setInterval(schedule, 150); schedule();
  } catch {}
}
addEventListener('pointerdown', startSound); addEventListener('keydown', startSound);
document.addEventListener('visibilitychange', () => { if (!ac) return; document.hidden ? ac.suspend() : ac.resume(); });
const live = () => ac && ac.state === 'running';
const sfx = {
  tap: () => live() && tone(660, ac.currentTime, .09, .12, 'triangle', master, 990),
  foot: () => live() && noise(ac.currentTime, .07, .22, 700),
  door: () => live() && (tone(120, ac.currentTime, .16, .3, 'square', master, 60), noise(ac.currentTime, .1, .2, 1800)),
  horn: () => live() && [311, 392].forEach(f => tone(f, ac.currentTime, .45, .14, 'square')),
  crash: hard => live() && (noise(ac.currentTime, .45, .7 * hard, 900), noise(ac.currentTime, .25, .5 * hard, 3200), tone(90, ac.currentTime, .4, .6 * hard, 'sine', master, 35)),
  bleat: () => live() && [0, .09, .18].forEach((d, i) => tone(520 - i * 20, ac.currentTime + d, .1, .05, 'sawtooth')),
  bird: () => live() && [0, .11, .24].forEach(d => tone(2200 + Math.random() * 900, ac.currentTime + d, .08, .035, 'sine', master, 3200))
};
// Called every frame: the engine follows the car, and now and then the city makes its own noises.
let quietFor = 2;
function soundscape(dt, dark, speed, goatNear) {
  if (!live()) return;
  engine.g.gain.setTargetAtTime(driving ? .11 + Math.abs(speed) / 6000 : 0, ac.currentTime, .1);
  engine.o.frequency.setTargetAtTime(42 + Math.abs(speed) * .13, ac.currentTime, .08); engine.f.frequency.setTargetAtTime(220 + Math.abs(speed) * .9, ac.currentTime, .1);
  musicBus.gain.setTargetAtTime(speaking && !speaking.paused ? .18 : .75, ac.currentTime, .3);
  if ((quietFor -= dt) > 0) return;
  quietFor = 3 + Math.random() * 5;
  if (goatNear) sfx.bleat(); else if (dark) [0, .07, .14, .21].forEach(d => tone(4200, ac.currentTime + d, .03, .02)); else sfx.bird();
}
function mute() {
  muted = !muted; try { localStorage.setItem('muted', muted ? '1' : '0'); } catch {}
  startSound(); if (master) master.gain.value = muted ? 0 : 1; if (muted) speaking?.pause(); label();
}
const label = () => { const b = $('#snd'); b.textContent = muted ? 'Sound off' : 'Sound on'; b.setAttribute('aria-pressed', !muted); };
function chime(n = 0) { startSound(); if (!live()) return; [0, 4, 7, 12].forEach((s, i) => tone(392 * 2 ** ((s + n) / 12), ac.currentTime + i * .12, .7, .12)); }
function say(key) { if (!voice[key] || muted) return false; speaking?.pause(); speaking = new Audio(voice[key]); speaking.play().catch(() => {}); return true; }

/* ---------- the 3D town ---------- */
const cv = $('#world'), over = $('#labels'), o2 = over.getContext('2d'), gl = cv.getContext('webgl', { antialias: true });
const SIZE = 6000, MID = 2700, ROADS = [900, 1800, 2700, 3600, 4500], HALF = 120;
let W = 0, H = 0, born = null, bornAt = 0, near = null, goal = null, stick = { x: 0, y: 0 }, driving = false, yaw = 0, drag = null;
const hero = { x: MID + 55, y: MID + 430, step: 0 }, car = { x: MID - 55, y: MID + 330, a: 0 };
const rnd = i => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const hour = () => Number(new Intl.DateTimeFormat('en-GB', { hour: 'numeric', hourCycle: 'h23', timeZone: 'Africa/Nairobi' }).format(new Date()));
const night = () => { const h = hour(); return h >= 19 || h < 6; };

// Building plots line both sides of every east-west street; the nearest to the centre fill first.
const LOTS = [];
for (const r of ROADS) for (let k = 0; k < 6; k++) for (const off of [270, 630]) for (const dir of [1, -1]) LOTS.push({ x: k * 900 + off, y: r - 290 * dir, dir });
LOTS.sort((a, b) => Math.hypot(a.x - MID, a.y - MID) - Math.hypot(b.x - MID, b.y - MID) || b.dir - a.dir || a.x - b.x);
const LANDMARKS = ['mosque', 'duka', 'hospital', 'market'].map((name, i) => ({ name, ...LOTS[[2, 5, 4, 7][i]], h: [330, 210, 220, 230][i] }));
const FREE = LOTS.filter(l => !LANDMARKS.some(m => m.x === l.x && m.y === l.y));
const spot = i => { const l = FREE[i % FREE.length]; return { ...l, y: l.y - l.dir * 170 * Math.floor(i / FREE.length) }; };
const built = () => memories.filter(m => m.kind !== 'dream').map((m, i) => ({ m, ...spot(i) }));

const VS = 'attribute vec3 p;attribute vec2 t;uniform mat4 m;varying vec2 v;varying float d;void main(){gl_Position=m*vec4(p,1.);v=t;d=gl_Position.w;}';
const FS = 'precision mediump float;uniform sampler2D s;uniform vec4 c;uniform vec3 fog;uniform float far,dim,cut;varying vec2 v;varying float d;void main(){vec4 x=texture2D(s,v)*c;if(x.a<cut)discard;x.rgb*=dim;x.rgb=mix(x.rgb,fog,clamp((d-far*.35)/(far*.65),0.,1.));gl_FragColor=x;}';
const U = {};
let buf, prog;
if (gl) {
  prog = gl.createProgram();
  for (const [type, src] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]]) { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(prog, s); }
  gl.linkProgram(prog); gl.useProgram(prog);
  for (const n of ['m', 's', 'c', 'fog', 'far', 'dim', 'cut']) U[n] = gl.getUniformLocation(prog, n);
  buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  for (const [n, size, at] of [['p', 3, 0], ['t', 2, 12]]) { const l = gl.getAttribLocation(prog, n); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, size, gl.FLOAT, false, 20, at); }
  gl.enable(gl.DEPTH_TEST); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.enable(gl.BLEND);
}
const textures = new Map();
function tex(source) {
  let t = textures.get(source); if (t) return t;
  const c = document.createElement('canvas'); c.width = c.height = 512; c.getContext('2d').drawImage(source, 0, 0, 512, 512);
  t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c); gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); textures.set(source, t); return t;
}
const made = (size, paint) => { const c = document.createElement('canvas'); c.width = c.height = size; paint(c.getContext('2d'), size); return c; };
const speckle = (x, n, base, spread) => { x.fillStyle = base; x.fillRect(0, 0, n, n); for (let i = 0; i < n * n / 5; i++) { x.fillStyle = i % 2 ? `rgba(255,255,255,${spread * rnd(i)})` : `rgba(0,0,0,${spread * rnd(i + 7)})`; x.fillRect(rnd(i + 1) * n, rnd(i + 2) * n, 2, 2); } };
const WHITE = made(4, x => { x.fillStyle = '#fff'; x.fillRect(0, 0, 4, 4); });
const SAND = made(512, (x, n) => speckle(x, n, '#c99a6b', .22));
const TAR = made(512, (x, n) => { speckle(x, n, '#3b3c40', .25); x.fillStyle = '#e9e9e4'; x.fillRect(26, 0, 9, n); x.fillRect(n - 35, 0, 9, n); x.fillStyle = '#f2c230'; x.fillRect(n / 2 - 6, 40, 12, n * .5); });
const PLAIN_TAR = made(512, (x, n) => speckle(x, n, '#3b3c40', .25));
const PAVE = made(256, (x, n) => { speckle(x, n, '#a9a49c', .18); x.strokeStyle = '#8d8880'; x.lineWidth = 3; for (let i = 0; i <= n; i += 64) { x.strokeRect(i, 0, 64, n); x.strokeRect(0, i, n, 64); } });
const SHADE = made(128, x => { const g = x.createRadialGradient(64, 64, 8, 64, 64, 62); g.addColorStop(0, 'rgba(0,0,0,.42)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); });
const STAR = made(128, x => { x.shadowBlur = 18; x.shadowColor = x.fillStyle = '#fff'; x.beginPath(); for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8, r = i % 2 ? 14 : 48; x.lineTo(64 + Math.cos(a) * r, 64 + Math.sin(a) * r); } x.fill(); });
const BOARD = made(256, x => { x.fillStyle = '#fff'; x.fillRect(0, 0, 256, 256); x.fillStyle = '#2a1e4d'; x.font = '700 70px sans-serif'; x.textAlign = 'center'; x.fillText('2027', 128, 150); });

// Four corners in the order: top left, top right, bottom right, bottom left.
function quad(source, a, b, c, d, color = [1, 1, 1, 1], u = 1, v = 1, u0 = 0, v0 = 0) {
  gl.bindTexture(gl.TEXTURE_2D, tex(source)); gl.uniform4fv(U.c, color);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([...a, u0, v0, ...b, u, v0, ...c, u, v, ...a, u0, v0, ...c, u, v, ...d, u0, v]), gl.DYNAMIC_DRAW);
  gl.drawArrays(gl.TRIANGLES, 0, 6);
}
const floor = (source, x0, z0, x1, z1, y, u = 1, v = 1, color) => quad(source, [x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1], color, u, v);
const rgb = (hex, k = 1) => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255 * k).concat(1);
// A box turned by angle a, each side shaded differently so it reads as solid.
function block(x, y, z, w, h, d, colour, a = 0) {
  const s = Math.sin(a), c = Math.cos(a), P = (dx, dy, dz) => [x + dx * c - dz * s, y + dy, z + dx * s + dz * c], l = -w / 2, r = w / 2, f = d / 2, k = -d / 2;
  quad(WHITE, P(l, h, k), P(r, h, k), P(r, h, f), P(l, h, f), rgb(colour, 1.12));
  quad(WHITE, P(l, h, f), P(r, h, f), P(r, 0, f), P(l, 0, f), rgb(colour, .92));
  quad(WHITE, P(r, h, k), P(l, h, k), P(l, 0, k), P(r, 0, k), rgb(colour, .7));
  quad(WHITE, P(l, h, k), P(l, h, f), P(l, 0, f), P(l, 0, k), rgb(colour, .8));
  quad(WHITE, P(r, h, f), P(r, h, k), P(r, 0, k), P(r, 0, f), rgb(colour, .8));
}
// Shadows are soft; everything else has a clean edge so nothing glows around it.
const shade = (x, z, rx, rz = rx) => { gl.uniform1f(U.cut, .02); gl.depthMask(false); floor(SHADE, x - rx, z - rz, x + rx, z + rz, 3); gl.depthMask(true); gl.uniform1f(U.cut, .5); };
const choose = name => ready(pics[name]) ? pics[name] : stock[BUILTIN[name] || name];
// A picture standing upright, turned to face direction (rx, rz).
function card(img, x, z, h, rx = 1, rz = 0, y = 0) {
  if (!(img instanceof HTMLCanvasElement) && !ready(img)) return false;
  const w = h * (img.naturalWidth || img.width) / (img.naturalHeight || img.height) / 2;
  quad(img, [x - rx * w, y + h, z - rz * w], [x + rx * w, y + h, z + rz * w], [x + rx * w, y, z + rz * w], [x - rx * w, y, z - rz * w]); return true;
}
function walker(img, x, z, h, rx, rz, phase, colour = [1, 1, 1, 1]) {
  if (!ready(img)) return;
  const w = h * img.naturalWidth / img.naturalHeight / 2, moving = phase !== null, bob = moving ? Math.abs(Math.sin(phase)) * 3 : 0, hip = h * .45;
  const part = (l, r, top, bottom, u0, u1, v0, v1) => { const P = (k, y) => [x + rx * w * k, y, z + rz * w * k]; quad(img, P(l, top), P(r, top), P(r, bottom), P(l, bottom), colour, u1, v1, u0, v0); };
  part(-1, 1, h + bob, hip + bob, 0, 1, 0, .55);
  part(-1, 0, hip + bob, moving ? Math.max(0, Math.sin(phase)) * h * .09 : 0, 0, .5, .55, 1);
  part(0, 1, hip + bob, moving ? Math.max(0, -Math.sin(phase)) * h * .09 : 0, .5, 1, .55, 1);
}
const WALLS = { learn: '#e7dcc4', family: '#d9cdb4', work: '#9a6b47', mosque: '#e9e6dc', duka: '#7d5a3f', hospital: '#e4e4e0', market: '#8a6a4a' };
function building(name, l, h, grow = 1) {
  const img = choose(name); let wide; [wide, h] = dims(name, h); wide *= grow;
  shade(l.x, l.y - l.dir * 40, wide * .62, 130);
  if (name !== 'kind') { block(l.x, 0, l.y - l.dir * 85, wide * .78, h * .46 * grow, 150, WALLS[name] || '#cbb89a'); block(l.x, h * .46 * grow, l.y - l.dir * 85, wide * .84, 16, 168, '#8d9298'); card(img, l.x, l.y, h * grow, l.dir); }
  else { card(img, l.x, l.y, h * 1.25 * grow); card(img, l.x, l.y, h * 1.25 * grow, 0, 1); }
}
function carModel() {
  const { x, y: z, a } = car, P = (dx, dz) => [x + dx * Math.cos(a) - dz * Math.sin(a), z + dx * Math.sin(a) + dz * Math.cos(a)];
  shade(x, z, 90);
  for (const [dx, dz] of [[-46, -62], [46, -62], [-46, 62], [46, 62]]) { const [wx, wz] = P(dx, dz); block(wx, 0, wz, 18, 36, 38, '#15151a', a); }
  block(x, 18, z, 100, 34, 200, '#c81f2b', a);
  const [cx, cz] = P(0, 16); block(cx, 52, cz, 90, 30, 100, '#22313f', a); block(cx, 82, cz, 94, 8, 92, '#c81f2b', a);
  for (const dx of [-32, 32]) { const [tx, tz] = P(dx, 101); block(tx, 32, tz, 22, 12, 3, '#ff5a3c', a); const [fx, fz] = P(dx, -101); block(fx, 30, fz, 22, 12, 3, '#fff3c0', a); }
  const [px, pz] = P(0, 103); block(px, 24, pz, 36, 12, 2, '#f4f4f4', a);
}

/* camera */
const eye = [MID, 260, MID + 700], look = [MID, 80, MID];
let VP = new Float32Array(16);
function camera(p, t, aspect, far) {
  const z = [p[0] - t[0], p[1] - t[1], p[2] - t[2]], zl = Math.hypot(...z); z.forEach((v, i) => z[i] = v / zl);
  const x = [z[2], 0, -z[0]], xl = Math.hypot(...x); x.forEach((v, i) => x[i] = v / xl);
  const y = [z[1] * x[2] - z[2] * x[1], z[2] * x[0] - z[0] * x[2], z[0] * x[1] - z[1] * x[0]];
  const f = 1 / Math.tan((aspect < 1 ? 66 : 52) * Math.PI / 360), n = 20, dot = a => -(a[0] * p[0] + a[1] * p[1] + a[2] * p[2]);
  const V = [[x[0], x[1], x[2], dot(x)], [y[0], y[1], y[2], dot(y)], [z[0], z[1], z[2], dot(z)], [0, 0, 0, 1]];
  const Q = [[f / aspect, 0, 0, 0], [0, f, 0, 0], [0, 0, (far + n) / (n - far), 2 * far * n / (n - far)], [0, 0, -1, 0]];
  const m = new Float32Array(16); for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) for (let k = 0; k < 4; k++) m[c * 4 + r] += Q[r][k] * V[k][c];
  return m;
}
const project = (x, y, z) => { const w = VP[3] * x + VP[7] * y + VP[11] * z + VP[15]; return w < 20 ? null : [(1 + (VP[0] * x + VP[4] * y + VP[8] * z + VP[12]) / w) * W / 2, (1 - (VP[1] * x + VP[5] * y + VP[9] * z + VP[13]) / w) * H / 2, w]; };
function size() { const d = Math.min(1.75, devicePixelRatio || 1); W = innerWidth; H = innerHeight; for (const c of [cv, over]) { c.width = W * d; c.height = H * d; } o2.setTransform(d, 0, 0, d, 0, 0); gl?.viewport(0, 0, cv.width, cv.height); }
addEventListener('resize', size); size();

function draw(now) {
  if (!gl) return;
  const t = now / 1000, dark = night(), fwd = [Math.sin(yaw), -Math.cos(yaw)], right = [Math.cos(yaw), Math.sin(yaw)];
  let wantEye, wantLook;
  if (film) { const a = film.at, d = a.dir || 1; wantEye = [a.x + 90, 210, a.y + d * 520]; wantLook = [a.x, a.sky ? 520 : 100, a.y]; }
  else { const who = driving ? car : hero; const full = driving ? 470 : 310; let back = full; while (back > 120 && [.4, .6, .8, 1].some(k => hitsWall(who.x - fwd[0] * back * k, who.y - fwd[1] * back * k, 25))) back -= 15; wantEye = [who.x - fwd[0] * back, (driving ? 240 : 195) + (full - back) * .55, who.y - fwd[1] * back]; wantLook = [who.x + fwd[0] * 160, 80, who.y + fwd[1] * 160]; }
  // In the film the camera cuts to each place, then glides closer.
  if (film && film.shown !== film.at) { film.shown = film.at; eye.splice(0, 3, wantEye[0] + 200, wantEye[1] + 90, wantEye[2] + (film.at.dir || 1) * 130); look.splice(0, 3, ...wantLook); }
  const ease = film ? .04 : .16; for (let i = 0; i < 3; i++) { eye[i] += (wantEye[i] - eye[i]) * ease; look[i] += (wantLook[i] - look[i]) * ease; }
  const FAR = 4200, horizon = dark ? [.12, .13, .27] : [.79, .86, .92];
  const jolt = shake * 16, at = [eye[0] + (Math.random() - .5) * jolt, eye[1] + (Math.random() - .5) * jolt, eye[2] + (Math.random() - .5) * jolt];
  VP = camera(at, look, W / H, FAR * 1.6);
  gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
  gl.uniformMatrix4fv(U.m, false, VP); gl.uniform3fv(U.fog, horizon); gl.uniform1f(U.far, FAR); gl.uniform1f(U.dim, dark ? .55 : 1); gl.uniform1f(U.cut, .5);
  const line = project(eye[0] + (look[0] - eye[0]) * 100, eye[1], eye[2] + (look[2] - eye[2]) * 100), hz = line ? Math.round(line[1] / H * 100) : 40;
  cv.style.background = `linear-gradient(${dark ? '#070a24' : '#3f8fd8'} 0%, rgb(${horizon.map(v => Math.round(v * 255))}) ${hz}%)`;

  // ground, pavements and tarmac
  gl.depthMask(false);
  floor(SAND, -3000, -3000, SIZE + 3000, SIZE + 3000, 0, 1, 1, [1, 1, 1, 1]);
  for (let x = -600; x < SIZE + 600; x += 600) for (let z = -600; z < SIZE + 600; z += 600) if (Math.hypot(x + 300 - eye[0], z + 300 - eye[2]) < 2000) floor(SAND, x, z, x + 600, z + 600, 0);
  for (const r of ROADS) { floor(PAVE, 0, r - HALF - 60, SIZE, r + HALF + 60, 0, 1, 1, [1, 1, 1, 1]); floor(PAVE, r - HALF - 60, 0, r + HALF + 60, SIZE, 0); }
  // long strips are cut into pieces so their markings repeat
  for (const r of ROADS) for (let s = 0; s < SIZE; s += 300) {
    if (Math.abs(s + 150 - eye[0]) < 2600 && Math.abs(r - eye[2]) < 2600) quad(TAR, [s, 0, r - HALF], [s, 0, r + HALF], [s + 300, 0, r + HALF], [s + 300, 0, r - HALF]);
    if (Math.abs(s + 150 - eye[2]) < 2600 && Math.abs(r - eye[0]) < 2600) quad(TAR, [r - HALF, 0, s], [r + HALF, 0, s], [r + HALF, 0, s + 300], [r - HALF, 0, s + 300]);
  }
  for (const x of ROADS) for (const z of ROADS) floor(PLAIN_TAR, x - HALF, z - HALF, x + HALF, z + HALF, 0);
  gl.depthMask(true);

  const seen = (x, z, far = 2800) => Math.hypot(x - eye[0], z - eye[2]) < far;
  for (const l of LANDMARKS) if (seen(l.x, l.y)) building(l.name, l, l.h);
  const all = built();
  for (const b of all) if (seen(b.x, b.y)) {
    building(b.m.kind, b, 210, born === b.m.id ? .1 + .9 * Math.min(1, (t - bornAt) / 1.5) : 1);
    if (b.m.has_photo) memoryPhoto(b.m.id, b.x + 150, b.y + b.dir * 40, b.dir);
  }
  for (const tr of TREES) if (seen(tr.x, tr.y, 2200)) { card(choose('kind'), tr.x, tr.y, tr.h); card(choose('kind'), tr.x, tr.y, tr.h, 0, 1); }
  // street lamps
  for (const r of ROADS) for (let s = 450; s < SIZE; s += 450) if (seen(s, r, 1800) && ROADS.every(q => Math.abs(s - q) > 200)) { block(s, 0, r - HALF - 40, 10, 230, 10, '#55595f'); block(s, 226, r - HALF - 20, 14, 10, 52, dark ? '#fff1b0' : '#d8dde2'); }
  // well and entrance board
  block(MID + 250, 0, MID + 250, 80, 40, 80, '#8d8076'); floor(WHITE, MID + 225, MID + 225, MID + 275, MID + 275, 41, 1, 1, rgb('#2b5d8a'));
  if (keeperPhoto && ready(keeperPhoto)) { block(MID - 150, 0, MID + 200, 10, 80, 10, '#5a3722'); card(keeperPhoto, MID - 150, MID + 201, 90, 1, 0, 80); }
  // cityrs and animals
  gameWorld(t, right);
  const person = (img, x, z, h, phase) => { if (!seen(x, z, 2000) || Math.hypot(x - eye[0], z - eye[2]) < 170) return; shade(x, z, 28); walker(img, x, z, h, right[0], right[1], phase); };
  movers = game.thieves.filter(e => !e.down).map(e => ({ x: e.x, y: e.y, r: 20 }));
  ['woman', 'man2', 'man', 'woman', 'man2', 'man', 'woman', 'man2'].forEach((who, i) => { const r = ROADS[1 + i % 3], x = 700 + ((i * 631 + t * (i % 2 ? 34 : -28)) % 4200 + 4200) % 4200, z = r + (i % 2 ? 1 : -1) * (HALF + 34); movers.push({ x, y: z, r: 20 }); person(stock[who], x, z, 118, t * 4.5 + i); });
  for (let i = 0; i < 7; i++) { const a = t * .05 + i * 2, x = MID + (i - 3) * 340 + Math.sin(a) * 130, z = MID + 450 + Math.cos(a) * 90, goat = i % 2 === 1; movers.push({ x, y: z, r: goat ? 26 : 45, goat }); if (seen(x, z, 2000) && Math.hypot(x - eye[0], z - eye[2]) > 170) { shade(x, z, goat ? 28 : 45); card(choose(goat ? 'goat' : 'camel'), x, z, goat ? 62 : 90, right[0], right[1]); } }
  if (driving || Math.hypot(car.x - eye[0], car.y - eye[2]) > 230) carModel();
  if (!film && !driving) { const p = lunge(); person(choose('walker'), p.x, p.y, 124, p.phase); }
  // dreams and the moon in the sky
  gl.uniform1f(U.dim, 1); gl.uniform1f(U.far, 1e9); gl.uniform1f(U.cut, .05); gl.depthMask(false);
  const sky = (az, el, s, colour) => { const x = eye[0] + Math.sin(az) * 3000, z = eye[2] - Math.cos(az) * 3000, rx = Math.cos(az) * s, rz = Math.sin(az) * s; quad(STAR, [x - rx, el + s, z - rz], [x + rx, el + s, z + rz], [x + rx, el - s, z + rz], [x - rx, el - s, z - rz], colour); };
  const mine = memories.filter(m => m.kind === 'dream');
  [...mine.map(m => ({ gold: true, id: m.id })), ...stars.filter(s => !mine.some(m => m.id === s.id))].slice(0, 70).forEach((s, i) => sky((rnd(i + 5) - .5) * (i < 6 ? 1.2 : 6.3), 620 + rnd(i + 17) * 500 + eye[1], (s.gold ? 75 : 45) + Math.sin(t * 2 + i) * 8, s.gold ? [1, .8, .25, 1] : [1, 1, 1, .9]));
  gl.depthMask(true);

  // names over your buildings
  o2.clearRect(0, 0, W, H); o2.font = '700 13px Karla,sans-serif'; o2.textAlign = 'center'; o2.lineWidth = 4;
  for (const b of all) { const p = project(b.x, b.m.kind === 'kind' ? 285 : 240, b.y); if (p && p[2] < 1300) { const label = b.m.title.length > 24 ? b.m.title.slice(0, 23) + '…' : b.m.title; o2.strokeStyle = '#1a1020cc'; o2.strokeText(label, p[0], p[1]); o2.fillStyle = '#fff'; o2.fillText(label, p[0], p[1]); } }
  gameHUD();
}
// Each moment's own photo stands beside its building. Fetched only when you come near.
function memoryPhoto(id, x, z, dir) {
  if (Math.hypot(x - eye[0], z - eye[2]) > 1100) return;
  if (!(id in photos)) { photos[id] = null; api('/memories/' + id).then(r => photos[id] = picture(r.memory.photo)).catch(() => delete photos[id]); }
  if (!ready(photos[id])) return;
  block(x, 0, z - dir * 6, 8, 40, 8, '#5a3722'); block(x, 34, z - dir * 4, 104, 104, 4, '#ffffff'); quad(photos[id], [x - 47 * dir, 133, z], [x + 47 * dir, 133, z], [x + 47 * dir, 39, z], [x - 47 * dir, 39, z]);
}
// What you cannot pass through: walls, trees, lamps, the well, people and animals.
const dims = (name, h) => { const i = choose(name), a = ready(i) ? i.naturalWidth / i.naturalHeight : 1.5; return h * a > 330 ? [330, 330 / a] : [h * a, h]; };
const TREES = Array.from({ length: 130 }, (_, i) => ({ x: rnd(i + 50) * SIZE, y: rnd(i + 70) * SIZE, h: 170 + rnd(i) * 120 })).filter(t => ROADS.every(r => Math.abs(t.x - r) > 210 && Math.abs(t.y - r) > 430) && Object.values({ a: { x: 4050, y: 5300 }, b: { x: 1350, y: 5300 }, c: { x: 3150, y: 330 } }).every(a => Math.abs(t.x - a.x) > 460 || Math.abs(t.y - a.y) > 380));
let movers = [], walls = [], posts = [];
function solids() {
  walls = []; posts = [{ x: MID + 250, y: MID + 250, r: 55 }, { x: MID - 150, y: MID + 200, r: 12 }];
  const add = (name, l, h) => { const [w] = dims(name, h); walls.push([l.x - w / 2, l.x + w / 2, l.y + (l.dir > 0 ? -170 : -8), l.y + (l.dir > 0 ? 8 : 170)]); };
  for (const l of LANDMARKS) add(l.name, l, l.h);
  for (const b of built()) if (b.m.kind === 'kind') posts.push({ x: b.x, y: b.y, r: 24 }); else add(b.m.kind, b, 210);
  for (const t of TREES) posts.push({ x: t.x, y: t.y, r: 20 });
  for (const r of ROADS) for (let s = 450; s < SIZE; s += 450) if (ROADS.every(q => Math.abs(s - q) > 200)) posts.push({ x: s, y: r - HALF - 40, r: 10 });
}
const hitsWall = (x, z, r) => walls.some(([a, b, c, d]) => x > a - r && x < b + r && z > c - r && z < d + r);
const hits = (x, z, r) => x < 40 || z < 40 || x > SIZE - 40 || z > SIZE - 40 || hitsWall(x, z, r) || posts.some(p => Math.hypot(x - p.x, z - p.y) < r + p.r) || (r > 30 || !game.thieves.length) && movers.some(p => Math.hypot(x - p.x, z - p.y) < r + p.r);
// The car is long, so its front, middle and back are all checked.
const carHits = (x, z, a) => [-66, 0, 66].some(k => hits(x + Math.sin(a) * k, z - Math.cos(a) * k, 50));

let last = 0, speed = 0, shake = 0, stride = 0, walking = false;
function frame(now) {
  const dt = Math.min(.05, (now - last) / 1000) || 0; last = now; walking = false;
  if (playing && !film && $('#sheet').hidden) {
    solids();
    gameUpdate(dt);
    let turn = stick.x, go = -stick.y;
    if (driving) {
      // Like a real car: it gathers speed, rolls, brakes, and only turns while moving.
      goal = null;
      if (go > .2) speed += (speed < 0 ? 900 : 380) * go * dt;
      else if (go < -.2) speed += (speed > 0 ? 950 : 240) * go * dt;
      else speed -= Math.sign(speed) * Math.min(Math.abs(speed), 210 * dt);
      speed = Math.max(-200, Math.min(700, speed));
      const a = car.a + turn * dt * 2.1 * Math.max(-1, Math.min(1, speed / 200)) / (1 + Math.abs(speed) / 800);
      const stuck = carHits(car.x, car.y, car.a), nx = car.x + Math.sin(a) * speed * dt, nz = car.y - Math.cos(a) * speed * dt;
      if (stuck || !carHits(nx, nz, a)) { car.x = Math.max(40, Math.min(SIZE - 40, nx)); car.y = Math.max(40, Math.min(SIZE - 40, nz)); car.a = a; }
      else if (Math.abs(speed) > 25) { const hard = Math.min(1, Math.abs(speed) / 450); if (hard > .2) { sfx.crash(hard); shake = hard; navigator.vibrate?.(120 * hard); } speed *= -.22; }
      else speed = 0;
      let off = car.a - yaw; off = Math.atan2(Math.sin(off), Math.cos(off)); yaw += off * Math.min(1, dt * 6);
      hero.x = car.x; hero.y = car.y;
    } else {
      speed = 0;
      if (!turn && !go && goal) { const dx = goal.x - hero.x, dz = goal.y - hero.y, d = Math.hypot(dx, dz); if (d < 20) goal = null; else { let a = Math.atan2(dx, -dz) - yaw; a = Math.atan2(Math.sin(a), Math.cos(a)); turn = Math.max(-1, Math.min(1, a * 2)); go = Math.abs(a) < 1 ? 1 : 0; } }
      yaw += turn * dt * 2.2 * (go < -.3 ? -1 : 1);
      if (go) {
        const v = go * 240 * dt, nx = hero.x + Math.sin(yaw) * v, nz = hero.y - Math.cos(yaw) * v, stuck = hits(hero.x, hero.y, 18);
        const mx = stuck || !hits(nx, hero.y, 18), mz = stuck || !hits(hero.x, nz, 18);
        if (mx) hero.x = nx; if (mz) hero.y = nz;
        if (mx || mz) { walking = true; hero.step += dt * 9 * Math.abs(go); if (Math.floor(hero.step / Math.PI) !== stride) { stride = Math.floor(hero.step / Math.PI); sfx.foot(); } } else goal = null;
      }
    }
    const n = built().find(b => Math.hypot(b.x - hero.x, b.y + b.dir * 90 - hero.y) < 240) || null;
    if (n?.m.id !== near?.m.id) { near = n; const b = $('#open'); if (b) { b.hidden = !n; if (n) b.textContent = 'Open: ' + n.m.title.slice(0, 22); } }
  }
  shake = Math.max(0, shake - dt * 2.5);
  soundscape(dt, night(), speed, movers.some(p => p.goat && Math.hypot(p.x - hero.x, p.y - hero.y) < 260));
  // Nothing is drawn behind an open screen, which saves battery.
  if ($('#sheet').hidden) draw(now);
  requestAnimationFrame(frame);
}
// Start the car on the nearest road, facing along it; leave it on a side that is clear.
function toggleCar() {
  solids(); goal = null; speed = 0; sfx.door();
  if (!driving) {
    if (Math.hypot(car.x - hero.x, car.y - hero.y) > 350 || carHits(car.x, car.y, car.a)) {
      const road = ROADS.reduce((a, b) => Math.abs(b - hero.y) < Math.abs(a - hero.y) ? b : a), dir = Math.sin(yaw) < 0 ? -1 : 1, people = movers; movers = [];
      car.a = dir * Math.PI / 2; car.y = road + dir * 55; car.x = hero.x;
      for (let i = 0; i < 60 && carHits(car.x, car.y, car.a); i++) car.x = hero.x + (i % 2 ? 1 : -1) * i * 25;
      movers = people;
    }
    driving = true; yaw = car.a; hero.x = car.x; hero.y = car.y;
  } else {
    driving = false;
    const side = [-1, 1].find(s => !hits(car.x + Math.cos(car.a) * 100 * s, car.y + Math.sin(car.a) * 100 * s, 18)) || -1;
    hero.x = car.x + Math.cos(car.a) * 100 * side; hero.y = car.y + Math.sin(car.a) * 100 * side;
  }
  home();
}
function drivePad() { stick = { x: (keys.ArrowRight ? 1 : 0) - (keys.ArrowLeft ? 1 : 0), y: (keys.ArrowDown ? 1 : 0) - (keys.ArrowUp ? 1 : 0) }; }
const keys = {};
addEventListener('keydown', e => { if (!$('#sheet').hidden) return; keys[e.key] = 1; drivePad(); });
addEventListener('keyup', e => { delete keys[e.key]; drivePad(); });
// Drag the screen to look around; tap a building to open it.
cv.addEventListener('pointerdown', e => { if (playing && !film) { drag = { x: e.clientX, y: e.clientY, last: e.clientX, moved: false, id: e.pointerId }; cv.setPointerCapture(e.pointerId); } });
cv.addEventListener('pointermove', e => { if (!drag || e.pointerId !== drag.id) return; if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) > 8) drag.moved = true; if (drag.moved) { yaw -= (e.clientX - drag.last) * .006; goal = null; if (driving) car.a = yaw; } drag.last = e.clientX; });
cv.addEventListener('pointerup', e => {
  if (!drag || e.pointerId !== drag.id) return; const tap = !drag.moved; drag = null; if (!tap) return;
  let best = null;
  for (const b of built()) { const p = project(b.x, 100, b.y); if (p) { const d = Math.hypot(p[0] - e.clientX, p[1] - e.clientY); if (d < 90 * 700 / Math.max(400, p[2]) && (!best || p[2] < best.w)) best = { id: b.m.id, w: p[2] }; } }
  if (best) return openMemory(best.id);
  // otherwise walk to the tapped spot on the ground
  const f = [look[0] - eye[0], look[1] - eye[1], look[2] - eye[2]], l = Math.hypot(...f); f.forEach((v, i) => f[i] = v / l);
  const r = [-f[2], 0, f[0]], rl = Math.hypot(...r); r.forEach((v, i) => r[i] = v / rl);
  const u = [r[1] * f[2] - r[2] * f[1], r[2] * f[0] - r[0] * f[2], r[0] * f[1] - r[1] * f[0]], k = Math.tan((W / H < 1 ? 66 : 52) * Math.PI / 360);
  const sx = (e.clientX / W * 2 - 1) * k * W / H, sy = (1 - e.clientY / H * 2) * k, ray = f.map((v, i) => v + r[i] * sx + u[i] * sy);
  if (ray[1] < -.02) { const d = -eye[1] / ray[1]; goal = { x: eye[0] + ray[0] * d, y: eye[2] + ray[2] * d }; }
});

/* ---------- screens ---------- */
function sheet(html) { const s = $('#sheet'); s.innerHTML = `<div class="card">${html}</div>`; s.hidden = false; stick = { x: 0, y: 0 }; }
const close = () => { $('#sheet').hidden = true; recorder?.state === 'recording' && recorder.stop(); };
function home() {
  if (user) playing = true;
  $('#intro').hidden = playing;
  shown = '';
  if (!playing) {
    $('#ui').innerHTML = `<div class="bottom" style="justify-content:center"><button class="big" data-a="play">Play now</button><button class="quiet big" data-a="signin">Sign in</button><button class="quiet big" data-a="join">Create account</button>${installer ? '<button class="quiet big" data-a="install">Install app</button>' : ''}</div>`;
    return;
  }
  $('#ui').innerHTML = `<div class="top"><div class="stats"><h1>Maslah City</h1><p id="money"></p><div class="bar" aria-label="Health"><div id="hp"></div></div><p id="mission" role="status"></p></div><button class="quiet" data-a="menu">Menu</button></div>
  <div class="bottom"><div id="joy" aria-label="Move"><div id="knob"></div></div><div class="side"><button id="open" class="quiet" data-a="near" hidden></button><button class="quiet" data-a="drive">${driving ? 'Get out' : 'Drive the car'}</button>${driving ? '<button class="big" data-a="horn">Horn</button>' : '<div class="fight"><button class="big" data-hit="kick">Kick</button><button class="big" data-hit="punch">Punch</button></div>'}</div></div>`;
  near = null; hud();
  document.querySelectorAll('[data-hit]').forEach(b => b.onpointerdown = e => { e.preventDefault(); startSound(); attack(b.dataset.hit); });
  const joy = $('#joy'), knob = $('#knob'); let id = null;
  const move = e => { const r = joy.getBoundingClientRect(); let x = (e.clientX - r.left - 59) / 42, y = (e.clientY - r.top - 59) / 42, m = Math.hypot(x, y); if (m > 1) { x /= m; y /= m; } stick = { x, y }; goal = null; knob.style.transform = `translate(${x * 32}px,${y * 32}px)`; };
  joy.onpointerdown = e => { id = e.pointerId; joy.setPointerCapture(id); move(e); };
  joy.onpointermove = e => { if (e.pointerId === id) move(e); };
  joy.onpointerup = joy.onpointercancel = () => { id = null; stick = { x: 0, y: 0 }; knob.style.transform = ''; };
}
const field = (label, name, attrs = '') => `<label>${label}<input name="${name}" ${attrs}></label>`;
const form = (title, name, inner, button, extra = '') => sheet(`<h2>${title}</h2><form data-f="${name}">${inner}<p class="err" role="alert"></p><div class="row"><button>${button}</button><button type="button" class="quiet" data-a="close">Close</button></div></form>${extra}`);

/* record from the microphone, or choose a file */
let recorder, clip = null;
const read = blob => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = no; r.readAsDataURL(blob); });
async function record(btn, done) {
  if (recorder?.state === 'recording') return recorder.stop();
  let stream;
  try { stream = await navigator.mediaDevices.getUserMedia({ audio: true }); } catch { return toast('Allow the microphone to record.'); }
  const chunks = [], label = btn.textContent; recorder = new MediaRecorder(stream, { audioBitsPerSecond: 32000 });
  recorder.ondataavailable = e => chunks.push(e.data);
  recorder.onstop = async () => { clearTimeout(timer); stream.getTracks().forEach(t => t.stop()); btn.textContent = label; const data = await read(new Blob(chunks, { type: recorder.mimeType.split(';')[0] })); done(data); };
  recorder.start(); btn.textContent = 'Stop recording'; const timer = setTimeout(() => recorder.state === 'recording' && recorder.stop(), 60000);
}
// Photos are shrunk on the phone before upload, to save data.
async function shrink(file, max = 900) {
  const url = await read(file), img = new Image(); await new Promise((ok, no) => { img.onload = ok; img.onerror = () => no(new Error('That picture could not be opened.')); img.src = url; });
  for (let side = max, q = .8; side > 200; side *= .8) {
    const k = Math.min(1, side / Math.max(img.width, img.height)), c = document.createElement('canvas'); c.width = img.width * k; c.height = img.height * k; c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    const out = c.toDataURL('image/jpeg', q); if (out.length < 270000) return out;
  }
  throw new Error('That picture is too big.');
}

// If a picture has a plain background (all corners alike), remove it so the object stands on the sand.
async function cutout(file) {
  const i = picture(await read(file)); await new Promise((ok, no) => { i.onload = ok; i.onerror = () => no(new Error('That picture could not be opened.')); });
  for (let side = 420; side > 150; side *= .8) {
    const k = Math.min(1, side / Math.max(i.width, i.height)), c = document.createElement('canvas'); const w = c.width = Math.round(i.width * k), h = c.height = Math.round(i.height * k), x = c.getContext('2d'); x.drawImage(i, 0, 0, w, h);
    const im = x.getImageData(0, 0, w, h), d = im.data, far = (p, q) => Math.abs(d[p] - q[0]) + Math.abs(d[p + 1] - q[1]) + Math.abs(d[p + 2] - q[2]);
    const corners = [0, w - 1, w * (h - 1), w * h - 1], bg = [d[0], d[1], d[2]];
    if (corners.every(n => far(n * 4, bg) < 40 || d[n * 4 + 3] < 20)) {
      const seen = new Uint8Array(w * h), todo = [...corners];
      while (todo.length) { const n = todo.pop(); if (seen[n]) continue; seen[n] = 1; if (d[n * 4 + 3] > 20 && far(n * 4, bg) > 48) continue; d[n * 4 + 3] = 0; const col = n % w; if (col) todo.push(n - 1); if (col < w - 1) todo.push(n + 1); if (n >= w) todo.push(n - w); if (n < w * (h - 1)) todo.push(n + w); }
      x.putImageData(im, 0, 0);
    }
    let out = c.toDataURL('image/webp', .82); if (!out.startsWith('data:image/webp')) out = c.toDataURL('image/png');
    if (out.length < 270000) return out;
  }
  throw new Error('That picture is too big.');
}
async function openMemory(id) {
  const { memory: m } = await api('/memories/' + id);
  sheet(`<h2>${esc(m.title)}</h2><p class="muted">${esc(KIND[m.kind])} · ${esc(m.day)}</p>${m.photo ? `<img src="${esc(m.photo)}" alt="">` : BUILTIN[m.kind] ? `<img src="/pics/${BUILTIN[m.kind]}.webp" alt="">` : ''}<p class="pre">${esc(m.body)}</p>${m.voice ? `<audio controls src="${esc(m.voice)}"></audio>` : ''}
    <div class="row"><button data-a="close">Back to the game</button><button class="quiet" data-a="remove" data-id="${esc(m.id)}">Remove</button></div>`);
  say(m.kind);
}
let installer = null;
addEventListener('beforeinstallprompt', e => { e.preventDefault(); installer = e; if ($('#sheet').hidden && !film) home(); });
if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => {});
const A = {
  close,
  play: () => { playing = true; home(); chime(); },
  skip: () => { game.job = null; game.thieves = []; game.wait = 1; close(); },
  drive: () => toggleCar(),
  horn: () => sfx.horn(),
  mute: () => mute(),
  install: async () => { installer?.prompt(); installer = null; home(); },
  join: () => form('Create your account', 'register', field('Your name', 'name', 'required minlength="2" autocomplete="name"') + field('Email', 'email', 'type="email" required autocomplete="email"') + field('Password (at least 8 characters)', 'password', 'type="password" required minlength="8" autocomplete="new-password"') +
    `<label style="font-weight:400"><input type="checkbox" name="consent" required>I agree. My memories are private, except dreams I choose to share as stars. The keeper of this city can see my name, email, how many memories I have and when I visit. I will not post anything harmful.</label>`, 'Create account'),
  signin: () => form('Welcome back', 'login', field('Email', 'email', 'type="email" required autocomplete="email"') + field('Password', 'password', 'type="password" required autocomplete="current-password"'), 'Sign in', '<div class="row"><button class="quiet" data-a="forgot">Forgot password</button></div>'),
  forgot: () => form('Reset password', 'recover', field('Email', 'email', 'type="email" required') + field('Recovery code', 'code', 'required') + field('New password', 'password', 'type="password" required minlength="8"'), 'Set new password'),
  add: () => {
    clip = null; const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Nairobi' }).format(new Date());
    form('Save a moment', 'memory', `<label>What kind of moment?<select name="kind">${Object.entries(KIND).map(([k, v]) => `<option value="${k}">${v}</option>`).join('')}</select></label>` + field('Short title', 'title', 'required minlength="2" maxlength="60"') +
      `<label>The story<textarea name="body" rows="3" maxlength="800"></textarea></label>` + field('Date', 'day', `type="date" required value="${today}" max="${today}"`) + `<label>Photo (optional)<input type="file" name="photo" accept="image/*"></label>
      <div class="row"><button type="button" class="quiet" data-a="rec">Record a voice note</button><span id="recok" class="muted"></span></div>
      <label style="font-weight:400;margin-top:10px"><input type="checkbox" name="star">If it is a dream, show its title and my first name to everyone as a star</label>`, 'Save it');
  },
  rec: (d, b) => record(b, data => { clip = data; const s = $('#recok'); if (s) s.textContent = 'Voice note ready.'; }),
  near: () => near && openMemory(near.m.id),
  remove: async (d, b) => { if (b.textContent !== 'Tap again to remove') return b.textContent = 'Tap again to remove'; await api('/memories/' + d.id, 'DELETE'); await load(); close(); home(); },
  menu: () => sheet(`<h2>Menu</h2><div class="row"><button data-a="close">Back to the game</button><button class="quiet" data-a="skip">Give me another job</button>${installer ? '<button class="quiet" data-a="install">Install app</button>' : ''}</div><h3>My 2027 moments</h3>${user ? `<p class="muted">Each moment you save builds a new place in your city.</p><div class="row"><button data-a="add">Save a moment</button><button class="quiet" data-a="film">Play the film of my year</button><button class="quiet" data-a="list">All my memories</button><button class="quiet" data-a="starlist">Stars from others</button>${user.admin ? '<button class="quiet" data-a="keeper">Keeper’s room</button>' : '<button class="quiet" data-a="claim">I am the keeper</button>'}<button class="quiet" data-a="out">Sign out</button><button class="quiet" data-a="bye">Delete my account</button></div>` : '<p class="muted">Create a free account to save moments and grow your own city.</p><div class="row"><button class="quiet" data-a="join">Create account</button><button class="quiet" data-a="signin">Sign in</button></div>'}`),
  list: () => sheet(`<h2>My memories</h2>${memories.map(m => `<div class="item"><button class="quiet" data-a="see" data-id="${esc(m.id)}">${esc(m.title)}</button> <span class="muted">${esc(m.day)}</span></div>`).join('') || '<p class="muted">Nothing yet. Save your first moment.</p>'}<div class="row"><button data-a="close">Close</button></div>`),
  see: d => openMemory(d.id),
  starlist: () => sheet(`<h2>Stars from others</h2>${stars.map(s => `<div class="item"><b>${esc(s.who)}</b>: ${esc(s.title)} <button class="quiet" data-a="report" data-id="${esc(s.id)}">Report</button></div>`).join('') || '<p class="muted">No shared dreams yet.</p>'}<div class="row"><button data-a="close">Close</button></div>`),
  report: async d => { await api(`/stars/${d.id}/report`, 'POST', {}); toast('Reported. Thank you.'); },
  out: async () => { await api('/logout', 'POST', {}); user = null; memories = []; playing = false; close(); home(); },
  bye: () => form('Delete my account', 'bye', '<p>This removes your city and every memory for good.</p>' + field('Your password', 'password', 'type="password" required'), 'Delete everything'),
  claim: () => form('Keeper setup', 'claim', field('Setup code', 'code', 'type="password" required'), 'Become the keeper'),
  keeper: async () => {
    const d = await api('/admin');
    sheet(`<h2>Keeper’s room</h2><p><b>${d.totals.users}</b> cityrs · <b>${d.totals.active}</b> visited this week · <b>${d.totals.memories}</b> memories</p><p class="muted">${d.kinds.map(k => `${esc(k.kind)}: ${k.n}`).join(' · ')}</p>
    <h3>Entrance photo</h3><p class="muted">Everyone who opens the city can see it.</p><input type="file" accept="image/*" id="kphoto">
    <h3>Real pictures for the city</h3><p class="muted">Everyone sees these. A picture on a plain white background looks best. Use your own photos or pictures you are allowed to use.</p>${Object.entries(PIC).map(([k, v]) => `<div class="item"><label>${v} ${d.voice.includes('pic-' + k) ? '(added)' : ''}<input type="file" accept="image/*" data-pic="pic-${k}"></label>${d.voice.includes('pic-' + k) ? `<button class="quiet" data-a="nopic" data-k="pic-${k}">Remove</button>` : ''}</div>`).join('')}
    <h3>Your voice</h3><p class="muted">Press Record, say the line, then press Stop. Everyone can hear these.</p>${Object.entries(LINE).map(([k, v]) => `<div class="item">${esc(v)} ${d.voice.includes(k) ? '<b>Recorded</b>' : ''}<div class="row"><button data-a="kline" data-k="${k}">Record</button><button class="quiet" data-a="klisten" data-k="${k}">Listen</button></div></div>`).join('')}
    <h3>Villagers</h3>${d.users.map(u => `<div class="item"><b>${esc(u.name)}</b> ${esc(u.email)}<br><span class="muted">${u.memories} memories · last visit ${new Date(u.seen).toLocaleDateString()}</span> <button class="quiet" data-a="block" data-id="${esc(u.id)}" data-on="${u.blocked ? '' : 1}">${u.blocked ? 'Unblock' : 'Block'}</button></div>`).join('')}
    <h3>Shared stars</h3>${d.stars.map(s => `<div class="item">${esc(s.title)} <span class="muted">${s.reports} report(s)</span> <button class="quiet" data-a="star" data-id="${esc(s.id)}" data-on="${s.hidden ? '' : 1}">${s.hidden ? 'Show' : 'Hide'}</button></div>`).join('') || '<p class="muted">None yet.</p>'}
    <div class="row"><button data-a="close">Close</button></div>`);
    document.querySelectorAll('[data-pic]').forEach(el => el.onchange = async () => { try { await api('/admin/asset', 'POST', { key: el.dataset.pic, data: await cutout(el.files[0]) }); await loadVoice(); toast('Picture added to the city.'); A.keeper(); } catch (x) { toast(x.message); } });
    $('#kphoto').onchange = async e => { try { await api('/admin/asset', 'POST', { key: 'photo', data: await shrink(e.target.files[0], 500) }); await loadVoice(); toast('Entrance photo saved.'); } catch (x) { toast(x.message); } };
  },
  kline: (d, b) => record(b, async data => { try { await api('/admin/asset', 'POST', { key: d.k, data }); await loadVoice(); toast('Saved.'); A.keeper(); } catch (x) { toast(x.message); } }),
  nopic: async d => { await api('/admin/asset', 'POST', { key: d.k, data: null }); await loadVoice(); A.keeper(); },
  klisten: d => say(d.k) || toast('Not recorded yet.'),
  block: async d => { await api('/admin/block', 'POST', { id: d.id, on: !!d.on }); A.keeper(); },
  star: async d => { await api('/admin/star', 'POST', { id: d.id, hidden: !!d.on }); await loadStars(); A.keeper(); },
  film: async () => {
    if (!memories.length) return toast('Save a moment first, then play your film.');
    close(); $('#ui').innerHTML = '<div class="cap" id="cap" aria-live="polite"></div><div class="bottom"><button class="quiet" data-a="stop">Stop the film</button></div>';
    const run = film = { at: { x: MID, y: MID - 400 } }, wait = ms => new Promise(r => setTimeout(r, ms));
    const cap = t => { const c = $('#cap'); if (c) c.textContent = t; };
    cap('My year, 2027'); say('year'); await wait(3500);
    let i = 0;
    for (const m of memories) {
      if (film !== run) return;
      if (m.kind !== 'dream') { const b = built().find(b => b.m.id === m.id); run.at = b; } else run.at = { x: MID, y: MID, sky: true };
      cap(`${m.day}: ${m.title}`); chime(i++ % 5);
      let ms = 3200;
      if (m.has_voice) { try { const { memory } = await api('/memories/' + m.id); if (muted) throw 0; speaking?.pause(); speaking = new Audio(memory.voice); await speaking.play(); await new Promise(r => { speaking.onended = speaking.onpause = r; setTimeout(r, 30000); }); ms = 800; } catch {} }
      await wait(ms);
    }
    if (film !== run) return;
    cap('Thank you for visiting.'); say('thanks'); await wait(4000); if (film === run) A.stop();
  },
  stop: () => { film = null; speaking?.pause(); home(); }
};
const F = {
  register: async d => { const r = await api('/register', 'POST', { ...d, consent: d.consent === 'on' }); user = r.user; await load(); home(); say('welcome') || chime(); sheet(`<h2>Save your recovery code</h2><p>If you forget your password, this is the only way back. It is shown once.</p><h2>${esc(r.recovery)}</h2><div class="row"><button data-a="close">I saved it</button></div>`); },
  login: async d => { user = (await api('/login', 'POST', d)).user; await load(); close(); home(); say(hour() < 12 ? 'morning' : night() ? 'night' : 'welcome') || chime(); },
  recover: async d => { const r = await api('/recover', 'POST', d); sheet(`<h2>Password changed</h2><p>Your new recovery code:</p><h2>${esc(r.recovery)}</h2><div class="row"><button data-a="signin">Sign in</button></div>`); },
  memory: async (d, el) => {
    const file = el.querySelector('[name=photo]').files[0];
    const { id } = await api('/memories', 'POST', { kind: d.kind, title: d.title, body: d.body, day: d.day, star: d.star === 'on', photo: file ? await shrink(file) : null, voice: clip });
    await load(); await loadStars(); close(); home(); born = id; bornAt = performance.now() / 1000;
    const b = built().find(b => b.m.id === id); if (b) { driving = false; speed = 0; hero.x = b.x; hero.y = b.y + b.dir * 320; yaw = b.dir > 0 ? 0 : Math.PI; goal = null; home(); }
    say(d.kind) || chime(); toast(d.kind === 'dream' ? 'A new star is shining.' : 'Your city has grown.');
  },
  bye: async d => { await api('/delete-account', 'POST', d); user = null; memories = []; close(); home(); toast('Your account is deleted.'); },
  claim: async d => { await api('/claim', 'POST', d); user.admin = true; close(); A.keeper(); }
};
label();
document.addEventListener('click', async e => { const b = e.target.closest('[data-a]'); if (!b) return; startSound(); if (!['horn', 'drive'].includes(b.dataset.a)) sfx.tap(); try { await A[b.dataset.a](b.dataset, b); } catch (x) { toast(x.message); } });
document.addEventListener('submit', async e => {
  e.preventDefault(); const f = e.target, btn = f.querySelector('button:not([type])'), err = f.querySelector('.err'); btn.disabled = true; err.textContent = '';
  try { await F[f.dataset.f](Object.fromEntries(new FormData(f)), f); } catch (x) { err.textContent = x.message; } finally { btn.disabled = false; }
});
async function load() { memories = (await api('/memories')).memories; }
async function loadStars() { stars = (await api('/stars')).stars; }
async function loadVoice() { voice = await api('/village-voice'); Object.keys(PIC).forEach(k => { const src = voice['pic-' + k]; if (!src) delete pics[k]; else if (pics[k]?.src !== src) pics[k] = picture(src); }); if (voice.photo) { keeperPhoto = new Image(); keeperPhoto.src = voice.photo; } }
(async () => {
  requestAnimationFrame(frame); home();
  try { user = (await api('/me')).user; if (user) await load(); home(); await Promise.all([loadStars(), loadVoice()]); } catch (e) { toast(e.message); }
})();
