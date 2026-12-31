// Maslah 2027 API. A user only ever reads or changes their own memories.
const DAY = 864e5, enc = new TextEncoder();
const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
const sha = async s => hex(await crypto.subtle.digest('SHA-256', enc.encode(s)));
const rand = n => hex(crypto.getRandomValues(new Uint8Array(n)));
async function pbkdf(pass, salt) {
  const k = await crypto.subtle.importKey('raw', enc.encode(pass), 'PBKDF2', false, ['deriveBits']);
  return hex(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: enc.encode(salt), iterations: 100000 }, k, 256));
}
export const KINDS = ['learn', 'family', 'work', 'kind', 'dream'];
export const LINES = ['welcome', 'year', 'building', 'learn', 'family', 'work', 'kind', 'dream', 'morning', 'night', 'thanks'];
export const PICS = ['walker', 'learn', 'family', 'work', 'kind', 'well', 'camel', 'goat'].map(k => 'pic-' + k);
class Fail extends Error { constructor(status, m) { super(m); this.status = status; } }
const fail = (s, m) => { throw new Fail(s, m); };
const json = (d, status = 200, extra = {}) => new Response(JSON.stringify(d), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff', ...extra } });
const text = (v, label, min, max) => {
  v = typeof v === 'string' ? v.trim().replace(/[\u0000-\u0008\u000B-\u001F\u007F]/g, '') : '';
  if (v.length < min) fail(400, `${label} needs at least ${min} characters.`);
  if (v.length > max) fail(400, `${label} can be at most ${max} characters.`);
  return v;
};
// Only small data: URLs of real images or audio are stored.
function media(v, type, max, label) {
  if (!v) return null;
  const m = typeof v === 'string' && /^data:(image\/(?:jpeg|png|webp)|audio\/(?:webm|mp4|mpeg|ogg|wav|x-m4a|aac))(?:;codecs=[\w.,-]+)?;base64,[A-Za-z0-9+/=]+$/.exec(v);
  if (!m || !m[1].startsWith(type)) fail(400, `That ${label} file type is not supported.`);
  if (v.length > max) fail(400, `That ${label} is too big. Use a shorter or smaller one.`);
  return v;
}
const q = (env, sql, ...a) => env.DB.prepare(sql).bind(...a);
const one = (env, sql, ...a) => q(env, sql, ...a).first();
const all = async (env, sql, ...a) => (await q(env, sql, ...a).all()).results;
const run = (env, sql, ...a) => q(env, sql, ...a).run();
async function limit(env, key, max, ms) {
  const now = Date.now();
  const r = await one(env, 'INSERT INTO rate VALUES(?,1,?) ON CONFLICT(key) DO UPDATE SET n=CASE WHEN reset<? THEN 1 ELSE n+1 END,reset=CASE WHEN reset<? THEN ? ELSE reset END RETURNING n', key, now + ms, now, now, now + ms);
  if (r.n > max) fail(429, 'Too many tries. Please wait a little and try again.');
}
async function session(env, uid) {
  const t = rand(32);
  await run(env, 'INSERT INTO sessions VALUES(?,?,?)', await sha(t), uid, Date.now() + 90 * DAY);
  return { 'set-cookie': `m=${t}; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=${90 * 86400}` };
}
const token = req => /(?:^|;\s*)m=([a-f0-9]{64})/.exec(req.headers.get('cookie') || '')?.[1];
const me = u => ({ name: u.name, email: u.email, admin: !!u.admin, joined: u.created });
const email = v => { v = text(v, 'Email', 5, 160).toLowerCase(); if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) fail(400, 'Enter a real email address.'); return v; };
const password = v => { if (typeof v !== 'string' || v.length < 8 || v.length > 200) fail(400, 'Use a password of at least 8 characters.'); return v; };

