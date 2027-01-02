'use strict';
// Talking to people, how they feel, a pet, your own home with a gym and pool, eating and swimming.
const NAMES_M = ['Hassan', 'Brian', 'Yusuf', 'Kevin', 'Abdi', 'Otieno', 'Daniel', 'Omar'], NAMES_F = ['Amina', 'Fatuma', 'Grace', 'Halima', 'Wanjiru', 'Sadia', 'Mercy', 'Nasra'];
folk.forEach((p, i) => { const woman = !!LOOKS[i % LOOKS.length].woman; Object.assign(p, { woman, name: (woman ? NAMES_F : NAMES_M)[i % 8], hurt: 0, hits: 0, down: 0, talking: 0, liked: 0 }); });
let bubbles = [], acting = null;
// People speak aloud with the phone's own voice where it has one.
function speak(text, woman) {
  try { if (!settings.sound || !window.speechSynthesis) return; speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(text); u.pitch = woman ? 1.35 : .85; u.rate = 1; u.volume = settings.effects / 100; speechSynthesis.speak(u); } catch {}
}
function say_(person, text) { bubbles = bubbles.filter(b => b.who !== person); bubbles.push({ who: person, text, t: 3.2 }); speak(text, person.woman); }
const LINES = {
  greet: ['Peace be upon you. I am well, and you?', 'Hello! Lovely day in town.', 'Hi there. How is your family?', 'Sasa! Things are good.'],
  way: ['The market is south of the crossroads, go and see.', 'Your home has a pool. Lucky you!', 'The car showroom is behind the houses, west side.', 'Drive to the end of a road to reach the next town.'],
  joke: ['Ha ha! That one is good.', 'Why did the goat cross the road? To avoid your driving!', 'You made my morning.', 'I will tell that one at home.'],
  gift: ['Thank you so much! You are kind.', 'May you be blessed.', 'I will not forget this.']
};
const any = list => list[Math.floor(Math.random() * list.length)];
let partner = null;
function talkTo(p) {
  partner = p; p.talking = 12;
  if (p.hurt > 0 || p.liked < 0) return say_(p, 'Leave me alone. You hurt me.');
  sheet(`<h2>${p.name}</h2><p class="muted">${p.liked > 1 ? 'Is happy to see you.' : 'Stops to talk with you.'}</p><div class="row"><button data-a="chat" data-k="greet">Greet</button><button class="quiet" data-a="chat" data-k="way">Ask for directions</button><button class="quiet" data-a="chat" data-k="joke">Tell a joke</button><button class="quiet" data-a="chat" data-k="gift">Give KSh 20</button><button class="quiet" data-a="close">Goodbye</button></div>`);
}
function chat(kind) {
  close(); const p = partner; if (!p) return;
  if (kind === 'gift' && !pay(20, `Gave ${p.name} a gift`)) return;
  p.liked += kind === 'gift' ? 2 : 1; p.talking = 5; story.talks = (story.talks || 0) + 1; saveStory(); say_(p, any(LINES[kind])); chime(1);
}
// Hitting a townsperson hurts them: they cry out, fall, remember it, and you are fined.
function hitPerson(p, kick) {
  p.hurt = 4; p.hits++; p.liked = -3; p.talking = 0; sfx.grunt(); navigator.vibrate?.(40);
  say_(p, any(['Ouch! Why did you do that?', 'Stop it! That hurts!', 'Help! Somebody help me!', 'What have I done to you?']));
  if (kick || p.hits % 2 === 0) { p.down = 2.6; sfx.scream(); }
  const fine = Math.min(game.cash, 50); game.cash -= fine; keep(); shown = '';
  if (fine) toast(`You were fined KSh ${fine} for hurting someone.`);
  note(`Hurt ${p.name}`);
}

