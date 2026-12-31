'use strict';
const $ = s => document.querySelector(s);
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const KIND = { learn: 'Something I learned (a school)', family: 'Time with family (a home)', work: 'Work I finished (a market stall)', kind: 'A kind deed (a tree)', dream: 'A big dream (a star)' };
const LINE = { welcome: 'Welcome to my village.', year: 'This is my year, 2027.', building: 'A new building has grown.', learn: 'I learned something new.', family: 'Time with my family.', work: 'Work well done.', kind: 'A kind deed, a new tree.', dream: 'A new star for my dream.', morning: 'Good morning.', night: 'Good night.', thanks: 'Thank you for visiting. Come again.' };
const PIC = { walker: 'Person who walks (full body, standing)', learn: 'School', family: 'Home', work: 'Market stall', kind: 'Tree', well: 'Well', camel: 'Camel', goat: 'Goat' };
const pics = {}, photos = {};
const picture = src => { const i = new Image(); i.src = src; return i; };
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

/* ---------- sound ---------- */
let ac, speaking;
function chime(n = 0) {
  try {
    ac = ac || new (window.AudioContext || window.webkitAudioContext)(); ac.resume();
    [0, 4, 7, 12].forEach((s, i) => { const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + i * .12; o.frequency.value = 392 * 2 ** ((s + n) / 12); g.gain.setValueAtTime(.12, t); g.gain.exponentialRampToValueAtTime(.001, t + .7); o.connect(g); g.connect(ac.destination); o.start(t); o.stop(t + .7); });
  } catch {}
}
function say(key) { if (!voice[key]) return false; speaking?.pause(); speaking = new Audio(voice[key]); speaking.play().catch(() => {}); return true; }

/* ---------- the world ---------- */
const cv = $('#world'), g = cv.getContext('2d'), SIZE = 2000, MID = 1000;
let W = 0, H = 0, hero = { x: MID, y: MID + 130, step: 0, face: 1 }, stick = { x: 0, y: 0 }, goal = null, born = null;
function size() { const d = Math.min(2, devicePixelRatio || 1); W = innerWidth; H = innerHeight; cv.width = W * d; cv.height = H * d; g.setTransform(d, 0, 0, d, 0, 0); }
addEventListener('resize', size); size();
const rnd = i => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
// Buildings fill a widening spiral around the well, in the order they were saved.
const spot = i => { const a = i * 2.39996, r = 170 + 46 * Math.sqrt(i * 3.2); return { x: MID + Math.cos(a) * r * 1.05, y: MID + Math.sin(a) * r * .9 }; };
const built = () => memories.filter(m => m.kind !== 'dream').map((m, i) => ({ m, ...spot(i) }));
const hour = () => Number(new Intl.DateTimeFormat('en-GB', { hour: 'numeric', hourCycle: 'h23', timeZone: 'Africa/Nairobi' }).format(new Date()));
const night = () => { const h = hour(); return h >= 19 || h < 6; };

