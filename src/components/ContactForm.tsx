import { useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';

/** False on hosts without the /api/contact function (GitHub Pages). */
const FORM_ENABLED = import.meta.env.PUBLIC_FORM_ENABLED !== 'false';
const UNAVAILABLE_TEXT = 'Online enquiries are temporarily unavailable. Please call (703) 606-8033.';

const ERROR_TEXT =
  'We could not confirm your message was sent. Your details are still here. Please try again or call (703) 606-8033.';

export default function ContactForm() {
  const [sent, setSent] = useState(false);
  const [status, setStatus] = useState('');
  const [sending, setSending] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);
  const successRef = useRef<HTMLDivElement>(null);
  const sendingRef = useRef(false);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('sent') === '1') {
      setSent(true);
    } else if (params.get('error') === '1') {
      setStatus(ERROR_TEXT);
    }
  }, []);

  useEffect(() => {
    if (sent) successRef.current?.focus();
  }, [sent]);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = formRef.current;
    if (!form || sendingRef.current || !form.reportValidity()) return;
    if (!FORM_ENABLED) {
      setStatus(UNAVAILABLE_TEXT);
      return;
    }
    sendingRef.current = true;
    setSending(true);
    setStatus('Sending your message…');
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 15000);
    try {
      const response = await fetch('/api/contact', {
        method: 'POST',
        headers: { Accept: 'application/json' },
        body: new FormData(form),
        signal: controller.signal,
      });
      if (!response.ok) throw new Error('Submission failed');
      const result = (await response.json()) as { success?: boolean };
      if (result.success !== true) throw new Error('Submission not confirmed');
      setStatus('');
      setSent(true);
    } catch {
      setStatus(ERROR_TEXT);
    } finally {
      clearTimeout(timeout);
      sendingRef.current = false;
      setSending(false);
    }
  }

  return (
    <>
      <form
        id="contact-form"
        ref={formRef}
        method="post"
        action={FORM_ENABLED ? '/api/contact' : undefined}
        hidden={sent}
        onSubmit={onSubmit}
      >
        <label><span className="field-label">Full Name*</span><input className="form-field" type="text" name="name" autoComplete="name" required maxLength={100} /></label>
        <label><span className="field-label">Email Address*</span><input className="form-field" type="email" name="email" autoComplete="email" required maxLength={254} /></label>
        <label><span className="field-label">Phone Number</span><input className="form-field" type="tel" name="phone" autoComplete="tel" maxLength={40} /></label>
        <label><span className="field-label">Project Type</span>
          <select className="form-field" name="project-type" defaultValue="">
            <option value="">Select a project type</option>
            <option value="Kitchen-Remodeling">Kitchen Remodeling</option>
            <option value="Bathroom-Remodeling">Bathroom Remodeling</option>
            <option value="Walk-In-Closets">Walk-In Closets</option>
            <option value="Reach-In-Closets">Reach-In Closets</option>
            <option value="Custom-Pantries">Custom Pantries</option>
            <option value="Laundry-Rooms">Laundry Rooms</option>
            <option value="Mudrooms">Mudrooms</option>
            <option value="Home-Libraries">Home Libraries</option>
            <option value="TV-Center">TV Center</option>
            <option value="Kids-Closets">Kids' Closets</option>
            <option value="Basement-Remodeling">Basement Remodeling</option>
            <option value="other">Other</option>
          </select>
        </label>
        <label><span className="field-label">Message*</span><textarea className="form-field" name="message" required maxLength={5000}></textarea></label>
        <div
          aria-hidden="true"
          style={{ position: 'absolute', left: '-10000px', width: 1, height: 1, overflow: 'hidden' }}
        >
          <label>Company<input type="text" name="company" tabIndex={-1} autoComplete="off" defaultValue="" /></label>
        </div>
        <button type="submit" className="btn btn-primary" disabled={sending}>Send Message <span className="arrow">→</span></button>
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
