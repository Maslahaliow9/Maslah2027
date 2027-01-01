'use strict';
// Maslah City: jobs, thieves, health, money and a map. It builds on the 3D town in app.js.
let playing = false;
const game = { cash: 0, level: 1, hp: 100, job: null, thieves: [], hits: [], cool: 0, swing: null, wait: 1.5, banner: '', bannerT: 0, safeT: 0, hurtT: 0 };
try { const s = JSON.parse(localStorage.getItem('maslahcity')); if (s) { game.cash = +s.cash || 0; game.level = +s.level || 1; } } catch {}
const keep = () => { try { localStorage.setItem('maslahcity', JSON.stringify({ cash: game.cash, level: game.level })); } catch {} };
const AREAS = { stadium: { x: 4050, y: 5300 }, lake: { x: 1350, y: 5300 }, airstrip: { x: 3150, y: 330 } };
const spots2 = () => [
  { name: 'Stadium', x: 4050, y: 4500, fight: { x: 4050, y: 5050 } }, { name: 'Lake', x: 1350, y: 4500, fight: { x: 1350, y: 4900 } }, { name: 'Airstrip', x: 3150, y: 900, fight: { x: 3150, y: 520 } },
  { name: 'Market', x: LANDMARKS[3].x, y: LANDMARKS[3].y + LANDMARKS[3].dir * 235 }, { name: 'Hospital', x: LANDMARKS[2].x, y: LANDMARKS[2].y + LANDMARKS[2].dir * 235 }, { name: 'East end', x: 4500, y: 2700 }, { name: 'West end', x: 900, y: 1800 }];
const pick = list => list[Math.floor(Math.random() * list.length)];
function say2(text) { game.banner = text; game.bannerT = 3; }
const me2 = () => driving ? car : hero;
const gap = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

function newJob() {
  const type = ['delivery', 'thieves', 'race'][(game.level - 1) % 3], all = spots2(), from = me2();
  game.thieves = [];
  if (type === 'delivery') { const to = pick(all.filter(p => gap(p, from) > 900)); game.job = { type, x: to.x, y: to.y, time: gap(to, from) / 170 + 30, pay: 200 + game.level * 20, text: `Deliver the parcel to the ${to.name}` }; }
  if (type === 'thieves') {
    const to = pick(all.filter(p => p.fight)), n = Math.min(2 + Math.floor(game.level / 3), 5);
    game.thieves = Array.from({ length: n }, (_, i) => ({ x: to.fight.x + (i - (n - 1) / 2) * 110, y: to.fight.y + (i % 2) * 70, hp: 55 + game.level * 4, max: 55 + game.level * 4, wait: 1, down: 0, phase: i }));
    game.job = { type, x: to.fight.x, y: to.fight.y, pay: 300 + game.level * 30, text: `Thieves are at the ${to.name}. Stop them` };
  }
  if (type === 'race') {
    const points = []; let x = ROADS.reduce((a, b) => Math.abs(b - from.x) < Math.abs(a - from.x) ? b : a), y = ROADS.reduce((a, b) => Math.abs(b - from.y) < Math.abs(a - from.y) ? b : a);
    for (let i = 0; i < 5; i++) { const next = []; for (const d of [-900, 900]) { next.push({ x: x + d, y }, { x, y: y + d }); } const p = pick(next.filter(q => ROADS.includes(q.x) && ROADS.includes(q.y) && !points.some(o => o.x === q.x && o.y === q.y))) || { x: MID, y: MID }; points.push(p); x = p.x; y = p.y; }
    game.job = { type, points, at: 0, x: points[0].x, y: points[0].y, time: 60, pay: 250 + game.level * 25, text: 'Road race: drive through every yellow post' };
  }
  say2(game.job.text);
}
function finish(won, why) {
  if (won) { game.cash += game.job.pay; game.level++; keep(); say2(`Done! You earned KSh ${game.job.pay}`); chime(3); }
  else { say2(why); sfx.crash(.3); }
  game.job = null; game.thieves = []; game.wait = 4;
}
function attack(kind) {
  if (!playing || driving || game.cool > 0) return;
  const kick = kind === 'kick', range = kick ? 125 : 105, target = game.thieves.filter(e => !e.down && gap(e, hero) < range + 40).sort((a, b) => gap(a, hero) - gap(b, hero))[0];
  game.cool = kick ? .75 : .32; game.swing = { kick, t: .22 };
  if (target) yaw = Math.atan2(target.x - hero.x, -(target.y - hero.y));
  if (!target || gap(target, hero) > range) return noise2();
  target.hp -= kick ? 34 : 19; target.wait = Math.max(target.wait, .45); game.hits.push({ x: target.x, y: target.y, t: .2 }); sfx.crash(kick ? .35 : .18); navigator.vibrate?.(30);
  const dx = (target.x - hero.x) / (gap(target, hero) || 1), dz = (target.y - hero.y) / (gap(target, hero) || 1), push = kick ? 45 : 16;
  if (!hitsWall(target.x + dx * push, target.y + dz * push, 18)) { target.x += dx * push; target.y += dz * push; }
  if (target.hp <= 0) { target.down = 1.6; game.cash += 50; keep(); }
}
const noise2 = () => { if (live()) noise(ac.currentTime, .12, .12, 1500); };

