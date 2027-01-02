'use strict';
// Original music written for Maslah City, so it belongs to the game and nobody else's rights are used.
// Nature sounds and weather are made here too.
const STATIONS = {
  city: { name: 'City morning', bpm: 97, chords: [[0, 3, 7], [-4, 0, 3], [3, 7, 10], [-2, 2, 5]], tune: [12, null, 15, 17, 19, null, 17, 15, 12, null, 10, 12, 15, null, null, null, 19, null, 22, 19, 17, null, 15, 17, 12, null, 10, 7, 12, null, null, null], kick: 'x..x..x.', snare: '....', hat: 'xxxxxxxx', lead: 'bell', bass: 'x....x..' },
  afro: { name: 'Nairobi dance', bpm: 112, chords: [[0, 4, 7], [5, 9, 12], [7, 11, 14], [5, 9, 12]], tune: [12, 16, null, 19, 16, null, 21, 19, null, 16, 17, null, 16, 14, 12, null, 19, null, 19, 21, 24, null, 21, 19, 16, null, 14, 16, 12, null, null, null], kick: 'x..x.x..', snare: '..x...x.', hat: 'x.xxx.xx', lead: 'marimba', bass: 'x..x..x.' },
  drive: { name: 'Highway drive', bpm: 128, chords: [[-3, 0, 4], [-7, -3, 0], [0, 4, 7], [-5, -1, 2]], tune: [16, null, 16, 19, null, 16, 14, null, 12, null, 14, 16, null, null, 9, 12, 16, null, 16, 19, null, 21, 19, null, 24, null, 21, 19, null, 16, null, null], kick: 'x.x.x.x.', snare: '..x...x.', hat: '.x.x.x.x', lead: 'synth', bass: 'xxxxxxxx' },
  desert: { name: 'Desert oud', bpm: 76, chords: [[-5, 2, 7], [-5, 2, 7], [-4, 0, 7], [-5, 2, 7]], tune: [7, 8, 11, 12, null, 11, 8, 7, 5, null, 7, null, null, null, 2, 5, 7, null, 8, 7, 11, 8, 7, 5, 2, 3, 2, null, -5, null, null, null], kick: 'x.......', snare: '......x.', hat: '..x...x.', lead: 'oud', bass: 'x...x...' },
  calm: { name: 'Quiet evening', bpm: 66, chords: [[-9, -5, -2, 2], [-7, -4, 0, 3], [-12, -9, -5, -2], [-2, 2, 5, 9]], tune: [null, null, 14, null, 10, null, null, null, null, null, 15, 12, null, null, null, null, null, null, 17, null, 14, null, 10, null, null, null, 12, null, null, null, null, null], kick: '........', snare: '....x...', hat: '..x.....', lead: 'bell', bass: 'x.......' }
};
const VOICES = {
  bell: (n, t) => { tone(NOTE(n), t, .6, .09, 'sine', musicBus); tone(NOTE(n + 12), t, .25, .018, 'sine', musicBus); },
  marimba: (n, t) => { tone(NOTE(n), t, .32, .13, 'sine', musicBus); tone(NOTE(n) * 4, t, .07, .03, 'sine', musicBus); },
  synth: (n, t) => { tone(NOTE(n), t, .22, .035, 'square', musicBus); tone(NOTE(n) * 1.005, t, .3, .03, 'sawtooth', musicBus); },
  oud: (n, t) => { tone(NOTE(n), t, .55, .06, 'sawtooth', musicBus); tone(NOTE(n) * 2, t, .18, .025, 'triangle', musicBus); }
};
let step = 0, nextAt = 0;
function schedule() {
  const s = STATIONS[settings.station]; if (!ac || ac.state !== 'running' || !s) return;
  if (nextAt < ac.currentTime) nextAt = ac.currentTime + .05;
  const eighth = 30 / s.bpm;
  while (nextAt < ac.currentTime + .6) {
    const chord = s.chords[Math.floor(step / 8) % s.chords.length], beat = step % 8, t = nextAt;
    if (beat === 0) for (const n of chord) tone(NOTE(n), t, eighth * 8, .035, 'triangle', musicBus);
    if (s.bass[beat] === 'x') tone(NOTE(chord[0] - 12), t, eighth * 1.4, .15, 'triangle', musicBus);
    if (s.kick[beat] === 'x') tone(140, t, .16, .34, 'sine', musicBus, 45);
    if (s.snare[beat] === 'x') { noise(t, .14, .16, 1900, musicBus); tone(190, t, .08, .08, 'triangle', musicBus, 130); }
    if (s.hat[beat] === 'x') noise(t, .04, beat % 2 ? .05 : .03, 8000, musicBus);
    const m = s.tune[step % s.tune.length]; if (m !== null) VOICES[s.lead](m, t);
    nextAt += eighth; step++;
  }
}

