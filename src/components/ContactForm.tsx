import { useEffect, useRef, useState, type SubmitEvent } from 'react';
import { projects } from '../contactProjects';

type Config = { endpoint: string; siteKey: string };
interface Turnstile {
  render(target: HTMLElement, options: {
    sitekey: string;
    action: string;
    size: string;
    callback: (token: string) => void;
    'expired-callback': () => void;
    'error-callback': () => void;
  }): string;
  reset(id: string): void;
  remove(id: string): void;
}

declare global {
  interface Window { turnstile?: Turnstile }
}

const UNAVAILABLE_TEXT = 'Online enquiries are temporarily unavailable. Please call (703) 606-8033.';
const ERROR_TEXT =
  'We could not confirm your message was sent. Your details are still here. Please try again or call (703) 606-8033.';

// Only a random seed persists in the tab. Retries with a new Turnstile token
// keep the same identifier, including after a reload with restored fields.
async function submissionId(fields: Record<string, string>, seed: string) {
  const bytes = new TextEncoder().encode(JSON.stringify([seed, fields]));
  const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes));
  return Array.from(digest, byte => byte.toString(16).padStart(2, '0')).join('');
}

export default function ContactForm({ config }: { config: Config | null }) {
  const [sent, setSent] = useState(false);
  const [status, setStatus] = useState('');
  const [sending, setSending] = useState(false);
  const [token, setToken] = useState('');
  const widget = useRef<HTMLDivElement>(null);
  const widgetId = useRef<string | null>(null);
  const successRef = useRef<HTMLDivElement>(null);
  const sendingRef = useRef(false);
  const seed = useRef('');

  useEffect(() => {
    if (!config || !widget.current) return;
    const target = widget.current;
    seed.current = crypto.randomUUID();
    try {
      seed.current = sessionStorage.getItem('contact-seed') || seed.current;
      sessionStorage.setItem('contact-seed', seed.current);
    } catch {
      // Restricted storage still allows retries on this page.
    }
    const unavailable = () => {
      setToken('');
      setStatus(UNAVAILABLE_TEXT);
    };
    const render = () => {
      if (!window.turnstile) return unavailable();
      widgetId.current = window.turnstile.render(target, {
        sitekey: config.siteKey,
        action: 'contact',
        size: 'flexible',
        callback: value => {
          setToken(value);
          setStatus(previous => previous === UNAVAILABLE_TEXT ? '' : previous);
        },
        'expired-callback': () => setToken(''),
        'error-callback': unavailable,
      });
    };
    const script = document.createElement('script');
    if (window.turnstile) render();
    else {
      script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
      script.onload = render;
      script.onerror = unavailable;
      document.head.appendChild(script);
    }
    return () => {
      script.onload = script.onerror = null;
      script.remove();
      if (widgetId.current) window.turnstile?.remove(widgetId.current);
      widgetId.current = null;
    };
  }, [config]);

  useEffect(() => {
    if (sent) successRef.current?.focus();
  }, [sent]);

  async function onSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    if (!config || !token || sent || sendingRef.current || !form.reportValidity()) return;
    const data = new FormData(form);
    const field = (key: string) => String(data.get(key) ?? '').trim();
    const fields = {
      name: field('name'), email: field('email'), phone: field('phone'),
      project: field('project-type'), message: field('message'), company: field('company'),
    };
    sendingRef.current = true;
    setSending(true);
    setStatus('Sending your message…');
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 15000);
    try {
      const id = await submissionId(fields, seed.current);
      const response = await fetch(config.endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...fields, id, token }),
        signal: controller.signal,
        credentials: 'omit',
        redirect: 'error',
      });
      if (!response.ok || (await response.json() as { success?: boolean }).success !== true) throw new Error('Submission not confirmed');
      setStatus('');
      setSent(true);
    } catch {
      setStatus(ERROR_TEXT);
      setToken('');
      if (widgetId.current) window.turnstile?.reset(widgetId.current);
    } finally {
      clearTimeout(timeout);
      sendingRef.current = false;
      setSending(false);
    }
  }

  return (
    <>
      <form id="contact-form" method="post" hidden={sent} onSubmit={onSubmit}>
        <label><span className="field-label">Full Name*</span><input className="form-field" disabled={!config || sending} type="text" name="name" autoComplete="name" required maxLength={100} /></label>
        <label><span className="field-label">Email Address*</span><input className="form-field" disabled={!config || sending} type="email" name="email" autoComplete="email" required maxLength={254} /></label>
        <label><span className="field-label">Phone Number</span><input className="form-field" disabled={!config || sending} type="tel" name="phone" autoComplete="tel" maxLength={40} /></label>
        <label><span className="field-label">Project Type</span>
          <select className="form-field" disabled={!config || sending} name="project-type" defaultValue="">
            <option value="">Select a project type</option>
            {Object.entries(projects).map(([value, label]) => (
              <option key={value} value={value}>{label}</option>
            ))}
          </select>
        </label>
        <label><span className="field-label">Message*</span><textarea className="form-field" disabled={!config || sending} name="message" required maxLength={5000}></textarea></label>
        <div
          aria-hidden="true"
          style={{ position: 'absolute', left: '-10000px', width: 1, height: 1, overflow: 'hidden' }}
        >
          <label>Company<input disabled={!config || sending} type="text" name="company" tabIndex={-1} autoComplete="off" defaultValue="" /></label>
        </div>
        {config && <div ref={widget} />}
        <button type="submit" className="btn btn-primary" disabled={!config || !token || sending || sent}>Send Message <span className="arrow">→</span></button>
        <p id="form-status" className="form-note" role="status" aria-live="polite">{status}</p>
      </form>
      <div id="form-success" ref={successRef} hidden={!sent} tabIndex={-1}>
        <h2>Your Message Has Been Received!</h2>
        <p>We’ve received your project inquiry and appreciate your interest in World Cabinets &amp; Closets.</p>
        <p>Our team will carefully review your request and get back to you within <strong>1–2 business days</strong> to discuss your project and the next steps.</p>
        <p>If your project aligns with our services, we’ll be happy to arrange a <strong>complimentary in-person consultation</strong> to explore your ideas, needs, and vision.</p>
      </div>
    </>
  );
}
