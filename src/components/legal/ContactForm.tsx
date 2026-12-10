'use client';

import React, { useState } from 'react';
import { LEGAL } from '@/lib/legal';

export default function ContactForm() {
  const [form, setForm] = useState({ firstName: '', lastName: '', email: '', subject: '', message: '' });
  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setForm((f) => ({ ...f, [k]: e.target.value }));

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const text = [
      `Hi ${LEGAL.brand}, I'm ${form.firstName} ${form.lastName} (${form.email}).`,
      form.subject && `Subject: ${form.subject}`,
      form.message,
    ].filter(Boolean).join('\n');
    const phone = LEGAL.whatsapp.replace(/\D/g, '');
    window.location.href = `https://wa.me/${phone}?text=${encodeURIComponent(text)}`;
  };

  return (
    <form onSubmit={handleSubmit} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem' }}>
      <div>
        <label htmlFor="cf-first" className="ui-label">First name *</label>
        <input id="cf-first" required value={form.firstName} onChange={set('firstName')} className="ui-input" autoComplete="given-name" />
      </div>
      <div>
        <label htmlFor="cf-last" className="ui-label">Last name *</label>
        <input id="cf-last" required value={form.lastName} onChange={set('lastName')} className="ui-input" autoComplete="family-name" />
      </div>
      <div style={{ gridColumn: '1 / -1' }}>
        <label htmlFor="cf-email" className="ui-label">Email *</label>
        <input id="cf-email" required type="email" value={form.email} onChange={set('email')} className="ui-input" autoComplete="email" />
      </div>
      <div style={{ gridColumn: '1 / -1' }}>
        <label htmlFor="cf-subject" className="ui-label">Subject</label>
        <input id="cf-subject" value={form.subject} onChange={set('subject')} className="ui-input" />
      </div>
      <div style={{ gridColumn: '1 / -1' }}>
        <label htmlFor="cf-message" className="ui-label">Message *</label>
        <textarea id="cf-message" required rows={5} value={form.message} onChange={set('message')} className="ui-textarea" />
      </div>
      <div style={{ gridColumn: '1 / -1', marginTop: '0.25rem' }}>
        <button type="submit" className="btn-primary">Send on WhatsApp</button>
      </div>
    </form>
  );
}
