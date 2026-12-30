import assert from 'node:assert/strict';
import app from '../src/worker.js';
import { testEnv } from './d1.mjs';
const env = testEnv();
async function call(who, path, method = 'GET', body, headers = {}) {
  const r = await app.fetch(new Request('https://v.test/api' + path, { method, body: body && JSON.stringify(body), headers: { ...(body && { 'content-type': 'application/json' }), ...(who.c && { cookie: who.c }), ...headers } }), env);
  const c = r.headers.get('set-cookie'); if (c) who.c = c.split(';')[0];
  return { s: r.status, ...(await r.json()) };
}
const a = {}, b = {}, none = {};
const reg = (who, n) => call(who, '/register', 'POST', { name: n + ' Test', email: n + '@x.ke', password: 'password123', consent: true });
assert.equal((await call(none, '/register', 'POST', { name: 'No', email: 'n@x.ke', password: 'password123' })).s, 400);
const ra = await reg(a, 'amina'); assert.equal(ra.s, 200); assert.equal((await reg(b, 'bilal')).s, 200);
assert.equal((await reg({}, 'amina')).s, 409);
assert.equal((await call(none, '/memories')).s, 401);
const mem = { kind: 'dream', title: 'Fly a plane', body: 'one day', day: '2026-12-29', star: true };
const { id } = await call(a, '/memories', 'POST', mem);
assert.ok(id);
assert.equal((await call(a, '/memories', 'POST', { ...mem, photo: 'javascript:alert(1)' })).s, 400);
assert.equal((await call(a, '/memories', 'POST', { ...mem, day: '2029-01-01' })).s, 400);
// another person cannot read or delete it
assert.equal((await call(b, '/memories/' + id)).s, 404);
await call(b, '/memories/' + id, 'DELETE', {});
assert.equal((await call(a, '/memories/' + id)).s, 200);
assert.equal((await call(none, '/stars')).stars[0].who, 'amina');
assert.equal((await call(a, '/memories', 'POST', mem, { origin: 'https://evil.test' })).s, 403);
// keeper
assert.equal((await call(b, '/admin')).s, 403);
assert.equal((await call(b, '/claim', 'POST', { code: 'wrong' })).s, 403);
assert.equal((await call(a, '/claim', 'POST', { code: 'test-code' })).s, 200);
assert.equal((await call(b, '/claim', 'POST', { code: 'test-code' })).s, 409);
const admin = await call(a, '/admin'); assert.equal(admin.totals.users, 2); assert.ok(!JSON.stringify(admin).includes('one day'));
assert.equal((await call(a, '/admin/asset', 'POST', { key: 'welcome', data: 'data:audio/webm;codecs=opus;base64,AAAA' })).s, 200);
assert.ok((await call(none, '/village-voice')).welcome);
assert.equal((await call(b, '/admin/asset', 'POST', { key: 'welcome', data: null })).s, 403);
// recovery and deletion
assert.equal((await call(none, '/recover', 'POST', { email: 'bilal@x.ke', code: 'bad', password: 'newpassword1' })).s, 401);
const rb = await call(b, '/login', 'POST', { email: 'bilal@x.ke', password: 'password123' }); assert.equal(rb.s, 200);
assert.equal((await call(a, '/delete-account', 'POST', { password: 'nope' })).s, 401);
assert.equal((await call(a, '/delete-account', 'POST', { password: 'password123' })).s, 200);
assert.equal((await call(none, '/stars')).stars.length, 0);
console.log('All API tests passed');