/* ---------- the air outside: wind, waves, town hum, rain, birds and crickets ---------- */
let air = null;
function makeAir() {
  const buf = ac.createBuffer(1, ac.sampleRate * 3, ac.sampleRate), d = buf.getChannelData(0); let low = 0;
  for (let i = 0; i < d.length; i++) { const w = Math.random() * 2 - 1; low = (low + .02 * w) / 1.02; d[i] = i % 2 ? w * .5 : low * 3.5; }
  const bus = ac.createGain(); bus.connect(master);
  const bed = (type, freq, q) => { const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = buf; s.loop = true; f.type = type; f.frequency.value = freq; f.Q.value = q; g.gain.value = 0; s.connect(f); f.connect(g); g.connect(bus); s.start(0, Math.random() * 2); return { f, g }; };
  air = { bus, wind: bed('bandpass', 400, .7), sea: bed('lowpass', 700, .5), town: bed('lowpass', 220, .5), rain: bed('highpass', 1800, .4) };
}
const chirp = (base, times, gap, slide) => { for (let i = 0; i < times; i++) tone(base + Math.random() * 300, ac.currentTime + i * gap, gap * .7, .045, 'sine', air.bus, base * slide); };
const BIRDS = [() => chirp(2600, 3, .11, 1.35), () => chirp(3400, 6, .07, .8), () => chirp(1900, 2, .22, 1.6), () => chirp(4100, 4, .09, 1.1)];
let birdT = 1, clock = 0;
function ambience(dt) {
  if (!live()) return; if (!air) makeAir();
  clock += dt;
  const indoors = !!room, dark = isDark(), city = land.back === 'city' || land.cabs, gain = (node, v) => node.g.gain.setTargetAtTime(v, ac.currentTime, .6);
  air.bus.gain.setTargetAtTime(settings.nature / 100 * (indoors ? .25 : 1), ac.currentTime, .3);
  const flying = driving && vehicle === 'heli';
  gain(air.wind, .16 + Math.sin(clock * .35) * .08 + (flying ? heli.alt / 150 : 0) + (driving ? Math.min(.25, Math.abs(speed) / 90) : 0));
  gain(air.sea, land.sea ? .18 + Math.pow(Math.max(0, Math.sin(clock * .7)), 2) * .55 * (hero.y > 60 ? 1 : .35) : 0);
  gain(air.town, city ? .45 : .06);
  gain(air.rain, raining ? (indoors ? .12 : .4) : 0);
  if ((birdT -= dt) > 0 || indoors || raining) return;
  birdT = dark ? .5 : city ? 6 + Math.random() * 8 : 1.2 + Math.random() * 4;
  if (dark) { for (let i = 0; i < 4; i++) tone(4300, ac.currentTime + i * .06, .025, .018, 'sine', air.bus); } else BIRDS[Math.floor(Math.random() * BIRDS.length)]();
}

/* ---------- weather ---------- */
let raining = false, weatherT = 90;
const RAINY = ['home', 'village', 'farm', 'forest', 'london', 'paris', 'amsterdam', 'newyork', 'toronto', 'bridge', 'islands'];
const dropCount = 500, rainGeo = new THREE.BufferGeometry(), rainPos = new Float32Array(dropCount * 6);
for (let i = 0; i < dropCount; i++) { const x = (Math.random() - .5) * 40, y = Math.random() * 16, z = (Math.random() - .5) * 40; rainPos.set([x, y, z, x, y + .5, z], i * 6); }
rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPos, 3));
const rain = new THREE.LineSegments(rainGeo, new THREE.LineBasicMaterial({ color: 0xbfd4ee, transparent: true, opacity: .55 }));
rain.visible = false; rain.frustumCulled = false; scene.add(rain);
function weather(dt) {
  if (settings.weather === 'clear') raining = false;
  else if (settings.weather === 'rain') raining = true;
  else if ((weatherT -= dt) <= 0) { raining = !raining && RAINY.includes(land.id) && Math.random() < .35; weatherT = raining ? 45 : 80 + Math.random() * 90; if (raining && playing) toast('It is starting to rain.'); }
  if (!RAINY.includes(land.id) && settings.weather !== 'rain') raining = false;
  rain.visible = raining && !room;
  if (!rain.visible) return;
  for (let i = 0; i < dropCount; i++) { let y = rainPos[i * 6 + 1] - dt * 18; if (y < 0) y += 16; rainPos[i * 6 + 1] = y; rainPos[i * 6 + 4] = y + .5; }
  rainGeo.attributes.position.needsUpdate = true; rain.position.set(cam.position.x, 0, cam.position.z);
}