/* ---------- your pet ---------- */
let pet = null;
try { pet = JSON.parse(localStorage.getItem('maslahpet')); } catch {}
const dog = new THREE.Group(), dogLegs = [], tail = new THREE.Group();
{
  const fur = mat(0xb9803f), dark = mat(0x4a2f1c);
  const add = (geo, m, x, y, z, sx, sy, sz, parent = dog) => { const o = mesh(geo, m, parent, x, y, z, sx, sy, sz); return o; };
  add(ball, fur, 0, .42, 0, .16, .17, .34); add(ball, fur, 0, .56, .3, .13, .13, .14); add(ball, fur, 0, .52, .45, .07, .065, .1); add(ball, dark, 0, .53, .55, .03, .03, .03);
  for (const s of [-1, 1]) { add(ball, dark, s * .1, .66, .27, .04, .1, .06); add(ball, mat(0x0c0806), s * .055, .6, .41, .018, .018, .018); for (const z of [-.18, .2]) dogLegs.push(add(cyl, fur, s * .09, .17, z, .035, .34, .035)); }
  tail.position.set(0, .5, -.3); add(cyl, fur, 0, .12, -.07, .028, .28, .028, tail).rotation.x = -.6; dog.add(tail); dog.visible = false; scene.add(dog);
}
const dogAt = { x: 5, y: 16, face: 0 };
function adopt() {
  pet = { name: any(['Simba', 'Rex', 'Tiger', 'Bosco', 'Chui']) }; try { localStorage.setItem('maslahpet', JSON.stringify(pet)); } catch {}
  note(`Got a dog called ${pet.name}`); toast(`${pet.name} is your dog now and will follow you.`); sfx.bark(); chime(3);
}
function walkDog(dt) {
  dog.visible = !!pet && !(driving && vehicle !== 'bike');
  if (!dog.visible) { dogAt.x = hero.x + 1.5; dogAt.y = hero.y + 1.5; return; }
  const d = Math.hypot(hero.x - dogAt.x, hero.y - dogAt.y);
  if (d > 14) { dogAt.x = hero.x + 1.2; dogAt.y = hero.y + 1.2; }
  const moving = d > 1.6;
  if (moving) { const v = Math.min(d - 1.4, (d > 5 ? 7 : 3) * dt); dogAt.face = Math.atan2(hero.x - dogAt.x, hero.y - dogAt.y); dogAt.x += Math.sin(dogAt.face) * v; dogAt.y += Math.cos(dogAt.face) * v; }
  const t = performance.now() / 90; dog.position.set(dogAt.x, swimming ? -.25 : 0, dogAt.y); dog.rotation.y = dogAt.face;
  dogLegs.forEach((l, i) => l.rotation.x = moving ? Math.sin(t + (i === 0 || i === 3 ? 0 : Math.PI)) * .6 : 0); tail.rotation.y = Math.sin(t * .8) * .6;
}

