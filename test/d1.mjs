// A tiny stand-in for Cloudflare D1, so the app can be tested on any computer.
import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';
export function testEnv() {
  const db = new DatabaseSync(':memory:');
  db.exec(readFileSync(new URL('../schema.sql', import.meta.url), 'utf8'));
  return { SETUP_CODE: 'test-code', DB: { prepare: sql => ({ bind: (...a) => ({
    first: async () => db.prepare(sql).get(...a) ?? null,
    all: async () => ({ results: db.prepare(sql).all(...a) }),
    run: async () => db.prepare(sql).run(...a) }) }) } };
}