function gameUpdate(dt) {
  game.cool -= dt; game.bannerT -= dt; game.hurtT -= dt;
  if (game.swing && (game.swing.t -= dt) <= 0) game.swing = null;
  game.hits = game.hits.filter(h => (h.t -= dt) > 0);
  if (!game.job) { if ((game.wait -= dt) <= 0) newJob(); hud(); return; }
  const j = game.job, who = me2();
  if (j.time !== undefined && (j.time -= dt) <= 0) return finish(false, 'Too slow. Try the next job');
  if (j.type === 'delivery' && gap(who, j) < 190) return finish(true);
  if (j.type === 'race' && driving && gap(car, j) < 170) { chime(j.at); if (++j.at >= j.points.length) return finish(true); j.x = j.points[j.at].x; j.y = j.points[j.at].y; j.time += 8; }
  let close = false;
  for (const e of game.thieves) {
    if (e.down) { e.down -= dt; continue; }
    const d = gap(e, who); if (d < 550) close = true;
    e.moving = false; e.wait -= dt; e.lunge = Math.max(0, (e.lunge || 0) - dt);
    if (driving || d > 550) continue;
    if (d > 70) { const v = (105 + Math.min(game.level, 10) * 6) * dt, nx = e.x + (who.x - e.x) / d * v, ny = e.y + (who.y - e.y) / d * v; const crowd = game.thieves.some(o => o !== e && !o.down && Math.hypot(nx - o.x, ny - o.y) < 45 && gap(o, who) < d); if (!crowd && !hitsWall(nx, ny, 18)) { e.x = nx; e.y = ny; e.phase += dt * 9; e.moving = true; } }
    else if (e.wait <= 0) { e.wait = 1.15; e.lunge = .2; game.hp -= Math.min(6 + game.level, 16); game.hurtT = .25; sfx.crash(.22); navigator.vibrate?.(60); }
  }
  game.thieves = game.thieves.filter(e => e.hp > 0 || e.down > 0);
  if (!close) game.hp = Math.min(100, game.hp + 4 * dt);
  if (game.hp <= 0) { game.hp = 100; driving = false; hero.x = MID + 55; hero.y = MID + 430; yaw = 0; finish(false, 'You were knocked out. Rest, then try again'); return home(); }
  if (j.type === 'thieves' && !game.thieves.length) finish(true);
  hud();
}
let shown = '';
function hud() {
  const j = game.job, d = j ? Math.round(gap(me2(), j) / 55) : 0;
  const text = j ? `${j.text} (${d} m${j.time !== undefined ? ', ' + Math.ceil(j.time) + ' s' : ''})` : 'Looking for your next job…';
  const key = [Math.ceil(game.hp), game.cash, game.level, text].join('|'); if (key === shown || !$('#mission')) return; shown = key;
  $('#money').textContent = `KSh ${game.cash.toLocaleString()} · Level ${game.level}`; $('#mission').textContent = text; $('#hp').style.width = Math.max(0, game.hp) + '%';
}

