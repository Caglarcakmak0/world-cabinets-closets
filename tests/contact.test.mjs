import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import worker from '../worker/index.ts';

const schema = readFileSync(new URL('../migrations/0001_contact.sql', import.meta.url), 'utf8');
const origin = 'https://worldcabinetsandclosets.com';
const endpoint = 'https://worker.example.test/api/contact';
const form = {
  id: 'a'.repeat(64), name: 'Visitor', email: 'visitor@example.test', phone: '+1 555 0100',
  project: 'Kitchen-Remodeling', message: 'Line one\r\nLine two', token: 'challenge',
};
const passed = { success: true, hostname: new URL(origin).hostname, action: 'contact' };
const start = 1800000000;
const timeout = ({ signal }) => new Promise((_, reject) => {
  signal.addEventListener('abort', () => reject(signal.reason), { once: true });
});

function setup(t) {
  const sql = new DatabaseSync(':memory:');
  sql.exec(schema);
  t.after(() => sql.close());
  const env = {
    TURNSTILE_SECRET: 'fake', RATE_LIMIT_SECRET: 'fake-rate', RESEND_API_KEY: 'fake-mail',
    FROM_EMAIL: 'form@notify.example.test', TO_EMAIL: 'info@example.test',
    DB: {
      prepare(query) {
        const statement = sql.prepare(query);
        return {
          bind(...args) {
            return {
              first: async () => statement.get(...args) ?? null,
              run: async () => statement.run(...args),
              all: async () => ({ results: statement.all(...args) }),
            };
          },
        };
      },
    },
  };
  let now = start;
  t.mock.method(Date, 'now', () => now * 1000);
  const tasks = [];
  const ctx = { waitUntil: task => tasks.push(task) };
  const rows = () => sql.prepare('SELECT * FROM inquiries').all();
  const checks = [];
  const mails = [];
  const fake = {
    verify: () => Response.json(passed),
    send: () => Response.json({ id: 'accepted' }),
  };
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    if (url === 'https://challenges.cloudflare.com/turnstile/v0/siteverify') {
      checks.push(Object.fromEntries(options.body));
      return fake.verify(options);
    }
    if (url === 'https://api.resend.com/emails') {
      mails.push({ key: options.headers['idempotency-key'], payload: JSON.parse(options.body), saved: rows().length });
      return fake.send(options);
    }
    throw new Error('Unexpected fetch');
  });
  const request = (init = {}, url = endpoint) => worker.fetch(new Request(url, init), env, ctx);
  const post = (values = {}, headers = {}) => request({
    method: 'POST', body: JSON.stringify({ ...form, ...values }),
    headers: { origin, 'content-type': 'application/json', 'cf-connecting-ip': '192.0.2.1', ...headers },
  });
  return {
    env, sql, rows, checks, mails, fake, request, post,
    flush: () => Promise.all(tasks.splice(0)),
    advance: seconds => { now += seconds; },
    cron: () => worker.scheduled({}, env, ctx),
  };
}

test('exact CORS allowlist, route, method and preflight', async t => {
  const { request, post, checks } = setup(t);
  for (const value of ['', 'null', 'http://localhost', 'https://a.pages.dev', origin + '.evil.test', origin + ':8080']) {
    const response = await post({}, { origin: value });
    assert.equal(response.status, 403);
    assert.equal(response.headers.get('access-control-allow-origin'), null);
  }
  const headers = { origin, 'access-control-request-method': 'POST', 'access-control-request-headers': 'Content-Type' };
  const ok = await request({ method: 'OPTIONS', headers });
  assert.equal(ok.status, 204);
  assert.equal(ok.headers.get('access-control-allow-origin'), origin);
  assert.equal(ok.headers.get('vary'), 'Origin');
  assert.equal(ok.headers.get('access-control-allow-methods'), 'POST');
  headers['access-control-request-headers'] = 'authorization';
  assert.equal((await request({ method: 'OPTIONS', headers })).status, 403);
  assert.equal((await request({ headers })).status, 405);
  assert.equal((await request({ headers }, endpoint + '/other')).status, 404);
  assert.equal((await post({}, { 'content-type': 'text/plain' })).status, 415);
  assert.equal(checks.length, 0);
});