// A real photo, standing on the ground. Returns false when none has been uploaded.
function sprite(name, x, y, h, face = 1) {
  const i = pics[name]; if (!ready(i)) return false;
  const k = Math.min(h / i.naturalHeight, h * 1.5 / i.naturalWidth), w = i.naturalWidth * k, t = i.naturalHeight * k;
  shadow(x, y, w * .45); g.save(); g.translate(x, y); g.scale(face, 1); g.drawImage(i, -w / 2, -t + 4, w, t); g.restore(); return true;
}
// Grain for the ground, made once.
const sand = (() => {
  const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'), d = x.createImageData(256, 256);
  for (let i = 0; i < 65536; i++) { const n = (Math.random() - .5) * 34 + Math.sin((i >> 8) / 9 + Math.sin((i & 255) / 21)) * 5; d.data.set([196 + n, 145 + n, 98 + n * .8, 255], i * 4); }
  x.putImageData(d, 0, 0); return g.createPattern(c, 'repeat');
})();
function shadow(x, y, r) { g.fillStyle = 'rgba(40,15,20,.25)'; g.beginPath(); g.ellipse(x, y, r, r * .32, 0, 0, 7); g.fill(); }
function box(x, y, w, h, wall, roof, lit) {
  shadow(x, y, w * .7); g.fillStyle = wall; g.fillRect(x - w / 2, y - h, w, h);
  g.fillStyle = roof; g.beginPath(); g.moveTo(x - w / 2 - 10, y - h); g.lineTo(x, y - h - w * .42); g.lineTo(x + w / 2 + 10, y - h); g.fill();
  g.fillStyle = '#4a2b22'; g.fillRect(x - 9, y - 30, 18, 30);
  g.fillStyle = lit ? '#ffe08a' : '#7a5140'; g.fillRect(x - w / 2 + 9, y - h + 12, 14, 14); g.fillRect(x + w / 2 - 23, y - h + 12, 14, 14);
}
function tree(x, y, s = 1) {
  shadow(x, y, 34 * s); g.strokeStyle = '#5a3722'; g.lineWidth = 9 * s; g.beginPath(); g.moveTo(x, y); g.lineTo(x, y - 42 * s); g.lineTo(x - 20 * s, y - 66 * s); g.moveTo(x, y - 42 * s); g.lineTo(x + 22 * s, y - 68 * s); g.stroke();
  g.fillStyle = '#4f7a3a'; for (const [dx, dy, r] of [[-26, -72, 30], [24, -74, 34], [0, -88, 32]]) { g.beginPath(); g.ellipse(x + dx * s, y + dy * s, r * s, r * .42 * s, 0, 0, 7); g.fill(); }
}
const SHAPE = {
  learn: (x, y, l) => { box(x, y, 96, 58, '#f1e3c6', '#3f6fae', l); g.strokeStyle = '#3b2b2b'; g.lineWidth = 3; g.beginPath(); g.moveTo(x, y - 98); g.lineTo(x, y - 128); g.stroke(); g.fillStyle = '#ffce5c'; g.fillRect(x, y - 128, 22, 13); },
  family: (x, y, l) => box(x, y, 74, 52, '#d99a6c', '#8c3f35', l),
  work: (x, y) => { shadow(x, y, 46); g.fillStyle = '#6b442c'; g.fillRect(x - 38, y - 52, 6, 52); g.fillRect(x + 32, y - 52, 6, 52); g.fillRect(x - 36, y - 24, 72, 12); for (let i = 0; i < 6; i++) { g.fillStyle = i % 2 ? '#fff4e0' : '#e8735a'; g.fillRect(x - 42 + i * 14, y - 70, 14, 20); } for (let i = 0; i < 5; i++) { g.fillStyle = ['#ff9f43', '#7bc043', '#e8404a'][i % 3]; g.beginPath(); g.arc(x - 24 + i * 12, y - 29, 6, 0, 7); g.fill(); } },
  kind: (x, y) => tree(x, y, .9)
};
function person(x, y, step, face) {
  shadow(x, y, 16); const s = Math.sin(step) * 7;
  g.strokeStyle = '#1a1020'; g.lineWidth = 6; g.lineCap = 'round'; g.beginPath(); g.moveTo(x - 4, y - 20); g.lineTo(x - 4 + s, y - 2); g.moveTo(x + 4, y - 20); g.lineTo(x + 4 - s, y - 2); g.stroke();
  g.fillStyle = '#1f7a6b'; g.fillRect(x - 10, y - 46, 20, 28); g.fillStyle = '#8a5a3c'; g.beginPath(); g.arc(x, y - 56, 11, 0, 7); g.fill();
  g.fillStyle = '#1a1020'; g.beginPath(); g.arc(x, y - 59, 11, Math.PI, 0); g.fill(); g.fillRect(x + face * 3, y - 57, 3, 3);
}
function animal(x, y, camel, face) {
  shadow(x, y, camel ? 30 : 16); g.save(); g.translate(x, y); g.scale(face, 1); g.fillStyle = g.strokeStyle = camel ? '#b98a55' : '#efe6da'; g.lineWidth = camel ? 5 : 3;
  const k = camel ? 1 : .55;
  g.beginPath(); for (const l of [-18, -8, 8, 18]) { g.moveTo(l * k, -22 * k); g.lineTo(l * k, 0); } g.stroke();
  g.beginPath(); g.ellipse(0, -28 * k, 26 * k, 13 * k, 0, 0, 7); g.fill(); if (camel) { g.beginPath(); g.ellipse(-3, -40, 11, 10, 0, 0, 7); g.fill(); }
  g.beginPath(); g.moveTo(20 * k, -30 * k); g.lineTo(32 * k, -52 * k); g.stroke(); g.beginPath(); g.ellipse(35 * k, -54 * k, 9 * k, 6 * k, 0, 0, 7); g.fill(); g.restore();
}
// Each moment's own photo stands beside its building. Fetched only when it comes into view.
function memoryPhoto(id, x, y, cx, cy) {
  if (Math.abs(x - cx) > W / 2 + 80 || Math.abs(y - cy) > H / 2 + 120) return;
  if (!(id in photos)) { photos[id] = null; api('/memories/' + id).then(r => photos[id] = picture(r.memory.photo)).catch(() => delete photos[id]); }
  const i = photos[id]; if (!ready(i)) return;
  const s = Math.min(i.naturalWidth, i.naturalHeight); shadow(x + 62, y + 4, 34);
  g.fillStyle = '#fff'; g.fillRect(x + 30, y - 66, 66, 66); g.drawImage(i, (i.naturalWidth - s) / 2, (i.naturalHeight - s) / 2, s, s, x + 33, y - 63, 60, 60);
}
function draw(now) {
  const t = now / 1000, dark = night();
  const focus = film?.at || hero, camX = Math.max(W / 2, Math.min(SIZE - W / 2, focus.x)), camY = Math.max(H / 2, Math.min(SIZE - H / 2, focus.y - 40));
  if (film) { film.cam = film.cam || { x: camX, y: camY }; film.cam.x += (camX - film.cam.x) * .04; film.cam.y += (camY - film.cam.y) * .04; }
  const cx = film ? film.cam.x : camX, cy = film ? film.cam.y : camY;
  g.save(); g.translate(W / 2 - cx, H / 2 - cy); g.fillStyle = sand; g.fillRect(cx - W / 2 - 2, cy - H / 2 - 2, W + 4, H + 4);
  for (let i = 0; i < 700; i++) { const x = rnd(i) * SIZE, y = rnd(i + 999) * SIZE; g.fillStyle = i % 9 ? '#a9784c' : '#6f7436'; g.fillRect(x, y, i % 9 ? 6 : 3, i % 9 ? 3 : 9); }
  g.strokeStyle = '#e8bd85'; g.lineWidth = 34; g.lineCap = 'round'; g.beginPath(); g.moveTo(MID, MID); for (const b of built()) { g.moveTo(MID, MID); g.quadraticCurveTo((MID + b.x) / 2 + 40, (MID + b.y) / 2 - 30, b.x, b.y); } g.stroke();
  const items = [];
  items.push({ y: MID, f: () => { if (sprite('well', MID, MID, 80)) return; shadow(MID, MID, 42); g.fillStyle = '#8d8076'; g.beginPath(); g.ellipse(MID, MID - 14, 34, 16, 0, 0, 7); g.fill(); g.fillRect(MID - 34, MID - 14, 68, 14); g.fillStyle = '#2b5d8a'; g.beginPath(); g.ellipse(MID, MID - 15, 24, 10, 0, 0, 7); g.fill(); g.strokeStyle = '#5a3722'; g.lineWidth = 5; g.strokeRect(MID - 30, MID - 62, 60, 46); } });
  items.push({ y: MID - 90, f: () => sprite('kind', MID - 110, MID - 90, 190) || tree(MID - 110, MID - 90, 1.6) });
  items.push({ y: MID + 190, f: () => { // entrance sign with the keeper's photo
    const x = MID - 70, y = MID + 190; shadow(x, y, 30); g.fillStyle = '#5a3722'; g.fillRect(x - 3, y - 40, 6, 40); g.fillStyle = '#fff4e0'; g.fillRect(x - 34, y - 106, 68, 68);
    if (keeperPhoto?.complete && keeperPhoto.naturalWidth) { const s = Math.min(keeperPhoto.naturalWidth, keeperPhoto.naturalHeight); g.drawImage(keeperPhoto, (keeperPhoto.naturalWidth - s) / 2, (keeperPhoto.naturalHeight - s) / 2, s, s, x - 30, y - 102, 60, 60); }
    else { g.fillStyle = '#2a1e4d'; g.font = '700 14px Unbounded,sans-serif'; g.textAlign = 'center'; g.fillText('2027', x, y - 67); } } });
  for (const b of built()) items.push({ y: b.y, f: () => {
    const age = born === b.m.id ? Math.min(1, (t - bornAt) / 1.2) : 1;
    g.save(); g.translate(b.x, b.y); g.scale(1, .1 + .9 * age); g.translate(-b.x, -b.y); sprite(b.m.kind, b.x, b.y, 120) || SHAPE[b.m.kind](b.x, b.y, dark); g.restore();
    if (b.m.has_photo) memoryPhoto(b.m.id, b.x, b.y, cx, cy);
    g.font = '700 13px Karla,sans-serif'; g.textAlign = 'center'; g.lineWidth = 4; g.strokeStyle = '#2a1e4dcc'; const label = b.m.title.length > 20 ? b.m.title.slice(0, 19) + '…' : b.m.title; g.strokeText(label, b.x, b.y + 20); g.fillStyle = '#fff'; g.fillText(label, b.x, b.y + 20); } });
  for (let i = 0; i < 6; i++) { const r = 260 + i * 65, a = t * (.04 + i * .006) * (i % 2 ? 1 : -1) + i * 2; const x = MID + Math.cos(a) * r, y = MID + Math.sin(a) * r * .8; items.push({ y, f: () => { const face = (i % 2 ? -1 : 1) * Math.sin(a) > 0 ? 1 : -1; sprite(i < 2 ? 'camel' : 'goat', x, y, i < 2 ? 95 : 50, face) || animal(x, y, i < 2, face); } }); }
  for (let i = 0; i < 40; i++) { const x = rnd(i + 50) * SIZE, y = rnd(i + 70) * SIZE; if (Math.hypot(x - MID, y - MID) > 640) items.push({ y, f: () => sprite('kind', x, y, 70 + rnd(i) * 70) || tree(x, y, .5 + rnd(i) * .5) }); }
  if (!film) items.push({ y: hero.y, f: () => sprite('walker', hero.x, hero.y - Math.abs(Math.sin(hero.step)) * 4, 100, hero.face) || person(hero.x, hero.y, hero.step, hero.face) });
  items.sort((a, b) => a.y - b.y).forEach(o => o.f());
  g.restore();
  if (dark) {
    g.fillStyle = 'rgba(20,26,96,.36)'; g.fillRect(0, 0, W, H);
    g.fillStyle = '#fdf0c4'; g.beginPath(); g.arc(W - 44, 96, 17, -1.25, 1.9); g.arc(W - 53, 94, 15.6, 1.55, -.95, true); g.fill();
  }
  // Dreams shine above the village: yours in gold, other people's shared ones in white.
  const mine = memories.filter(m => m.kind === 'dream');
  [...mine.map(m => ({ gold: true, id: m.id })), ...stars.filter(s => !mine.some(m => m.id === s.id))].slice(0, 70).forEach((s, i) => {
    const x = 20 + rnd(i + 5) * (W - 40), y = 82 + rnd(i + 17) * H * .2, r = (s.gold ? 5 : 3) + Math.sin(t * 2 + i) * 1;
    g.fillStyle = s.gold ? '#ffce5c' : '#fff'; g.shadowColor = g.fillStyle; g.shadowBlur = 12; g.beginPath(); for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4, q = k % 2 ? r * .35 : r * 1.5; g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } g.fill(); g.shadowBlur = 0;
  });
}
let last = 0, bornAt = 0, near = null;
function frame(now) {
  const dt = Math.min(.05, (now - last) / 1000); last = now;
  if (user && !film && $('#sheet').hidden) {
    let dx = stick.x, dy = stick.y;
    if (!dx && !dy && goal) { const d = Math.hypot(goal.x - hero.x, goal.y - hero.y); if (d < 6) goal = null; else { dx = (goal.x - hero.x) / d; dy = (goal.y - hero.y) / d; } }
    if (dx || dy) { hero.x = Math.max(40, Math.min(SIZE - 40, hero.x + dx * 190 * dt)); hero.y = Math.max(60, Math.min(SIZE - 30, hero.y + dy * 190 * dt)); hero.step += dt * 12; if (Math.abs(dx) > .2) hero.face = Math.sign(dx); }
    const n = built().find(b => Math.hypot(b.x - hero.x, b.y - hero.y) < 75) || null;
    if (n?.m.id !== near?.m.id) { near = n; const b = $('#open'); if (b) { b.hidden = !n; if (n) b.textContent = 'Open: ' + n.m.title.slice(0, 22); } }
  }
  draw(now); requestAnimationFrame(frame);
}
const keys = {};
addEventListener('keydown', e => { if (!$('#sheet').hidden) return; keys[e.key] = 1; drive(); });
addEventListener('keyup', e => { delete keys[e.key]; drive(); });
function drive() { stick = { x: (keys.ArrowRight ? 1 : 0) - (keys.ArrowLeft ? 1 : 0), y: (keys.ArrowDown ? 1 : 0) - (keys.ArrowUp ? 1 : 0) }; }
cv.addEventListener('pointerdown', e => {
  if (!user || film) return;
  const camX = Math.max(W / 2, Math.min(SIZE - W / 2, hero.x)), camY = Math.max(H / 2, Math.min(SIZE - H / 2, hero.y - 40));
  const x = e.clientX - W / 2 + camX, y = e.clientY - H / 2 + camY;
  const b = built().find(b => Math.abs(b.x - x) < 55 && y > b.y - 110 && y < b.y + 25);
  if (b) openMemory(b.m.id); else goal = { x, y };
});

