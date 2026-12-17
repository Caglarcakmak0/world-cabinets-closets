import { projects } from '../src/contactProjects.ts';
import { notify, retryDue, type Env, type Inquiry } from './notifications.ts';

const ORIGINS = new Set(['https://worldcabinetsandclosets.com', 'https://www.worldcabinetsandclosets.com']);
const MAX_BYTES = 32 * 1024;
const SUBMISSION_ID = /^[a-f0-9]{64}$/;
const EMAIL = /^[a-z0-9_+!#$%&'*\/=?^`{|}~.-]+@[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)+$/i;

async function parse(request: Request) {
  if (!request.body) return null;
  const reader = request.body.getReader();
  const bytes = new Uint8Array(MAX_BYTES);
  let size = 0;
  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    if (size + value.length > MAX_BYTES) {
      await reader.cancel();
      return null;
    }
    bytes.set(value, size);
    size += value.length;
  }
  const input = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes.subarray(0, size)));
  if (!input || typeof input !== 'object' || Array.isArray(input)) return null;
  const { id, name, email, phone = '', project = '', message, company = '', token } = input;
  if (![id, name, email, phone, project, message, company, token].every(v => typeof v === 'string')) return null;
  if (company || !SUBMISSION_ID.test(id) || !token.trim() || token.length > 2048) return null;
  if (/[\x00-\x1f\x7f\u2028\u2029]/.test(name + email + phone + project) || message.includes('\0')) return null;
  const inquiry: Inquiry = {
    id, name: name.trim(), email: email.trim(), phone: phone.trim(), project,
    message: message.replace(/\r\n?/g, '\n').trim(),
  };
  if (!inquiry.name || inquiry.name.length > 100 || !inquiry.message || inquiry.message.length > 5000 ||
      inquiry.phone.length > 40 || inquiry.email.length > 254 || !EMAIL.test(inquiry.email) ||
      /^\.|\.\.|\.@/.test(inquiry.email) || (project && !Object.hasOwn(projects, project))) return null;
  return { inquiry, token };
}

async function verify(env: Env, token: string, ip: string, origin: string) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 5000);
  try {
    const response = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      body: new URLSearchParams({ secret: env.TURNSTILE_SECRET, response: token, remoteip: ip }),
      signal: controller.signal,
      redirect: 'manual',
    });
    if (!response.ok) throw new Error('Verification unavailable');
    const result = await response.json() as { success?: boolean; hostname?: string; action?: string };
    return result.success === true && result.hostname === new URL(origin).hostname && result.action === 'contact';
  } finally {
    clearTimeout(timer);
  }
}

async function allowRequest(env: Env, ip: string, time: number) {
  const window = Math.floor(time / 600);
  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey('raw', encoder.encode(env.RATE_LIMIT_SECRET),
    { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const hash = await crypto.subtle.sign('HMAC', key, encoder.encode(`${window}:${ip}`));
  const bucket = btoa(String.fromCharCode(...new Uint8Array(hash)));
  return env.DB.prepare(`
    INSERT INTO rate_limits (bucket, expires_at, hits) VALUES (?, ?, 1)
    ON CONFLICT(bucket) DO UPDATE SET hits=hits+1 WHERE hits<5
    RETURNING hits
  `).bind(bucket, (window + 1) * 600).first();
}

function configured(env: Env) {
  return env.DB && env.TURNSTILE_SECRET && env.RESEND_API_KEY && env.RATE_LIMIT_SECRET &&
    env.FROM_EMAIL && env.TO_EMAIL;
}

export default {
  async fetch(request, env, ctx) {
    const origin = request.headers.get('origin') ?? '';
    const headers = new Headers({ 'Cache-Control': 'no-store', Vary: 'Origin' });
    const reply = (status: number) => Response.json({ success: status === 200 }, { status, headers });
    if (new URL(request.url).pathname !== '/api/contact') return reply(404);
    if (!ORIGINS.has(origin)) return reply(403);
    headers.set('Access-Control-Allow-Origin', origin);
    if (request.method === 'OPTIONS') {
      const requested = request.headers.get('Access-Control-Request-Headers')?.toLowerCase();
      if (request.headers.get('Access-Control-Request-Method') !== 'POST' ||
          (requested && requested.trim() !== 'content-type')) return reply(403);
      headers.set('Access-Control-Allow-Methods', 'POST');
      headers.set('Access-Control-Allow-Headers', 'Content-Type');
      return new Response(null, { status: 204, headers });
    }
    if (request.method !== 'POST') {
      headers.set('Allow', 'POST, OPTIONS');
      return reply(405);
    }
    if (request.headers.get('content-type')?.split(';')[0].trim().toLowerCase() !== 'application/json') return reply(415);
    if (Number(request.headers.get('content-length')) > MAX_BYTES) return reply(413);
    const ip = request.headers.get('cf-connecting-ip');
    if (!ip || !configured(env)) return reply(503);
    const data = await parse(request).catch(() => null);
    if (!data) return reply(400);
    const { inquiry, token } = data;
    const { id, name, email, phone, project, message } = inquiry;
    try {
      if (!await verify(env, token, ip, origin)) return reply(403);
      const time = Math.floor(Date.now() / 1000);
      if (!await allowRequest(env, ip, time)) {
        headers.set('Retry-After', String(600 - time % 600));
        return reply(429);
      }
      const inserted = await env.DB.prepare(`
        INSERT INTO inquiries (id, created_at, name, email, phone, project, message, due_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT(id) DO NOTHING RETURNING id
      `).bind(id, time, name, email, phone, project, message, time).first();
      if (!inserted) {
        const existing = await env.DB.prepare(`
          SELECT id FROM inquiries WHERE id=? AND name=? AND email=? AND phone=? AND project=? AND message=?
        `).bind(id, name, email, phone, project, message).first();
        return reply(existing ? 200 : 409);
      }
      // The commit is the acknowledgement. Cron recovers interrupted notifications.
      ctx.waitUntil(notify(env, id).catch(() => console.error('Contact notification interrupted')));
      return reply(200);
    } catch {
      return reply(503);
    }
  },
  async scheduled(_event, env) {
    if (!configured(env)) throw new Error('Contact configuration incomplete');
    try {
      await retryDue(env);
    } catch {
      throw new Error('Contact retry interrupted');
    }
  },
} satisfies ExportedHandler<Env>;