test('malformed, oversized, injected and honeypot requests never reach providers', async t => {
  const { request, post, rows, checks } = setup(t);
  const headers = { origin, 'cf-connecting-ip': '192.0.2.1', 'content-type': 'application/json' };
  assert.equal((await request({ method: 'POST', headers, body: '{' })).status, 400);
  for (const input of [
    { name: '  ' }, { name: 'A\nBcc: x' }, { email: 'bad' }, { email: 'a@b.co,c@b.co' },
    { name: 'a'.repeat(101) }, { phone: 123 }, { project: '__proto__' }, { message: '  ' },
    { message: 'a'.repeat(5001) }, { message: 'x'.repeat(35000) }, { company: 'Bot' },
    { token: '' }, { token: 'x'.repeat(2049) }, { id: 'bad' },
  ]) assert.equal((await post(input)).status, 400);
  assert.equal((await post({}, { 'content-length': '33000' })).status, 413);
  assert.equal(checks.length, 0);
  assert.equal(rows().length, 0);
});

test('Turnstile validates hostname and action and fails closed', async t => {
  const { env, post, rows, fake, checks } = setup(t);
  for (const overrides of [{ success: false }, { hostname: 'other.test' }, { action: 'other' }]) {
    fake.verify = () => Response.json({ ...passed, ...overrides });
    assert.equal((await post()).status, 403);
  }
  assert.deepEqual(checks[0], { secret: 'fake', response: form.token, remoteip: '192.0.2.1' });
  fake.verify = () => new Response(null, { status: 503 });
  assert.equal((await post()).status, 503);
  env.TURNSTILE_SECRET = '';
  assert.equal((await post()).status, 503);
  assert.equal(checks.length, 4);
  assert.equal(rows().length, 0);
});

test('Turnstile timeout fails without saving', async t => {
  const { fake, post, rows } = setup(t);
  t.mock.timers.enable({ apis: ['setTimeout'] });
  fake.verify = options => {
    const pending = timeout(options);
    t.mock.timers.tick(5000);
    return pending;
  };
  assert.equal((await post()).status, 503);
  assert.equal(rows().length, 0);
});

test('D1 write failure never reports success or starts notification', async t => {
  const { sql, post, mails, rows } = setup(t);
  sql.exec("CREATE TRIGGER full BEFORE INSERT ON inquiries BEGIN SELECT RAISE(ABORT, 'quota'); END");
  const response = await post();
  assert.equal(response.status, 503);
  assert.deepEqual(await response.json(), { success: false });
  assert.equal(rows().length, 0);
  assert.equal(mails.length, 0);
});

test('concurrent requests commit once before sending, conflict on changed content', async t => {
  const { post, flush, rows, mails, env } = setup(t);
  const responses = await Promise.all([post(), post({ token: 'fresh' })]);
  for (const response of responses) assert.deepEqual(await response.json(), { success: true });
  await flush();
  assert.equal((await post({ message: 'different' })).status, 409);
  assert.equal(rows().length, 1);
  assert.equal(rows()[0].status, 'sent');
  assert.equal(mails.length, 1);
  assert.equal(mails[0].saved, 1);
  assert.equal(mails[0].payload.reply_to, form.email);
  assert.deepEqual(mails[0].payload.to, [env.TO_EMAIL]);
  assert.equal(mails[0].payload.from, env.FROM_EMAIL);
  assert.match(mails[0].payload.text, /Line one\nLine two/);
});