/* ---------- swimming, exercising and eating ---------- */
let swimming = false;
const onPier = () => (land.id === 'coast' || land.id === 'islands') && Math.abs(hero.x - 30) < 2.6 && hero.y < 186;
function inWater() {
  if (driving) return false;
  if (room) { const p = room.pool; return !!p && hero.x > p.x0 && hero.x < p.x1 && hero.y > p.z0 && hero.y < p.z1; }
  return !!land.sea && hero.y > 130.5 && !onPier();
}
const DO = { lift: { time: 6, say: 'Lifting weights', done: 'You feel stronger.' }, run: { time: 7, say: 'Running', done: 'Good run. You are fitter.' }, eat: { time: 3.5, say: 'Eating', done: 'That was tasty.' }, sleep: { time: 5, say: 'Sleeping', done: 'You wake up fresh.' }, haircut: { time: 5, say: 'Having a haircut', done: 'Looking sharp.' } };
function doing(kind, x, z, face) { acting = { kind, t: 0, x: x ?? hero.x, y: z ?? hero.y, face: face ?? hero.face }; goal = null; toast(DO[kind].say + '…'); }
function finishDoing() {
  const kind = acting.kind; acting = null;
  if (kind === 'lift' || kind === 'run') { story.fitness = (story.fitness || 0) + 1; note(kind === 'lift' ? 'Lifted weights in the gym' : 'Ran on the treadmill'); }
  game.hp = 100; toast(DO[kind].done); chime(3); saveStory();
}
// Called after the usual posing of your character.
function lifeUpdate(dt) {
  const t = performance.now() / 1000;
  swimming = playing && inWater();
  if (acting) {
    const a = acting; a.t += dt; const beat = Math.sin(a.t * 5);
    place(me, a.x, a.y, a.face);
    if (a.kind === 'lift') { pose(me, {}); for (const l of [me.L, me.R]) { l.shoulder.rotation.x = -.2 - (beat + 1) * 1.35; l.elbow.rotation.x = -(1 - beat) * 1.1; } }
    if (a.kind === 'run') pose(me, { amount: 1.4, phase: a.t * 11 });
    if (a.kind === 'eat') { pose(me, {}); me.R.shoulder.rotation.x = -.7 - Math.max(0, beat) * .5; me.R.elbow.rotation.x = -1.4 - Math.max(0, beat) * .8; me.mouth.visible = beat > 0; }
    if (a.kind === 'haircut') { pose(me, { sit: 1 }); me.head.rotation.x = Math.sin(a.t * 2) * .08; }
    if (a.kind === 'sleep') { pose(me, { fallen: 1 }); me.root.position.y = .65; }
    if (a.t > DO[a.kind].time) finishDoing();
  } else if (swimming) {
    const stroke = walking ? t * 5 : t * 1.6, sea = !room;
    place(me, hero.x, hero.y, hero.face); pose(me, {});
    if (walking) { me.body.rotation.x = 1.3; me.body.position.set(0, .35 + (sea ? 0 : -.05), -.7); me.head.rotation.x = -1;
      [me.L, me.R].forEach((l, i) => { l.shoulder.rotation.x = -((stroke + i * Math.PI) % (Math.PI * 2)); l.elbow.rotation.x = -.3; l.hip.rotation.x = Math.sin(stroke * 2 + i * Math.PI) * .35; }); }
    else { me.body.position.y = -1.05 + Math.sin(stroke) * .04; [me.L, me.R].forEach((l, i) => { l.shoulder.rotation.x = -1.1 + Math.sin(stroke * 2 + i) * .4; l.elbow.rotation.x = -.8; l.hip.rotation.x = Math.sin(stroke * 2 + i * Math.PI) * .3; }); }
    me.root.position.y = sea ? 0 : -.1;
    if (walking && live() && Math.random() < dt * 3) noise(ac.currentTime, .25, .09, 900);
  }
  if (!swimming) me.body.position.z = 0, me.body.position.x = 0;
  walkDog(dt);
  for (const b of bubbles) b.t -= dt; bubbles = bubbles.filter(b => b.t > 0);
}
// Townspeople who are hurt or talking, handled before their usual walk.
function feel(p, dt) {
  p.hurt = Math.max(0, p.hurt - dt); p.talking = Math.max(0, p.talking - dt);
  if (p.down > 0) { p.down -= dt; place(p.h, p.x, p.y, p.face); pose(p.h, { fallen: Math.min(1, (2.6 - p.down) * 3) }); if (p.down <= 0) { p.scared = 5; p.fx = hero.x; p.fy = hero.y; } return true; }
  if (p.talking > 0 && p.scared <= 0) { p.face = Math.atan2(hero.x - p.x, hero.y - p.y); place(p.h, p.x, p.y, p.face); pose(p.h, {}); p.h.R.elbow.rotation.x = -.6 - Math.max(0, Math.sin(performance.now() / 260)) * .5; p.h.mouth.visible = bubbles.some(b => b.who === p) && Math.sin(performance.now() / 90) > 0; return true; }
  if (p.hurt > 2.5) { place(p.h, p.x, p.y, Math.atan2(hero.x - p.x, hero.y - p.y)); pose(p.h, {}); p.h.chest.rotation.x = .45; p.h.head.rotation.x = .35; p.h.R.shoulder.rotation.x = -.9; p.h.R.elbow.rotation.x = -1.8; p.h.mouth.visible = true; return true; }
  return false;
}
function lifePrompt() {
  if (acting) return null;
  if (!room && !driving) {
    const p = folk.find(p => p.down <= 0 && p.scared <= 0 && Math.hypot(p.x - hero.x, p.y - hero.y) < 2);
    if (p) return { label: `Talk to ${p.name}`, run: () => talkTo(p) };
    if (pet && Math.hypot(dogAt.x - hero.x, dogAt.y - hero.y) < 1.4 && walking === 0) return { label: `Stroke ${pet.name}`, run: () => { sfx.bark(); toast(`${pet.name} wags happily.`); } };
  }
  return null;
}
function drawBubbles() {
  o2.font = '700 12px Karla,sans-serif'; o2.textAlign = 'center';
  for (const b of bubbles) { const p = project(b.who.x, 2.25, b.who.y); if (!p || p[2] > 25) continue; const w = o2.measureText(b.text).width + 16; o2.fillStyle = '#fffffff2'; o2.beginPath(); o2.roundRect(p[0] - w / 2, p[1] - 22, w, 22, 9); o2.fill(); o2.fillStyle = '#1a1020'; o2.fillText(b.text, p[0], p[1] - 7); }
}

