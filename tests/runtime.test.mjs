import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { setTimeout as delay } from 'node:timers/promises';
import { build } from 'esbuild';
import { Miniflare, convertV4MiniflareOptions } from 'miniflare';

test('workerd + local D1: concurrent POSTs and scheduled recovery', async t => {
  const bundle = await build({
    entryPoints: ['worker/index.ts'], bundle: true, format: 'esm', write: false,
  });
  const keys = [];
  const mf = new Miniflare(convertV4MiniflareOptions({
    script: bundle.outputFiles[0].text,
    modules: true,
    compatibilityDate: '2026-11-01',
    cf: false,
    d1Databases: ['DB'],
    bindings: {
      TURNSTILE_SECRET: 'fake', RESEND_API_KEY: 'fake', RATE_LIMIT_SECRET: 'fake',
      FROM_EMAIL: 'form@example.test', TO_EMAIL: 'info@example.test',
    },
    outboundService: async request => {
      if (request.url === 'https://challenges.cloudflare.com/turnstile/v0/siteverify') {
        return Response.json({ success: true, action: 'contact', hostname: 'www.worldcabinetsandclosets.com' });
      }
      if (request.url === 'https://api.resend.com/emails') {
        keys.push(request.headers.get('Idempotency-Key'));
        return keys.length === 1 ? new Response(null, { status: 503 }) : Response.json({ id: 'accepted' });
      }
      throw new Error('Unexpected outbound request');
    },
  }));
  t.after(() => mf.dispose());
  const db = await mf.getD1Database('DB');
  const migration = readFileSync('migrations/0001_contact.sql', 'utf8');
  for (const sql of migration.split(';').filter(sql => sql.trim())) await db.prepare(sql).run();

  const id = 'a'.repeat(64);
  const submit = token => mf.dispatchFetch('https://worker.example.test/api/contact', {
    method: 'POST',
    headers: {
      'content-type': 'application/json', origin: 'https://www.worldcabinetsandclosets.com',
      'cf-connecting-ip': '192.0.2.1',
    },
    body: JSON.stringify({ name: 'Test', email: 'test@example.test', message: 'Test', id, token }),
  });
  const responses = await Promise.all([submit('first'), submit('second')]);
  for (const response of responses) assert.deepEqual(await response.json(), { success: true });

  // The Worker acknowledges storage before waitUntil finishes.
  const row = () => db.prepare('SELECT status, attempts, last_error FROM inquiries').first();
  for (let i = 0; i < 100 && !(await row()).last_error; i++) await delay(25);
  assert.deepEqual(await row(), { status: 'pending', attempts: 1, last_error: 'http_503' });
  assert.deepEqual(keys, ['contact/' + id]);
  await db.prepare('UPDATE inquiries SET due_at=0').run();
  const worker = await mf.getWorker();
  await worker.scheduled({ cron: '*/5 * * * *' });
  assert.deepEqual(await row(), { status: 'sent', attempts: 2, last_error: null });
  assert.deepEqual(keys, ['contact/' + id, 'contact/' + id]);
});