test('per-IP limit, opaque buckets and scheduled cleanup', async t => {
  const { sql, post, flush, cron, advance } = setup(t);
  for (let i = 0; i < 5; i++) assert.equal((await post({ id: String(i).repeat(64) })).status, 200);
  const denied = await post();
  assert.equal(denied.status, 429);
  assert.equal(denied.headers.get('retry-after'), '600');
  assert.equal((await post({}, { 'cf-connecting-ip': '192.0.2.2' })).status, 200);
  await flush();
  const buckets = () => sql.prepare('SELECT * FROM rate_limits').all();
  assert.equal(buckets().length, 2);
  assert.ok(!JSON.stringify(buckets()).includes('192.0.2.'));
  advance(600);
  await cron();
  assert.deepEqual(buckets(), []);
  assert.equal((await post({ id: 'f'.repeat(64) })).status, 200);
  await flush();
});

test('Resend quota respects Retry-After, overlapping cron runs claim only once', async t => {
  const { fake, post, flush, rows, mails, advance, cron } = setup(t);
  fake.send = () => new Response(null, { status: 429, headers: { 'Retry-After': '900' } });
  assert.equal((await post()).status, 200);
  await flush();
  assert.equal(rows()[0].due_at, start + 900);
  assert.equal((await post({ token: 'fresh' })).status, 200);
  advance(899);
  await cron();
  assert.equal(mails.length, 1);
  fake.send = () => Response.json({ id: 'accepted' });
  advance(1);
  await Promise.all([cron(), cron()]);
  assert.equal(mails.length, 2);
  assert.deepEqual(mails[0], mails[1]);
  assert.equal(mails[0].key, 'contact/' + form.id);
  assert.equal(rows()[0].status, 'sent');
});

test('Resend timeout preserves the inquiry and retries with the same key', async t => {
  const { fake, post, flush, rows, mails, advance, cron } = setup(t);
  t.mock.timers.enable({ apis: ['setTimeout'] });
  fake.send = options => {
    const pending = timeout(options);
    t.mock.timers.tick(8000);
    return pending;
  };
  assert.equal((await post()).status, 200);
  await flush();
  assert.equal(rows()[0].last_error, 'transport');
  advance(300);
  fake.send = () => Response.json({ id: 'accepted' });
  await cron();
  assert.deepEqual(mails[1], mails[0]);
  assert.equal(rows()[0].status, 'sent');
});

test('temporary failures stop after three delayed retries', async t => {
  const { fake, post, flush, rows, mails, advance, cron } = setup(t);
  fake.send = () => new Response('private error details', { status: 503 });
  await post();
  await flush();
  for (const seconds of [300, 1800, 7200]) {
    advance(seconds);
    await cron();
  }
  advance(86400);
  await cron();
  assert.equal(mails.length, 4);
  assert.equal(rows()[0].status, 'failed');
  assert.equal(rows()[0].last_error, 'http_503');
  assert.equal(rows()[0].due_at, null);
});

test('permanent rejection is retained without retries', async t => {
  const { fake, post, flush, rows, mails, advance, cron } = setup(t);
  fake.send = () => new Response(null, { status: 422 });
  assert.equal((await post()).status, 200);
  await flush();
  advance(600);
  await cron();
  assert.equal(mails.length, 1);
  assert.equal(rows()[0].status, 'failed');
});

test('lost status write is recoverable without logging provider or visitor data', async t => {
  const { sql, post, flush, rows, mails, advance, cron } = setup(t);
  const errors = t.mock.method(console, 'error', () => {});
  sql.exec("CREATE TRIGGER fail BEFORE UPDATE ON inquiries WHEN NEW.status='sent' BEGIN SELECT RAISE(ABORT,'private'); END");
  await post();
  await flush();
  assert.equal(rows()[0].status, 'sending');
  assert.deepEqual(errors.mock.calls[0].arguments, ['Contact notification interrupted']);
  sql.exec('DROP TRIGGER fail');
  advance(120);
  await cron();
  assert.equal(rows()[0].status, 'sent');
  assert.deepEqual(mails[1], mails[0]);
});

test('stale jobs are retained for manual review instead of being replayed', async t => {
  const { fake, post, flush, rows, mails, advance, cron } = setup(t);
  fake.send = () => { throw new Error('network offline'); };
  await post();
  await flush();
  advance(86400);
  await cron();
  assert.equal(mails.length, 1);
  assert.equal(rows()[0].last_error, 'expired');
});
