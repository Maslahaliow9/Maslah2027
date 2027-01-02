'use strict';
// Jobs, thieves, health, money and the map.
let playing = false;
const game = { cash: 0, level: 1, hp: 100, job: null, thieves: [], cool: 0, swing: null, wait: 2, banner: '', bannerT: 0, hurtT: 0 };
try { const s = JSON.parse(localStorage.getItem('maslahcity')); if (s) { game.cash = +s.cash || 0; game.level = +s.level || 1; } } catch {}
const keep = () => { try { localStorage.setItem('maslahcity', JSON.stringify({ cash: game.cash, level: game.level })); } catch {} };
const PLACES = [
  { name: 'Stadium', x: 30, y: 128, fight: { x: 30, y: 156 } }, { name: 'Lake', x: -90, y: 128, fight: { x: -90, y: 140 } }, { name: 'Airstrip', x: 30, y: -128, fight: { x: 30, y: -150 } },
  { name: 'Market', x: 30, y: 57.5 }, { name: 'Hospital', x: 57.5, y: -30 }, { name: 'East road', x: 120, y: 0 }, { name: 'West road', x: -120, y: -60 }];
// outside the home town there is no stadium, lake or airstrip
const places = () => land.home ? PLACES : [{ name: 'north end of town', x: 30, y: -128, fight: { x: 30, y: -140 } }, ...PLACES.slice(3)];
const pick = list => list[Math.floor(Math.random() * list.length)];
const gap = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const announce = text => { game.banner = text; game.bannerT = 3; };
let thiefLooks = 0;
function clearThieves() { for (const e of game.thieves) scene.remove(e.h.root); game.thieves = []; }
function newJob() {
  const type = ['delivery', 'thieves', 'race'][(game.level - 1) % 3], from = who();
  clearThieves();
  if (type === 'delivery') { const to = pick(places().filter(p => gap(p, from) > 60)); game.job = { type, x: to.x, y: to.y, time: gap(to, from) / 3.5 + 35, pay: 200 + game.level * 20, text: `Take the parcel to the ${to.name}` }; }
  if (type === 'thieves') {
    const to = pick(places().filter(p => p.fight)), n = Math.min(2 + Math.floor(game.level / 3), 5);
    game.thieves = Array.from({ length: n }, (_, i) => { const look = thiefLooks++; return { h: human({ skin: look % 4, kind: look % 2 ? 2 : 0, top: [0x2b2b30, 0x4a1f1f, 0x222b20][look % 3], legs: 0x17171b, hat: 0x8a1c1c, beard: look % 2 === 0, height: 1.02 }), x: to.fight.x + (i - (n - 1) / 2) * 2.4, y: to.fight.y + (i % 2) * 2, hp: 55 + game.level * 4, max: 55 + game.level * 4, wait: 1, down: 0, lunge: 0, phase: i, face: 0, moving: false }; });
    game.job = { type, x: to.fight.x, y: to.fight.y, pay: 300 + game.level * 30, text: `Thieves are at the ${to.name}. Stop them` };
  }
  if (type === 'race') {
    const points = []; const nearest = v => ROADS.reduce((a, b) => Math.abs(b - v) < Math.abs(a - v) ? b : a); let x = nearest(from.x), y = nearest(from.y);
    for (let i = 0; i < 5; i++) { const options = [[-60, 0], [60, 0], [0, -60], [0, 60]].map(([dx, dy]) => ({ x: x + dx, y: y + dy })).filter(p => ROADS.includes(p.x) && ROADS.includes(p.y) && !points.some(q => q.x === p.x && q.y === p.y)); const p = pick(options) || { x: 0, y: 0 }; points.push(p); x = p.x; y = p.y; }
    game.job = { type, points, at: 0, x: points[0].x, y: points[0].y, time: 45, pay: 250 + game.level * 25, text: 'Road race: drive or cycle through every gold post' };
  }
  announce(game.job.text);
}
function finish(won, why) {
  if (won) { story.jobs++; story.earned += game.job.pay; note(`${game.job.text}: done, KSh ${game.job.pay}`); game.cash += game.job.pay; game.level++; keep(); announce(`Done! You earned KSh ${game.job.pay}`); chime(3); }
  else { story.failed++; note(`${game.job.text}: ${why}`); announce(why); sfx.crash(.3); }
  game.job = null; clearThieves(); game.wait = 4;
}
function attack(kind) {
  if (!playing || driving || game.cool > 0) return;
  const kick = kind === 'kick', range = kick ? 2.1 : 1.6, target = game.thieves.filter(e => !e.down && gap(e, hero) < range + 1.2).sort((a, b) => gap(a, hero) - gap(b, hero))[0];
  game.cool = kick ? .7 : .35; game.swing = { kick, t: .25 };
  if (target) { yaw = Math.atan2(target.x - hero.x, -(target.y - hero.y)); hero.face = Math.PI - yaw; }
  frighten(hero.x, hero.y, 7);
  if (!target) { const p = folk.find(p => p.down <= 0 && gap(p, hero) < range); if (p) { yaw = Math.atan2(p.x - hero.x, -(p.y - hero.y)); hero.face = Math.PI - yaw; p.scared = 0; return hitPerson(p, kick); } }
  if (!target || gap(target, hero) > range) { if (live()) noise(ac.currentTime, .12, .12, 1500); return; }
  target.hp -= kick ? 34 : 19; target.wait = Math.max(target.wait, .5); sfx.crash(kick ? .35 : .18); sfx.grunt(); navigator.vibrate?.(30);
  const d = gap(target, hero) || 1, push = kick ? .9 : .3, nx = target.x + (target.x - hero.x) / d * push, ny = target.y + (target.y - hero.y) / d * push;
  if (!hitsWall(nx, ny, .35)) { target.x = nx; target.y = ny; }
  if (target.hp <= 0) { target.down = 2; story.thieves++; story.earned += 50; game.cash += 50; keep(); }
}
function gameUpdate(dt) {
  game.cool -= dt; game.bannerT -= dt; game.hurtT -= dt;
  if (game.swing && (game.swing.t -= dt) <= 0) game.swing = null;
  if (!game.job) { if ((game.wait -= dt) <= 0) newJob(); hud(); return; }
  const j = game.job, at = who();
  if (j.time !== undefined && (j.time -= dt) <= 0) return finish(false, 'Too slow. Try the next job');
  if (j.type === 'delivery' && gap(at, j) < 6 && !(driving && vehicle === 'heli' && heli.alt > 3)) return finish(true);
  if (j.type === 'race' && driving && vehicle !== 'heli' && gap(at, j) < 5) { chime(j.at); if (++j.at >= j.points.length) return finish(true); j.x = j.points[j.at].x; j.y = j.points[j.at].y; j.time += 8; }
  let close = false;
  for (const e of game.thieves) {
    if (e.down) continue;
    const d = gap(e, at); if (d < 16) close = true;
    e.moving = false; e.wait -= dt;
    if (driving || d > 16) continue;
    if (d > 1.3) { const v = (2 + Math.min(game.level, 10) * .15) * dt, nx = e.x + (at.x - e.x) / d * v, ny = e.y + (at.y - e.y) / d * v; const crowd = game.thieves.some(o => o !== e && !o.down && Math.hypot(nx - o.x, ny - o.y) < .9 && gap(o, at) < d); if (!crowd && !hitsWall(nx, ny, .35)) { e.x = nx; e.y = ny; e.phase += dt * 8; e.moving = true; } }
    else if (e.wait <= 0) { e.wait = 1.2; e.lunge = .25; game.hp -= Math.min(6 + game.level, 16); game.hurtT = .25; sfx.crash(.22); sfx.grunt(); navigator.vibrate?.(60); }
  }
  if (!close) game.hp = Math.min(100, game.hp + 4 * dt);
  if (game.hp <= 0) { game.hp = 100; driving = false; note('Was knocked out by thieves'); hero.x = 3.5; hero.y = 14; yaw = camYaw = 0; finish(false, 'You were knocked out. Rest, then try again'); return home(); }
  if (j.type === 'thieves' && !game.thieves.length) finish(true);
  hud();
}
// Poses the thieves and the gold marker.
const marker = new THREE.Group();
{ const gold = new THREE.MeshBasicMaterial({ color: 0xffd34d, transparent: true, opacity: .55 }); const post = new THREE.Mesh(new THREE.CylinderGeometry(.35, .35, 14, 12), gold); post.position.y = 7; const top = new THREE.Mesh(new THREE.OctahedronGeometry(1), new THREE.MeshBasicMaterial({ color: 0xffd34d })); top.position.y = 15; marker.add(post, top); scene.add(marker); }
function gameActors(dt) {
  const j = game.job; marker.visible = !!j && !room && j.type !== 'thieves' && playing && !film; if (marker.visible) { marker.position.set(j.x, 0, j.y); marker.children[1].rotation.y += dt * 2; }
  for (const e of [...game.thieves]) {
    const at = who(); e.lunge = Math.max(0, e.lunge - dt);
    if (e.down) { e.down -= dt; pose(e.h, { fallen: Math.min(1, (2 - e.down) * 3), amount: 0 }); if (e.down <= 0) { scene.remove(e.h.root); game.thieves = game.thieves.filter(o => o !== e); } continue; }
    e.face = Math.atan2(at.x - e.x, at.y - e.y); place(e.h, e.x, e.y, e.face);
    pose(e.h, { amount: e.moving ? 1.1 : 0, phase: e.phase, punch: e.lunge ? Math.sin(e.lunge / .25 * Math.PI) : 0 });
  }
}
let shown = '';
function hud() {
  const j = game.job, text = room ? `Inside ${NAMES[room.type]}` : j ? `${j.text} (${Math.round(gap(who(), j))} m${j.time !== undefined ? ', ' + Math.ceil(j.time) + ' s' : ''})` : 'Looking for your next job…';
  const key = [Math.ceil(game.hp), game.cash, game.level, text].join('|'), money = document.querySelector('#money'); if (key === shown || !money) return; shown = key;
  money.textContent = `KSh ${game.cash.toLocaleString()} · Level ${game.level}`; document.querySelector('#mission').textContent = text; document.querySelector('#hp').style.width = Math.max(0, game.hp) + '%';
}
function gameHUD() {
  if (!playing || film || room) return;
  if (game.hurtT > 0) { o2.fillStyle = 'rgba(210,30,30,.28)'; o2.fillRect(0, 0, W, H); }
  for (const e of game.thieves) { const p = !e.down && project(e.x, 2.2, e.y); if (p && p[2] < 35) { o2.fillStyle = '#1a1020'; o2.fillRect(p[0] - 25, p[1], 50, 7); o2.fillStyle = '#ff4a3d'; o2.fillRect(p[0] - 24, p[1] + 1, 48 * Math.max(0, e.hp) / e.max, 5); o2.font = '700 12px Karla,sans-serif'; o2.textAlign = 'center'; o2.lineWidth = 3; o2.strokeStyle = '#1a1020'; o2.strokeText('Thief', p[0], p[1] - 4); o2.fillStyle = '#ff8a7d'; o2.fillText('Thief', p[0], p[1] - 4); } }
  // round map, turned so that up is where the camera looks
  const at = who(), R = Math.min(54, H * .15), cx = W - R - 12, cy = R + 12, k = R / 75;
  o2.save(); o2.beginPath(); o2.arc(cx, cy, R, 0, 7); o2.fillStyle = '#1a1020cc'; o2.fill(); o2.clip(); o2.translate(cx, cy); o2.rotate(-camYaw); o2.scale(k, k); o2.translate(-at.x, -at.y);
  o2.fillStyle = '#6b6f78'; for (const r of ROADS) { o2.fillRect(-EDGE, r - HALF, EDGE * 2, HALF * 2); o2.fillRect(r - HALF, -EDGE, HALF * 2, EDGE * 2); }
  if (land.sea) { o2.fillStyle = '#3489c0'; o2.fillRect(-EDGE, 129, EDGE * 2, 80); }
  if (land.home) { o2.fillStyle = '#2f8f3e'; o2.fillRect(8, 144, 44, 28); } o2.fillStyle = '#e3b019'; o2.fillRect(heli.x - 5, heli.y - 5, 10, 10); if (land.home) { o2.fillStyle = '#3489c0'; o2.fillRect(-111, 144, 42, 28); }
  o2.fillStyle = '#ff4a3d'; for (const e of game.thieves) { o2.beginPath(); o2.arc(e.x, e.y, 3, 0, 7); o2.fill(); }
  o2.restore();
  const j = game.job; if (j) { const a = Math.atan2(j.x - at.x, -(j.y - at.y)) - camYaw, d = Math.min(R - 5, gap(at, j) * k); o2.fillStyle = '#ffd34d'; o2.beginPath(); o2.arc(cx + Math.sin(a) * d, cy - Math.cos(a) * d, 5, 0, 7); o2.fill(); }
  o2.save(); o2.translate(cx, cy); o2.rotate(yaw - camYaw); o2.fillStyle = '#fff'; o2.beginPath(); o2.moveTo(0, -7); o2.lineTo(5, 5); o2.lineTo(-5, 5); o2.fill(); o2.restore();
  if (game.bannerT > 0) { o2.font = '700 17px Unbounded,sans-serif'; o2.textAlign = 'center'; const lines = ['']; for (const w of game.banner.split(' ')) { const s = (lines.at(-1) + ' ' + w).trim(); if (o2.measureText(s).width > W * .6 && lines.at(-1)) lines.push(w); else lines[lines.length - 1] = s; } lines.forEach((l, i) => { o2.lineWidth = 5; o2.strokeStyle = '#1a1020'; o2.strokeText(l, W / 2, H * .3 + i * 24); o2.fillStyle = '#ffd34d'; o2.fillText(l, W / 2, H * .3 + i * 24); }); }
}
addEventListener('keydown', e => { if (e.key === 'j') attack('punch'); if (e.key === 'k') attack('kick'); });