function gameWorld(t, right) {
  const A = AREAS;
  // stadium
  floor(WHITE, A.stadium.x - 330, A.stadium.y - 210, A.stadium.x + 330, A.stadium.y + 210, 2, 1, 1, rgb('#2f8f3e'));
  for (const [x0, z0, x1, z1] of [[-300, -180, 300, -172], [-300, 172, 300, 180], [-300, -180, -292, 180], [292, -180, 300, 180], [-4, -180, 4, 180]]) floor(WHITE, A.stadium.x + x0, A.stadium.y + z0, A.stadium.x + x1, A.stadium.y + z1, 4);
  for (const s of [-1, 1]) { const x = A.stadium.x + s * 296; block(x, 0, A.stadium.y - 70, 8, 80, 8, '#ffffff'); block(x, 0, A.stadium.y + 70, 8, 80, 8, '#ffffff'); block(x, 80, A.stadium.y, 8, 8, 148, '#ffffff'); }
  block(A.stadium.x, 0, A.stadium.y + 290, 560, 50, 90, '#9aa0a8'); block(A.stadium.x, 50, A.stadium.y + 320, 560, 40, 40, '#1f6fb2');
  // lake
  for (let i = 0; i < 6; i++) { const w = 330 - Math.abs(i - 2.5) * 55; floor(WHITE, A.lake.x - w, A.lake.y - 240 + i * 80, A.lake.x + w, A.lake.y - 160 + i * 80, 2, 1, 1, rgb(i % 2 ? '#2f7fb5' : '#3489c0')); }
  // airstrip and a small plane
  floor(PLAIN_TAR, A.airstrip.x - 400, A.airstrip.y - 90, A.airstrip.x + 400, A.airstrip.y + 90, 2);
  const px = A.airstrip.x - 220, pz = A.airstrip.y - 20; block(px, 30, pz, 200, 38, 40, '#f2f2f2'); block(px + 10, 52, pz, 46, 8, 250, '#d33a2c'); block(px - 92, 66, pz, 30, 46, 8, '#d33a2c'); block(px + 40, 0, pz, 10, 30, 10, '#333333');
  const j = game.job; if (!playing || film) return;
  if (j && j.type !== 'thieves') { const h = 520 + Math.sin(t * 4) * 25; block(j.x, 0, j.y, 16, h, 16, '#ffd34d'); block(j.x, h, j.y, 60, 30, 60, '#ffd34d', t); }
  for (const e of game.thieves) {
    const img = stock[e.phase % 2 ? 'man2' : 'man'], who = me2(), d = gap(e, who) || 1, k = e.lunge ? 28 : 0, x = e.x + (who.x - e.x) / d * k, z = e.y + (who.y - e.y) / d * k;
    if (e.down) { if (ready(img)) floor(img, x - 30, z - 60, x + 30, z + 60, 4, 1, 1, [.7, .6, .6, 1]); continue; }
    shade(x, z, 30); floor(SHADE, x - 55, z - 55, x + 55, z + 55, 4, 1, 1, [1, .1, .1, 1]); walker(img, x, z, 120, right[0], right[1], e.moving ? e.phase : null, [.42, .34, .38, 1]);
  }
  for (const h of game.hits) card(STAR, h.x - Math.sin(yaw) * 20, h.y + Math.cos(yaw) * 20, 60, right[0], right[1], 55);
}
// Where the hero is drawn: a punch or kick throws the body forward for a moment.
const lunge = () => { const k = game.swing ? Math.sin(game.swing.t / .22 * Math.PI) * (game.swing.kick ? 40 : 24) : 0; return { x: hero.x + Math.sin(yaw) * k, y: hero.y - Math.cos(yaw) * k, phase: game.swing?.kick ? Math.PI / 2 : walking ? hero.step : null }; };