/* ---------- your own home ---------- */
function buildHome(r) {
  const { add, box, solid, spot, person, ox, oz, w, d } = r, Z = z => oz + z, X = x => ox + x;
  // pool
  add(flat, mat(0x9fd6ea), 4.6, .02, -1.5, 6.4, 1, 8); const water = add(flat, mat(0x1e9ed0, { transparent: true, opacity: .6 }), 4.6, .45, -1.5, 6.4, 1, 8); water.receiveShadow = false;
  for (const [x, z, bw, bd] of [[4.6, -5.65, 7, .35], [4.6, 2.65, 7, .35], [1.25, -1.5, .35, 8.4], [7.95, -1.5, .35, 8.4]]) box(0xe9e4d8, x, .25, z, bw, .5, bd);
  r.pool = { x0: X(1.4), x1: X(7.8), z0: Z(-5.5), z1: Z(2.5) };
  // gym
  box(0x2b2e33, -6.2, .18, -3.6, 1, .25, 2.2); box(0x9aa0a8, -6.2, .9, -4.6, .9, 1.1, .1);
  spot(-6.2, -2.2, 1.3, 'Run on the treadmill', () => doing('run', X(-6.2), Z(-3.4), Math.PI));
  for (const x of [-4.3, -2.9]) { box(0x17181b, x, .35, -4.9, .45, .45, .45); box(0x9aa0a8, x, .65, -4.9, .7, .08, .08); }
  spot(-3.6, -3.7, 1.4, 'Lift weights', () => doing('lift', X(-3.6), Z(-3.8), 0));
  // bed, kitchen, pet basket
  box(0x8a5a30, -6.3, .3, 3.2, 1.5, .4, 2.4); box(0x2f5d8a, -6.3, .55, 3.3, 1.45, .16, 2); box(0xffffff, -6.3, .68, 2.3, 1.1, .16, .45); solid(-6.3, 3.2, 1.5, 2.4);
  spot(-4.9, 3.2, 1.2, 'Sleep', () => doing('sleep', X(-6.3), Z(3.9), Math.PI));
  box(0xdfe6ea, -2.6, 1, -d / 2 + .5, .9, 2, .7); box(0x8a5a30, -1.2, .5, -d / 2 + .5, 1.6, 1, .7); solid(-1.9, -d / 2 + .5, 2.5, .8);
  spot(-2.2, -d / 2 + 1.6, 1.2, 'Eat from the fridge', () => doing('eat', X(-2.4), Z(-d / 2 + 1.5), Math.PI));
  box(0x6b4a2f, -1.4, .12, 4.4, 1.1, .22, .9);
  spot(-1.4, 3.6, 1.2, 'Your dog', () => pet ? (sfx.bark(), toast(`${pet.name} loves it at home.`)) : adopt());
  person(LOOKS[3], -3.8, 1.2, 1.2);
  spot(-2.9, 1.5, 1.2, 'Talk to Mother', () => { const line = any(['Welcome home. Have you eaten?', 'Do not forget your prayers.', 'Swim, but be careful.', 'I am proud of you.']); toast('Mother: ' + line); speak(line, true); });
}
