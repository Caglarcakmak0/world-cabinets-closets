export interface Env {
  DB: D1Database;
  RESEND_API_KEY: string;
  TURNSTILE_SECRET: string;
  RATE_LIMIT_SECRET: string;
  FROM_EMAIL: string;
  TO_EMAIL: string;
}

export interface Inquiry {
  id: string;
  name: string;
  email: string;
  phone: string;
  project: string;
  message: string;
}

interface Job extends Inquiry {
  attempts: number;
  created_at: number;
}

const DELAYS = [300, 1800, 7200];
const MAX_ATTEMPTS = DELAYS.length + 1;
const MAX_AGE = 20 * 3600; // Bound replays even after an extended outage.
const now = () => Math.floor(Date.now() / 1000);

function retryAfter(header: string | null) {
  if (!header) return 0;
  const seconds = /^\d+$/.test(header) ? Number(header) : Math.ceil(Date.parse(header) / 1000) - now();
  return Math.max(0, seconds || 0);
}

async function send(env: Env, job: Job) {
  const { name, email, phone, project, message } = job;
  const payload = {
    from: env.FROM_EMAIL,
    to: [env.TO_EMAIL],
    reply_to: email,
    subject: `New website inquiry from ${name}${project ? ` (${project})` : ''}`,
    text: [`Name: ${name}`, `Email: ${email}`, `Phone: ${phone || '-'}`,
      `Project type: ${project || '-'}`, '', message].join('\n'),
  };
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);
  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        authorization: `Bearer ${env.RESEND_API_KEY}`,
        'content-type': 'application/json',
        'idempotency-key': `contact/${job.id}`,
      },
      body: JSON.stringify(payload),
      signal: controller.signal,
      redirect: 'manual',
    });
    if (res.ok) {
      const result = await res.json() as { id?: string };
      if (typeof result.id === 'string' && result.id) return null;
      return { error: 'unconfirmed', retry: true, delay: 0 };
    }
    const retry = [408, 429].includes(res.status) || res.status >= 500;
    return { error: `http_${res.status}`, retry, delay: retryAfter(res.headers.get('retry-after')) };
  } catch {
    return { error: 'transport', retry: true, delay: 0 };
  } finally {
    clearTimeout(timer);
  }
}

// A single conditional write claims the job. If execution stops after the
// provider accepted it, the next owner reuses the same Resend key and body.
export async function notify(env: Env, id: string) {
  const time = now();
  const job = await env.DB.prepare(`
    UPDATE inquiries SET status='sending', attempts=attempts+1, due_at=?
    WHERE id=? AND due_at<=? AND attempts<? AND created_at>?
    RETURNING id, name, email, phone, project, message, attempts, created_at
  `).bind(time + 120, id, time, MAX_ATTEMPTS, time - MAX_AGE).first<Job>();
  if (!job) return;

  const failure = await send(env, job);
  const delay = DELAYS[job.attempts - 1];
  const next = failure?.retry && delay !== undefined ? now() + Math.max(delay, failure.delay) : null;
  const due = next && next < job.created_at + MAX_AGE ? next : null;
  const status = !failure ? 'sent' : due ? 'pending' : 'failed';
  await env.DB.prepare(`
    UPDATE inquiries SET status=?, due_at=?, last_error=?, sent_at=?
    WHERE id=? AND status='sending' AND attempts=?
  `).bind(status, due, failure?.error ?? null, failure ? null : now(), id, job.attempts).run();
}

export async function retryDue(env: Env) {
  const time = now();
  await env.DB.prepare('DELETE FROM rate_limits WHERE expires_at<=?').bind(time).run();
  await env.DB.prepare(`
    UPDATE inquiries SET status='failed', due_at=NULL, last_error='expired'
    WHERE due_at<=? AND (attempts>=? OR created_at<=?)
  `).bind(time, MAX_ATTEMPTS, time - MAX_AGE).run();
  const { results } = await env.DB.prepare(
    'SELECT id FROM inquiries WHERE due_at<=? ORDER BY due_at LIMIT 10'
  ).bind(time).all<{ id: string }>();
  for (const row of results) await notify(env, row.id);
}
