/**
 * Pages Function: POST /api/contact
 * Sends the contact form to the shop inbox through the Resend REST API.
 *
 * Env: RESEND_API_KEY (secret), FROM_EMAIL, TO_EMAIL (vars),
 * TURNSTILE_SECRET (optional secret), RESEND_DRY_RUN=1 (local testing only,
 * skips the Resend call and logs the payload).
 */

interface Env {
  RESEND_API_KEY?: string;
  FROM_EMAIL?: string;
  TO_EMAIL?: string;
  TURNSTILE_SECRET?: string;
  RESEND_DRY_RUN?: string;
}

const DEFAULT_TO = 'info@worldcabinetsandclosets.com';
const LIMITS = { name: 100, email: 254, phone: 40, projectType: 60, message: 5000 } as const;
const EMAIL_RE = /^[^\s@<>"]+@[^\s@<>"]+\.[^\s@<>"]{2,}$/;

const json = (body: Record<string, unknown>, status = 200, extra: HeadersInit = {}) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...extra },
  });

const esc = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');

const clean = (v: FormDataEntryValue | null, max: number) =>
  typeof v === 'string' ? v.replace(/\r\n/g, '\n').trim().slice(0, max + 1) : '';

/** Allow same host, *.pages.dev and localhost. Missing Origin is allowed (non-browser / same-origin GET-less posts). */
function originAllowed(request: Request): boolean {
  const origin = request.headers.get('origin');
  if (!origin) return true;
  try {
    const o = new URL(origin);
    const self = new URL(request.url);
    if (o.host === self.host) return true;
    if (o.hostname === 'localhost' || o.hostname === '127.0.0.1') return true;
    if (o.hostname.endsWith('.pages.dev')) return true;
    // www <-> apex of the same site
    const strip = (h: string) => h.replace(/^www\./, '');
    return strip(o.hostname) === strip(self.hostname);
  } catch {
    return false;
  }
}

export const onRequestPost: PagesFunction<Env> = async ({ request, env }) => {
  const wantsJson = (request.headers.get('accept') || '').includes('application/json');
  const redirect = (q: string) =>
    new Response(null, { status: 303, headers: { location: `/contact/?${q}`, 'cache-control': 'no-store' } });
  const ok = () => (wantsJson ? json({ success: true }) : redirect('sent=1'));
  const fail = (status: number, error: string) => (wantsJson ? json({ success: false, error }, status) : redirect('error=1'));

  if (!originAllowed(request)) return json({ success: false, error: 'Forbidden.' }, 403);

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return fail(400, 'Invalid form submission.');
  }

  // Honeypot: pretend success, send nothing.
  if (clean(form.get('company'), 200)) return ok();

  const name = clean(form.get('name'), LIMITS.name);
  const email = clean(form.get('email'), LIMITS.email);
  const phone = clean(form.get('phone'), LIMITS.phone);
  const projectType = clean(form.get('project-type'), LIMITS.projectType);
  const message = clean(form.get('message'), LIMITS.message);

  if (!name || !email || !message) return fail(400, 'Please fill in your name, email and message.');
  if (name.length > LIMITS.name || email.length > LIMITS.email || phone.length > LIMITS.phone ||
      projectType.length > LIMITS.projectType || message.length > LIMITS.message) {
    return fail(400, 'One of the fields is too long.');
  }
  if (!EMAIL_RE.test(email)) return fail(400, 'Please enter a valid email address.');
  if (/[\r\n]/.test(name + email + phone + projectType)) return fail(400, 'Invalid characters in form.');

  if (env.TURNSTILE_SECRET) {
    const token = clean(form.get('cf-turnstile-response'), 4096);
    let passed = false;
    if (token) {
      try {
        const body = new FormData();
        body.set('secret', env.TURNSTILE_SECRET);
        body.set('response', token);
        const ip = request.headers.get('cf-connecting-ip');
        if (ip) body.set('remoteip', ip);
        const r = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', { method: 'POST', body });
        passed = ((await r.json()) as { success?: boolean }).success === true;
      } catch {
        passed = false;
      }
    }
    if (!passed) return fail(403, 'Spam check failed. Please try again.');
  }

  const to = env.TO_EMAIL || DEFAULT_TO;
  const subject = `New website inquiry from ${name}${projectType ? ` (${projectType})` : ''}`;
  const text = [
    `Name: ${name}`,
    `Email: ${email}`,
    `Phone: ${phone || '-'}`,
    `Project type: ${projectType || '-'}`,
    '',
    message,
  ].join('\n');
  const html =
    `<table cellpadding="6" style="font-family:Arial,sans-serif;font-size:15px">` +
    `<tr><td><b>Name</b></td><td>${esc(name)}</td></tr>` +
    `<tr><td><b>Email</b></td><td>${esc(email)}</td></tr>` +
    `<tr><td><b>Phone</b></td><td>${esc(phone || '-')}</td></tr>` +
    `<tr><td><b>Project type</b></td><td>${esc(projectType || '-')}</td></tr></table>` +
    `<p style="font-family:Arial,sans-serif;font-size:15px;white-space:pre-wrap">${esc(message)}</p>`;

  const payload = { from: env.FROM_EMAIL, to: [to], reply_to: email, subject, text, html };

  if (env.RESEND_DRY_RUN === '1') {
    console.log('[contact] DRY RUN, not sending:', JSON.stringify(payload));
    return ok();
  }

  if (!env.RESEND_API_KEY || !env.FROM_EMAIL) {
    console.error('[contact] RESEND_API_KEY or FROM_EMAIL is not configured');
    return fail(500, 'The form is not configured yet. Please call (703) 606-8033.');
  }

  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { authorization: `Bearer ${env.RESEND_API_KEY}`, 'content-type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      console.error('[contact] Resend responded', res.status);
      return fail(502, 'We could not send your message. Please call (703) 606-8033.');
    }
  } catch (e) {
    console.error('[contact] Resend request failed', e instanceof Error ? e.name : 'error');
    return fail(502, 'We could not send your message. Please call (703) 606-8033.');
  }

  return ok();
};

export const onRequest: PagesFunction<Env> = async ({ request }) =>
  json({ success: false, error: 'Method not allowed.' }, 405, { allow: 'POST' });