/* ---------- screens ---------- */
function sheet(html) { const s = $('#sheet'); s.innerHTML = `<div class="card">${html}</div>`; s.hidden = false; stick = { x: 0, y: 0 }; }
const close = () => { $('#sheet').hidden = true; recorder?.state === 'recording' && recorder.stop(); };
function home() {
  $('#intro').hidden = !!user;
  if (!user) {
    $('#ui').innerHTML = `<div class="bottom" style="justify-content:center;flex-wrap:wrap"><button class="big" data-a="join">Start my village</button><button class="quiet big" data-a="signin">Sign in</button>${installer ? '<button class="quiet big" data-a="install">Install app</button>' : ''}</div>`;
    return;
  }
  const days = Math.ceil((Date.parse('2028-01-01T00:00:00+03:00') - Date.now()) / 864e5), until = Math.ceil((Date.parse('2027-01-01T00:00:00+03:00') - Date.now()) / 864e5);
  $('#ui').innerHTML = `<div class="top"><div><h1>${esc(user.name.split(' ')[0])}'s village</h1><p>${until > 0 ? `2027 begins in ${until} day${until === 1 ? "" : "s"}` : `${Math.max(0, days)} days left of 2027`} · ${memories.length} memories</p></div><button class="quiet" data-a="menu">Menu</button></div>
  <div class="bottom"><div id="joy" aria-label="Walk"><div id="knob"></div></div><div class="side"><button id="open" class="quiet" data-a="near" hidden></button><button class="big" data-a="add">+ Save a moment</button></div></div>`;
  near = null;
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
  sheet(`<h2>${esc(m.title)}</h2><p class="muted">${esc(KIND[m.kind])} · ${esc(m.day)}</p>${m.photo ? `<img src="${esc(m.photo)}" alt="">` : ''}<p class="pre">${esc(m.body)}</p>${m.voice ? `<audio controls src="${esc(m.voice)}"></audio>` : ''}
    <div class="row"><button data-a="close">Back to the village</button><button class="quiet" data-a="remove" data-id="${esc(m.id)}">Remove</button></div>`);
  say(m.kind);
}
let installer = null;
addEventListener('beforeinstallprompt', e => { e.preventDefault(); installer = e; if ($('#sheet').hidden && !film) home(); });
if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => {});
const A = {
  close,
  install: async () => { installer?.prompt(); installer = null; home(); },
  join: () => form('Start your village', 'register', field('Your name', 'name', 'required minlength="2" autocomplete="name"') + field('Email', 'email', 'type="email" required autocomplete="email"') + field('Password (at least 8 characters)', 'password', 'type="password" required minlength="8" autocomplete="new-password"') +
    `<label style="font-weight:400"><input type="checkbox" name="consent" required>I agree. My memories are private, except dreams I choose to share as stars. The keeper of this village can see my name, email, how many memories I have and when I visit. I will not post anything harmful.</label>`, 'Start my village'),
  signin: () => form('Welcome back', 'login', field('Email', 'email', 'type="email" required autocomplete="email"') + field('Password', 'password', 'type="password" required autocomplete="current-password"'), 'Sign in', '<div class="row"><button class="quiet" data-a="forgot">Forgot password</button></div>'),
  forgot: () => form('Reset password', 'recover', field('Email', 'email', 'type="email" required') + field('Recovery code', 'code', 'required') + field('New password', 'password', 'type="password" required minlength="8"'), 'Set new password'),
  add: () => {
    clip = null; const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Nairobi' }).format(new Date());
    form('Save a moment', 'memory', `<label>What kind of moment?<select name="kind">${Object.entries(KIND).map(([k, v]) => `<option value="${k}">${v}</option>`).join('')}</select></label>` + field('Short title', 'title', 'required minlength="2" maxlength="60"') +
      `<label>The story<textarea name="body" rows="3" maxlength="800"></textarea></label>` + field('Date', 'day', `type="date" required value="${today}" max="${today}"`) + `<label>Photo (optional)<input type="file" name="photo" accept="image/*"></label>
      <div class="row"><button type="button" class="quiet" data-a="rec">Record a voice note</button><span id="recok" class="muted"></span></div>
      <label style="font-weight:400;margin-top:10px"><input type="checkbox" name="star">If it is a dream, show its title and my first name to everyone as a star</label>`, 'Grow my village');
  },
  rec: (d, b) => record(b, data => { clip = data; const s = $('#recok'); if (s) s.textContent = 'Voice note ready.'; }),
  near: () => near && openMemory(near.m.id),
  remove: async (d, b) => { if (b.textContent !== 'Tap again to remove') return b.textContent = 'Tap again to remove'; await api('/memories/' + d.id, 'DELETE'); await load(); close(); home(); },
  menu: () => sheet(`<h2>Menu</h2><div class="row"><button data-a="film">Play the film of my year</button><button class="quiet" data-a="list">All my memories</button><button class="quiet" data-a="starlist">Stars from others</button>${installer ? '<button class="quiet" data-a="install">Install app</button>' : ''}${user.admin ? '<button class="quiet" data-a="keeper">Keeper’s room</button>' : '<button class="quiet" data-a="claim">I am the keeper</button>'}<button class="quiet" data-a="out">Sign out</button><button class="quiet" data-a="bye">Delete my account</button></div><div class="row"><button data-a="close">Back to the village</button></div>`),
  list: () => sheet(`<h2>My memories</h2>${memories.map(m => `<div class="item"><button class="quiet" data-a="see" data-id="${esc(m.id)}">${esc(m.title)}</button> <span class="muted">${esc(m.day)}</span></div>`).join('') || '<p class="muted">Nothing yet. Save your first moment.</p>'}<div class="row"><button data-a="close">Close</button></div>`),
  see: d => openMemory(d.id),
  starlist: () => sheet(`<h2>Stars from others</h2>${stars.map(s => `<div class="item"><b>${esc(s.who)}</b>: ${esc(s.title)} <button class="quiet" data-a="report" data-id="${esc(s.id)}">Report</button></div>`).join('') || '<p class="muted">No shared dreams yet.</p>'}<div class="row"><button data-a="close">Close</button></div>`),
  report: async d => { await api(`/stars/${d.id}/report`, 'POST', {}); toast('Reported. Thank you.'); },
  out: async () => { await api('/logout', 'POST', {}); user = null; memories = []; close(); home(); },
  bye: () => form('Delete my account', 'bye', '<p>This removes your village and every memory for good.</p>' + field('Your password', 'password', 'type="password" required'), 'Delete everything'),
  claim: () => form('Keeper setup', 'claim', field('Setup code', 'code', 'type="password" required'), 'Become the keeper'),
  keeper: async () => {
    const d = await api('/admin');
    sheet(`<h2>Keeper’s room</h2><p><b>${d.totals.users}</b> villagers · <b>${d.totals.active}</b> visited this week · <b>${d.totals.memories}</b> memories</p><p class="muted">${d.kinds.map(k => `${esc(k.kind)}: ${k.n}`).join(' · ')}</p>
    <h3>Entrance photo</h3><p class="muted">Everyone who opens the village can see it.</p><input type="file" accept="image/*" id="kphoto">
    <h3>Real pictures for the village</h3><p class="muted">Everyone sees these. A picture on a plain white background looks best. Use your own photos or pictures you are allowed to use.</p>${Object.entries(PIC).map(([k, v]) => `<div class="item"><label>${v} ${d.voice.includes('pic-' + k) ? '(added)' : ''}<input type="file" accept="image/*" data-pic="pic-${k}"></label>${d.voice.includes('pic-' + k) ? `<button class="quiet" data-a="nopic" data-k="pic-${k}">Remove</button>` : ''}</div>`).join('')}
    <h3>Your voice</h3><p class="muted">Press Record, say the line, then press Stop. Everyone can hear these.</p>${Object.entries(LINE).map(([k, v]) => `<div class="item">${esc(v)} ${d.voice.includes(k) ? '<b>Recorded</b>' : ''}<div class="row"><button data-a="kline" data-k="${k}">Record</button><button class="quiet" data-a="klisten" data-k="${k}">Listen</button></div></div>`).join('')}
    <h3>Villagers</h3>${d.users.map(u => `<div class="item"><b>${esc(u.name)}</b> ${esc(u.email)}<br><span class="muted">${u.memories} memories · last visit ${new Date(u.seen).toLocaleDateString()}</span> <button class="quiet" data-a="block" data-id="${esc(u.id)}" data-on="${u.blocked ? '' : 1}">${u.blocked ? 'Unblock' : 'Block'}</button></div>`).join('')}
    <h3>Shared stars</h3>${d.stars.map(s => `<div class="item">${esc(s.title)} <span class="muted">${s.reports} report(s)</span> <button class="quiet" data-a="star" data-id="${esc(s.id)}" data-on="${s.hidden ? '' : 1}">${s.hidden ? 'Show' : 'Hide'}</button></div>`).join('') || '<p class="muted">None yet.</p>'}
    <div class="row"><button data-a="close">Close</button></div>`);
    document.querySelectorAll('[data-pic]').forEach(el => el.onchange = async () => { try { await api('/admin/asset', 'POST', { key: el.dataset.pic, data: await cutout(el.files[0]) }); await loadVoice(); toast('Picture added to the village.'); A.keeper(); } catch (x) { toast(x.message); } });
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
    const run = film = { at: { x: MID, y: MID } }, wait = ms => new Promise(r => setTimeout(r, ms));
    const cap = t => { const c = $('#cap'); if (c) c.textContent = t; };
    cap('My year, 2027'); say('year'); await wait(3500);
    let i = 0;
    for (const m of memories) {
      if (film !== run) return;
      if (m.kind !== 'dream') { const b = built().find(b => b.m.id === m.id); run.at = { x: b.x, y: b.y }; } else run.at = { x: MID, y: MID - 300 };
      cap(`${m.day}: ${m.title}`); chime(i++ % 5);
      let ms = 3200;
      if (m.has_voice) { try { const { memory } = await api('/memories/' + m.id); speaking?.pause(); speaking = new Audio(memory.voice); await speaking.play(); await new Promise(r => { speaking.onended = speaking.onpause = r; setTimeout(r, 30000); }); ms = 800; } catch {} }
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
    const b = built().find(b => b.m.id === id); if (b) { hero.x = b.x; hero.y = b.y + 80; goal = null; }
    say(d.kind) || chime(); toast(d.kind === 'dream' ? 'A new star is shining.' : 'Your village has grown.');
  },
  bye: async d => { await api('/delete-account', 'POST', d); user = null; memories = []; close(); home(); toast('Your account is deleted.'); },
  claim: async d => { await api('/claim', 'POST', d); user.admin = true; close(); A.keeper(); }
};
document.addEventListener('click', async e => { const b = e.target.closest('[data-a]'); if (!b) return; try { await A[b.dataset.a](b.dataset, b); } catch (x) { toast(x.message); } });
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