function gameHUD() {
  if (!playing || film) return;
  if (game.hurtT > 0) { o2.fillStyle = 'rgba(210,30,30,.28)'; o2.fillRect(0, 0, W, H); }
  for (const e of game.thieves) { const p = !e.down && project(e.x, 140, e.y); if (p && p[2] < 1500) { o2.fillStyle = '#1a1020'; o2.fillRect(p[0] - 25, p[1], 50, 7); o2.fillStyle = '#ff4a3d'; o2.fillRect(p[0] - 24, p[1] + 1, 48 * e.hp / e.max, 5); o2.font = '700 12px Karla,sans-serif'; o2.textAlign = 'center'; o2.lineWidth = 3; o2.strokeStyle = '#1a1020'; o2.strokeText('Thief', p[0], p[1] - 4); o2.fillStyle = '#ff8a7d'; o2.fillText('Thief', p[0], p[1] - 4); } }
  // round map: up is the way you are facing
  const who = me2(), R = 56, cx = 14 + R, cy = 150 + R, k = .045;
  o2.save(); o2.beginPath(); o2.arc(cx, cy, R, 0, 7); o2.fillStyle = '#1a1020cc'; o2.fill(); o2.clip(); o2.translate(cx, cy); o2.rotate(-yaw); o2.scale(k, k); o2.translate(-who.x, -who.y);
  o2.fillStyle = '#6b6f78'; for (const r of ROADS) { o2.fillRect(0, r - HALF, SIZE, HALF * 2); o2.fillRect(r - HALF, 0, HALF * 2, SIZE); }
  o2.fillStyle = '#2f8f3e'; o2.fillRect(AREAS.stadium.x - 330, AREAS.stadium.y - 210, 660, 420); o2.fillStyle = '#3489c0'; o2.fillRect(AREAS.lake.x - 300, AREAS.lake.y - 240, 600, 480);
  o2.fillStyle = '#ff4a3d'; for (const e of game.thieves) { o2.beginPath(); o2.arc(e.x, e.y, 80, 0, 7); o2.fill(); }
  o2.restore();
  const j = game.job; if (j) { const a = Math.atan2(j.x - who.x, -(j.y - who.y)) - yaw, d = Math.min(R - 6, gap(who, j) * k); o2.fillStyle = '#ffd34d'; o2.beginPath(); o2.arc(cx + Math.sin(a) * d, cy - Math.cos(a) * d, 6, 0, 7); o2.fill(); }
  o2.fillStyle = '#fff'; o2.beginPath(); o2.moveTo(cx, cy - 8); o2.lineTo(cx + 6, cy + 6); o2.lineTo(cx - 6, cy + 6); o2.fill();
  if (game.bannerT > 0) { o2.font = '700 18px Unbounded,sans-serif'; o2.textAlign = 'center'; const words = game.banner.split(' '), lines = ['']; for (const w of words) { const s = (lines.at(-1) + ' ' + w).trim(); if (o2.measureText(s).width > W - 50 && lines.at(-1)) lines.push(w); else lines[lines.length - 1] = s; } lines.forEach((l, i) => { o2.lineWidth = 5; o2.strokeStyle = '#1a1020'; o2.strokeText(l, W / 2, H * .41 + i * 26); o2.fillStyle = '#ffd34d'; o2.fillText(l, W / 2, H * .41 + i * 26); }); }
}
addEventListener('keydown', e => { if (e.key === 'j') attack('punch'); if (e.key === 'k') attack('kick'); });