async function handle(req, env, url, body) {
  const path = url.pathname.slice(4), m = req.method, ip = req.headers.get('cf-connecting-ip') || 'local';
  const is = (method, re) => m === method && re.exec(path);
  let p;

  if (is('GET', /^\/village-voice$/)) {
    const rows = await all(env, 'SELECT key,data FROM assets');
    return json(Object.fromEntries(rows.map(r => [r.key, r.data])));
  }
  if (is('GET', /^\/stars$/)) return json({ stars: await all(env, "SELECT m.id,m.title,substr(u.name,1,instr(u.name||' ',' ')-1) who FROM memories m JOIN users u ON u.id=m.user WHERE m.star=1 AND m.hidden=0 AND u.blocked=0 ORDER BY m.created DESC LIMIT 60") });
  if (is('POST', /^\/register$/)) {
    await limit(env, 'reg:' + ip, 30, 36e5);
    if (body.consent !== true) fail(400, 'Please tick the box to agree.');
    const mail = email(body.email), pass = password(body.password), name = text(body.name, 'Your name', 2, 60);
    if (await one(env, 'SELECT 1 x FROM users WHERE email=?', mail)) fail(409, 'That email already has a village. Sign in instead.');
    const id = crypto.randomUUID(), salt = rand(16), recovery = rand(8).toUpperCase(), now = Date.now();
    await run(env, 'INSERT INTO users(id,email,name,pass,salt,recovery,created,seen) VALUES(?,?,?,?,?,?,?,?)', id, mail, name, await pbkdf(pass, salt), salt, await sha(recovery), now, now);
    return json({ user: me({ name, email: mail, created: now }), recovery }, 200, await session(env, id));
  }
  if (is('POST', /^\/login$/)) {
    const mail = email(body.email);
    await limit(env, 'in:' + mail, 10, 9e5); await limit(env, 'inip:' + ip, 40, 9e5);
    const u = await one(env, 'SELECT * FROM users WHERE email=?', mail);
    const h = await pbkdf(String(body.password || '').slice(0, 200), u?.salt || 'none');
    if (!u || h !== u.pass) fail(401, 'Email or password is not right.');
    if (u.blocked) fail(403, 'This account is blocked.');
    return json({ user: me(u) }, 200, await session(env, u.id));
  }
  if (is('POST', /^\/recover$/)) {
    const mail = email(body.email); await limit(env, 'rec:' + mail, 5, 36e5); await limit(env, 'recip:' + ip, 10, 36e5);
    const u = await one(env, 'SELECT * FROM users WHERE email=?', mail);
    if (!u || await sha(String(body.code || '').trim().toUpperCase()) !== u.recovery) fail(401, 'Email or recovery code is not right.');
    const salt = rand(16), recovery = rand(8).toUpperCase();
    await run(env, 'UPDATE users SET pass=?,salt=?,recovery=? WHERE id=?', await pbkdf(password(body.password), salt), salt, await sha(recovery), u.id);
    await run(env, 'DELETE FROM sessions WHERE user=?', u.id);
    return json({ recovery });
  }

  const t = token(req);
  const user = t && await one(env, 'SELECT u.* FROM sessions s JOIN users u ON u.id=s.user WHERE s.hash=? AND s.expires>? AND u.blocked=0', await sha(t), Date.now());
  if (is('GET', /^\/me$/)) {
    if (!user) return json({ user: null });
    if (Date.now() - user.seen > 36e5) await run(env, 'UPDATE users SET seen=? WHERE id=?', Date.now(), user.id);
    return json({ user: me(user) });
  }
  if (!user) fail(401, 'Please sign in.');

  if (is('POST', /^\/logout$/)) { await run(env, 'DELETE FROM sessions WHERE hash=?', await sha(t)); return json({ ok: 1 }, 200, { 'set-cookie': 'm=; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=0' }); }
  // Lists leave out photo and voice so the village loads quickly on mobile data.
  if (is('GET', /^\/memories$/)) return json({ memories: await all(env, 'SELECT id,kind,title,body,day,star,photo IS NOT NULL has_photo,voice IS NOT NULL has_voice,created FROM memories WHERE user=? ORDER BY day,created', user.id) });
  if ((p = is('GET', /^\/memories\/([\w-]+)$/))) {
    const r = await one(env, 'SELECT * FROM memories WHERE id=? AND user=?', p[1], user.id);
    return r ? json({ memory: r }) : fail(404, 'Memory not found.');
  }
  if (is('POST', /^\/memories$/)) {
    await limit(env, 'mem:' + user.id, 30, DAY);
    const n = await one(env, 'SELECT COUNT(*) n,COALESCE(SUM(COALESCE(length(photo),0)+COALESCE(length(voice),0)),0) bytes FROM memories WHERE user=?', user.id);
    if (n.n >= 500) fail(409, 'Your village is full (500 memories).');
    const photo = media(body.photo, 'image', 280000, 'photo'), voice = media(body.voice, 'audio', 420000, 'voice note');
    if (n.bytes + (photo?.length || 0) + (voice?.length || 0) > 8e6) fail(409, 'You have used all your photo and voice space. You can still save words.');
    const kind = KINDS.includes(body.kind) ? body.kind : fail(400, 'Choose what kind of moment it is.');
    const day = /^\d{4}-\d{2}-\d{2}$/.test(body.day) && body.day <= new Date(Date.now() + DAY).toISOString().slice(0, 10) && body.day >= '2026-01-01' ? body.day : fail(400, 'Choose a date that has already happened.');
    const id = crypto.randomUUID();
    await run(env, 'INSERT INTO memories(id,user,kind,title,body,day,photo,voice,star,created) VALUES(?,?,?,?,?,?,?,?,?,?)', id, user.id, kind, text(body.title, 'Title', 2, 60), text(body.body, 'Story', 0, 800), day, photo, voice, kind === 'dream' && body.star === true ? 1 : 0, Date.now());
    return json({ id });
  }
  if ((p = is('DELETE', /^\/memories\/([\w-]+)$/))) { await run(env, 'DELETE FROM memories WHERE id=? AND user=?', p[1], user.id); return json({ ok: 1 }); }
  if ((p = is('POST', /^\/stars\/([\w-]+)\/report$/))) {
    await limit(env, `rep:${user.id}:${p[1]}`, 1, 30 * DAY);
    // Three different people reporting a star hides it until the owner looks.
    await run(env, 'UPDATE memories SET reports=reports+1,hidden=CASE WHEN reports+1>=3 THEN 1 ELSE hidden END WHERE id=? AND star=1', p[1]);
    return json({ ok: 1 });
  }
  if (is('POST', /^\/delete-account$/)) {
    await limit(env, 'del:' + user.id, 5, 36e5);
    if (await pbkdf(String(body.password || ''), user.salt) !== user.pass) fail(401, 'Password is not right.');
    for (const s of ['DELETE FROM memories WHERE user=?', 'DELETE FROM sessions WHERE user=?', 'DELETE FROM users WHERE id=?']) await run(env, s, user.id);
    return json({ ok: 1 });
  }
  // The first admin proves ownership with a secret kept in Cloudflare.
  if (is('POST', /^\/claim$/)) {
    await limit(env, 'claim:' + ip, 5, 36e5);
    if (!env.SETUP_CODE || await sha(String(body.code || '')) !== await sha(env.SETUP_CODE)) fail(403, 'That setup code is not right.');
    if (await one(env, 'SELECT 1 x FROM users WHERE admin=1')) fail(409, 'This village already has a keeper.');
    await run(env, 'UPDATE users SET admin=1 WHERE id=?', user.id);
    return json({ ok: 1 });
  }

  if (!user.admin) fail(403, 'Only the village keeper can do that.');
  // Admin sees counts and public stars, never anyone's private memories.
  if (is('GET', /^\/admin$/)) return json({
    totals: await one(env, 'SELECT (SELECT COUNT(*) FROM users) users,(SELECT COUNT(*) FROM users WHERE seen>?) active,(SELECT COUNT(*) FROM memories) memories', Date.now() - 7 * DAY),
    kinds: await all(env, 'SELECT kind,COUNT(*) n FROM memories GROUP BY kind'),
    users: await all(env, 'SELECT u.id,u.name,u.email,u.blocked,u.created,u.seen,COUNT(m.id) memories FROM users u LEFT JOIN memories m ON m.user=u.id GROUP BY u.id ORDER BY u.created DESC LIMIT 500'),
    stars: await all(env, 'SELECT id,title,hidden,reports FROM memories WHERE star=1 ORDER BY reports DESC,created DESC LIMIT 100'),
    voice: (await all(env, 'SELECT key FROM assets')).map(r => r.key)
  });
  if (is('POST', /^\/admin\/asset$/)) {
    const picture = body.key === 'photo' || PICS.includes(body.key);
    const key = picture || LINES.includes(body.key) ? body.key : fail(400, 'Unknown item.');
    const data = media(body.data, picture ? 'image' : 'audio', picture ? 280000 : 420000, picture ? 'photo' : 'recording');
    if (!data) await run(env, 'DELETE FROM assets WHERE key=?', key);
    else await run(env, 'INSERT INTO assets VALUES(?,?,?) ON CONFLICT(key) DO UPDATE SET data=excluded.data,updated=excluded.updated', key, data, Date.now());
    return json({ ok: 1 });
  }
  if (is('POST', /^\/admin\/block$/)) {
    if (body.id === user.id) fail(400, 'You cannot block yourself.');
    await run(env, 'UPDATE users SET blocked=? WHERE id=?', body.on ? 1 : 0, String(body.id));
    return json({ ok: 1 });
  }
  if (is('POST', /^\/admin\/star$/)) { await run(env, 'UPDATE memories SET hidden=?,reports=0 WHERE id=?', body.hidden ? 1 : 0, String(body.id)); return json({ ok: 1 }); }
  fail(404, 'Not found.');
}

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    if (!url.pathname.startsWith('/api/')) return env.ASSETS.fetch(req);
    try {
      let body = {};
      if (req.method !== 'GET') {
        const origin = req.headers.get('origin');
        if (origin && origin !== url.origin) fail(403, 'Request blocked.');
        if (!(req.headers.get('content-type') || '').startsWith('application/json')) fail(415, 'Send JSON.');
        const raw = await req.text();
        if (raw.length > 9e5) fail(413, 'That is too large.');
        try { body = JSON.parse(raw || '{}') || {}; } catch { fail(400, 'Could not read the request.'); }
      }
      return await handle(req, env, url, body);
    } catch (e) {
      if (e instanceof Fail) return json({ error: e.message }, e.status);
      console.error(url.pathname, e.message);
      return json({ error: 'Something went wrong on our side. Please try again.' }, 500);
    }
  }
};
