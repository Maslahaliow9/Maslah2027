'use strict';
const $ = s => document.querySelector(s);
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const KIND = { learn: 'Something I learned (a school)', family: 'Time with family (a home)', work: 'Work I finished (a market stall)', kind: 'A kind deed (a tree)', dream: 'A big dream (a star)' };
const LINE = { welcome: 'Welcome to my city.', year: 'This is my year, 2027.', building: 'A new building has grown.', learn: 'I learned something new.', family: 'Time with my family.', work: 'Work well done.', kind: 'A kind deed, a new tree.', dream: 'A new star for my dream.', morning: 'Good morning.', night: 'Good night.', thanks: 'Thank you for visiting. Come again.' };
let user = null, memories = [], stars = [], voice = {}, film = null;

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
  grunt: () => live() && tone(150 + Math.random() * 60, ac.currentTime, .16, .22, 'sawtooth', master, 80),
  scream: () => { if (!live()) return; for (const [delay, pitch] of [[0, 820], [.18, 1050]]) { const t = ac.currentTime + delay, o = ac.createOscillator(), wob = ac.createOscillator(), depth = ac.createGain(), f = ac.createBiquadFilter(), g = ac.createGain(); o.type = 'sawtooth'; o.frequency.setValueAtTime(pitch * .7, t); o.frequency.linearRampToValueAtTime(pitch, t + .12); o.frequency.linearRampToValueAtTime(pitch * .75, t + .6); wob.frequency.value = 7; depth.gain.value = 35; wob.connect(depth); depth.connect(o.frequency); f.type = 'bandpass'; f.frequency.value = 1300; f.Q.value = 1.4; g.gain.setValueAtTime(.001, t); g.gain.exponentialRampToValueAtTime(.16, t + .06); g.gain.exponentialRampToValueAtTime(.001, t + .65); o.connect(f); f.connect(g); g.connect(master); o.start(t); wob.start(t); o.stop(t + .7); wob.stop(t + .7); } },
  bird: () => live() && [0, .11, .24].forEach(d => tone(2200 + Math.random() * 900, ac.currentTime + d, .08, .035, 'sine', master, 3200))
};
// Called every frame: the engine follows the car, and now and then the city makes its own noises.
let quietFor = 2;
function soundscape(dt, dark, speed, goatNear) {
  if (!live()) return;
  engine.g.gain.setTargetAtTime(driving && vehicle === 'car' ? .11 + Math.abs(speed) / 6000 : 0, ac.currentTime, .1);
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

/* ---------- screens ---------- */
function sheet(html) { const s = $('#sheet'); s.innerHTML = `<div class="card">${html}</div>`; s.hidden = false; stick = { x: 0, y: 0 }; }
const close = () => { $('#sheet').hidden = true; recorder?.state === 'recording' && recorder.stop(); };
// Ask the phone to fill the screen and turn sideways. Phones that refuse still play normally.
async function goWide() {
  try { if (!document.fullscreenElement) await document.documentElement.requestFullscreen({ navigationUI: 'hide' }); await screen.orientation.lock('landscape'); } catch {}
}
function home() {
  $('#intro').hidden = playing; document.body.classList.toggle('playing', playing);
  shown = '';
  if (!playing) {
    $('#ui').innerHTML = `<div class="start"><button class="big" data-a="play">Enter the city</button><button class="quiet" data-a="signin">${user ? 'Switch account' : 'Sign in'}</button>${user ? '' : '<button class="quiet" data-a="join">Create account</button>'}${installer ? '<button class="quiet" data-a="install">Install app</button>' : ''}</div>`;
    return;
  }
  const pad = !driving || !wheelControls;
  const left = pad ? '<div id="joy" aria-label="Move"><div id="knob"></div></div>' : '<div id="wheel" role="slider" aria-label="Steering wheel" aria-valuemin="-1" aria-valuemax="1" aria-valuenow="0" tabindex="0"><i></i><i></i><i></i><b></b></div>';
  const rideButtons = driving ? `<button class="quiet" data-a="drive">Get out</button><button class="quiet" data-a="view">Camera</button><button class="quiet" data-a="controls">${wheelControls ? 'Use pad' : 'Use wheel'}</button>${vehicle === 'car' ? '<button class="quiet" data-a="horn">Horn</button>' : ''}` : '<button class="quiet" data-a="drive">Drive car</button><button class="quiet" data-a="cycle">Ride bicycle</button>';
  const right = driving ? (wheelControls ? '<div class="pedals"><button class="pedal brake" data-pedal="-1">Brake</button><button class="pedal gas" data-pedal="1">Gas</button></div>' : '') : '<div class="fight"><button class="round" data-hit="kick">Kick</button><button class="round" data-hit="punch">Punch</button></div>';
  $('#ui').innerHTML = `<div class="stats"><h1>Maslah City</h1><p id="money"></p><div class="bar" aria-label="Health"><div id="hp"></div></div><p id="mission" role="status"></p></div><button id="menu" class="quiet" data-a="menu">Menu</button>
  ${driving ? '<p id="speed">0 km/h</p>' : ''}<div class="left">${left}</div><div class="right"><button id="open" class="quiet" data-a="near" hidden></button><div class="rides">${rideButtons}</div>${right}</div>`;
  near = null; hud();
  document.querySelectorAll('[data-hit]').forEach(b => b.onpointerdown = e => { e.preventDefault(); startSound(); attack(b.dataset.hit); });
  const held = new Set();
  document.querySelectorAll('[data-pedal]').forEach(b => {
    const set = on => { on ? held.add(+b.dataset.pedal) : held.delete(+b.dataset.pedal); pedal = held.has(-1) ? -1 : held.has(1) ? 1 : 0; b.classList.toggle('down', on); };
    b.onpointerdown = e => { e.preventDefault(); startSound(); b.setPointerCapture(e.pointerId); set(true); }; b.onpointerup = b.onpointercancel = () => set(false);
  });
  const wheel = $('#wheel');
  if (wheel) {
    let id = null, startAngle = 0, turned = 0;
    const angle = e => { const r = wheel.getBoundingClientRect(); return Math.atan2(e.clientY - r.top - r.height / 2, e.clientX - r.left - r.width / 2); };
    const show = () => { wheel.style.transform = `rotate(${steer * 120}deg)`; wheel.setAttribute('aria-valuenow', steer.toFixed(2)); };
    wheel.onpointerdown = e => { id = e.pointerId; wheel.setPointerCapture(id); startAngle = angle(e); turned = steer; };
    wheel.onpointermove = e => { if (e.pointerId !== id) return; let d = angle(e) - startAngle; d = Math.atan2(Math.sin(d), Math.cos(d)); steer = Math.max(-1, Math.min(1, turned + d / (Math.PI * .66))); show(); };
    wheel.onpointerup = wheel.onpointercancel = () => { id = null; steer = 0; show(); };
  }
  const joy = $('#joy'), knob = $('#knob');
  if (joy) {
    let id = null;
    const move = e => { const r = joy.getBoundingClientRect(), h = r.width / 2; let x = (e.clientX - r.left - h) / (h * .7), y = (e.clientY - r.top - h) / (h * .7), m = Math.hypot(x, y); if (m > 1) { x /= m; y /= m; } stick = { x, y }; goal = null; knob.style.transform = `translate(${x * h * .55}px,${y * h * .55}px)`; };
    joy.onpointerdown = e => { id = e.pointerId; joy.setPointerCapture(id); move(e); };
    joy.onpointermove = e => { if (e.pointerId === id) move(e); };
    joy.onpointerup = joy.onpointercancel = () => { id = null; stick = { x: 0, y: 0 }; knob.style.transform = ''; };
  }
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
    <div class="row"><button data-a="close">Back to the game</button><button class="quiet" data-a="remove" data-id="${esc(m.id)}">Remove</button></div>`);
  say(m.kind);
}
let installer = null;
addEventListener('beforeinstallprompt', e => { e.preventDefault(); installer = e; if ($('#sheet').hidden && !film) home(); });
if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => {});
const A = {
  close,
  play: () => { goWide(); playing = true; home(); chime(); },
  cycle: () => toggleCar('bike'),
  view: () => nextView(),
  controls: () => { wheelControls = !wheelControls; pedal = steer = 0; stick = { x: 0, y: 0 }; home(); },
  skip: () => { game.job = null; clearThieves(); game.wait = 1; close(); },
  drive: () => toggleCar(driving ? vehicle : 'car'),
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
    sheet(`<h2>Keeper’s room</h2><p><b>${d.totals.users}</b> players · <b>${d.totals.active}</b> visited this week · <b>${d.totals.memories}</b> memories</p><p class="muted">${d.kinds.map(k => `${esc(k.kind)}: ${k.n}`).join(' · ')}</p>
    <h3>Your voice</h3><p class="muted">Press Record, say the line, then press Stop. Everyone can hear these.</p>${Object.entries(LINE).map(([k, v]) => `<div class="item">${esc(v)} ${d.voice.includes(k) ? '<b>Recorded</b>' : ''}<div class="row"><button data-a="kline" data-k="${k}">Record</button><button class="quiet" data-a="klisten" data-k="${k}">Listen</button></div></div>`).join('')}
    <h3>Players</h3>${d.users.map(u => `<div class="item"><b>${esc(u.name)}</b> ${esc(u.email)}<br><span class="muted">${u.memories} memories · last visit ${new Date(u.seen).toLocaleDateString()}</span> <button class="quiet" data-a="block" data-id="${esc(u.id)}" data-on="${u.blocked ? '' : 1}">${u.blocked ? 'Unblock' : 'Block'}</button></div>`).join('')}
    <h3>Shared stars</h3>${d.stars.map(s => `<div class="item">${esc(s.title)} <span class="muted">${s.reports} report(s)</span> <button class="quiet" data-a="star" data-id="${esc(s.id)}" data-on="${s.hidden ? '' : 1}">${s.hidden ? 'Show' : 'Hide'}</button></div>`).join('') || '<p class="muted">None yet.</p>'}
    <div class="row"><button data-a="close">Close</button></div>`);
  },
  kline: (d, b) => record(b, async data => { try { await api('/admin/asset', 'POST', { key: d.k, data }); await loadVoice(); toast('Saved.'); A.keeper(); } catch (x) { toast(x.message); } }),
  klisten: d => say(d.k) || toast('Not recorded yet.'),
  block: async d => { await api('/admin/block', 'POST', { id: d.id, on: !!d.on }); A.keeper(); },
  star: async d => { await api('/admin/star', 'POST', { id: d.id, hidden: !!d.on }); await loadStars(); A.keeper(); },
  film: async () => {
    if (!memories.length) return toast('Save a moment first, then play your film.');
    close(); $('#ui').innerHTML = '<div class="cap" id="cap" aria-live="polite"></div><div class="bottom"><button class="quiet" data-a="stop">Stop the film</button></div>';
    const run = film = { at: { x: 0, y: 0 } }, wait = ms => new Promise(r => setTimeout(r, ms));
    const cap = t => { const c = $('#cap'); if (c) c.textContent = t; };
    cap('My year, 2027'); say('year'); await wait(3500);
    let i = 0;
    for (const m of memories) {
      if (film !== run) return;
      run.at = built().find(b => b.m.id === m.id) || { x: 0, y: 0, sky: m.kind === 'dream' };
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
    await load(); await loadStars(); close(); home(); 
    const b = built().find(b => b.m.id === id); if (b) { driving = false; speed = 0; const f = front(b); hero.x = f.x; hero.y = f.y; camYaw = yaw = -b.ry; hero.face = Math.PI - yaw; camDist = 9; goal = null; home(); }
    say(d.kind) || chime(); toast(d.kind === 'dream' ? 'A new star is shining.' : 'Your city has grown.');
  },
  bye: async d => { await api('/delete-account', 'POST', d); user = null; memories = []; close(); home(); toast('Your account is deleted.'); },
  claim: async d => { await api('/claim', 'POST', d); user.admin = true; close(); A.keeper(); }
};
label();
document.addEventListener('click', async e => { const b = e.target.closest('[data-a]'); if (!b) return; startSound(); if (!['horn', 'drive', 'cycle'].includes(b.dataset.a)) sfx.tap(); try { await A[b.dataset.a](b.dataset, b); } catch (x) { toast(x.message); } });
document.addEventListener('submit', async e => {
  e.preventDefault(); const f = e.target, btn = f.querySelector('button:not([type])'), err = f.querySelector('.err'); btn.disabled = true; err.textContent = '';
  try { await F[f.dataset.f](Object.fromEntries(new FormData(f)), f); } catch (x) { err.textContent = x.message; } finally { btn.disabled = false; }
});
async function load() { memories = (await api('/memories')).memories; }
async function loadStars() { stars = (await api('/stars')).stars; }
async function loadVoice() { voice = await api('/village-voice'); }
(async () => {
  requestAnimationFrame(frame); home();
  try { user = (await api('/me')).user; if (user) await load(); home(); await Promise.all([loadStars(), loadVoice()]); } catch (e) { toast(e.message); }
})();
