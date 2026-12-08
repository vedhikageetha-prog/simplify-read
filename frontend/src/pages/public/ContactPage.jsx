import React, { useState } from 'react';
import { Mail, CheckCircle2, Send } from 'lucide-react';
import PublicNavbar from '../../components/PublicNavbar';
import PublicFooter from '../../components/PublicFooter';

export default function ContactPage() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [topic, setTopic] = useState('General Question');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e) => {
    e.preventDefault();
    setError('');
    if (name.trim().length < 2) {
      setError('Please enter your name.');
      return;
    }
    if (!email.includes('@')) {
      setError('Please enter a valid email address.');
      return;
    }
    if (message.trim().length < 15) {
      setError('Please write a message of at least 15 characters.');
      return;
    }
    setSubmitted(true);
  };

  return (
    <div className="min-h-screen bg-surface-bg text-ink-main dark:bg-slate-950 dark:text-slate-100">
      <PublicNavbar />
      <main className="mx-auto max-w-2xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="card p-6 sm:p-8">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-light text-brand-primary dark:bg-brand-primary/20">
              <Mail className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <h1 className="text-2xl font-extrabold dark:text-white">Contact SimplifyMe</h1>
              <p className="text-sm text-ink-secondary dark:text-slate-400">
                Questions about accessibility, privacy, or your workspace? Send us a message.
              </p>
            </div>
          </div>

          {submitted ? (
            <div className="mt-6 rounded-2xl border border-status-success/30 bg-emerald-50 p-6 text-emerald-950 dark:bg-emerald-950/30 dark:text-emerald-200">
              <div className="flex items-center gap-2 font-bold">
                <CheckCircle2 className="h-5 w-5 text-status-success" aria-hidden="true" />
                Message Received
              </div>
              <p className="mt-2 text-sm">
                Thank you, {name}. Your inquiry regarding <strong>{topic}</strong> has been logged for follow-up at{' '}
                <strong>{email}</strong>.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSubmitted(false);
                  setMessage('');
                }}
                className="btn-secondary mt-4 text-xs"
              >
                Send Another Message
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
              {error && (
                <div role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
                  {error}
                </div>
              )}

              <div>
                <label htmlFor="contact-name" className="mb-1.5 block text-sm font-semibold">
                  Your Name
                </label>
                <input
                  id="contact-name"
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="input-field"
                  placeholder="Alex Rivera"
                />
              </div>

              <div>
                <label htmlFor="contact-email" className="mb-1.5 block text-sm font-semibold">
                  Email Address
                </label>
                <input
                  id="contact-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="input-field"
                  placeholder="you@example.com"
                />
              </div>

              <div>
                <label htmlFor="contact-topic" className="mb-1.5 block text-sm font-semibold">
                  Topic
                </label>
                <select
                  id="contact-topic"
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  className="input-field"
                >
                  <option>General Question</option>
                  <option>Accessibility Feedback</option>
                  <option>Account &amp; Privacy</option>
                  <option>Bug Report</option>
                </select>
              </div>

              <div>
                <label htmlFor="contact-message" className="mb-1.5 block text-sm font-semibold">
                  Message
                </label>
                <textarea
                  id="contact-message"
                  rows={5}
                  required
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  className="input-field"
                  placeholder="Tell us how we can help..."
                />
              </div>

              <button type="submit" className="btn-primary w-full sm:w-auto">
                <Send className="h-4 w-4" aria-hidden="true" />
                Send Message
              </button>
            </form>
          )}
        </div>
      </main>
      <PublicFooter />
    </div>
  );
}

