import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Mail, CheckCircle2 } from 'lucide-react';
import Logo from '../../components/Logo';
import { useAuth } from '../../contexts/AuthContext';

export default function ForgotPasswordPage() {
  const { sendPasswordReset } = useAuth();
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!email.trim() || !email.includes('@')) {
      setError('Please enter your account email address.');
      return;
    }
    setSubmitting(true);
    try {
      await sendPasswordReset(email.trim());
      setSent(true);
    } catch (err) {
      setError(err?.message || 'Unable to send reset email. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col justify-center bg-surface-bg px-4 py-12 dark:bg-slate-950">
      <div className="mx-auto w-full max-w-md">
        <div className="mb-6 text-center">
          <Link to="/" className="inline-block">
            <Logo size="lg" />
          </Link>
        </div>

        <div className="card p-6 sm:p-8">
          <h1 className="text-2xl font-extrabold dark:text-white">Reset Your Password</h1>
          <p className="mt-1 text-sm text-ink-secondary dark:text-slate-400">
            Enter your email and we will send you a secure password recovery link.
          </p>

          {sent ? (
            <div className="mt-6 rounded-2xl border border-status-success/30 bg-emerald-50 p-5 text-emerald-950 dark:bg-emerald-950/30 dark:text-emerald-200">
              <div className="flex items-center gap-2 font-bold">
                <CheckCircle2 className="h-5 w-5 text-status-success" aria-hidden="true" />
                Reset Link Sent
              </div>
              <p className="mt-2 text-sm">
                If an account exists for <strong>{email}</strong>, check your inbox for the reset link.
              </p>
              <Link to="/login" className="btn-secondary mt-4 w-full">
                Back to Sign In
              </Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
              {error && (
                <div role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
                  {error}
                </div>
              )}
              <div>
                <label htmlFor="forgot-email" className="mb-1.5 block text-sm font-semibold">
                  Email Address
                </label>
                <input
                  id="forgot-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="input-field"
                  placeholder="you@example.com"
                />
              </div>
              <button type="submit" disabled={submitting} className="btn-primary w-full py-3">
                <Mail className="h-4 w-4" aria-hidden="true" />
                {submitting ? 'Sending...' : 'Send Recovery Link'}
              </button>
            </form>
          )}

          <p className="mt-6 text-center text-sm text-ink-secondary">
            <Link to="/login" className="font-semibold text-brand-primary hover:underline">
              &larr; Return to Sign In
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}

