import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, UserPlus, CheckCircle2, Sparkles } from 'lucide-react';
import Logo from '../../components/Logo';
import { useAuth } from '../../contexts/AuthContext';

export default function SignupPage() {
  const { signUp, isConfigured, enterDemoMode } = useAuth();
  const navigate = useNavigate();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPw, setConfirmPw] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [error, setError] = useState('');
  const [needsVerification, setNeedsVerification] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (fullName.trim().length < 2) {
      setError('Please enter your full name.');
      return;
    }
    if (!email.trim() || !email.includes('@')) {
      setError('Please enter a valid email address.');
      return;
    }
    if (password.length < 8) {
      setError('Please choose a password of at least 8 characters.');
      return;
    }
    if (password !== confirmPw) {
      setError('Passwords do not match.');
      return;
    }

    setSubmitting(true);
    try {
      const data = await signUp({
        email: email.trim(),
        password,
        fullName: fullName.trim(),
      });
      if (data?.session) {
        navigate('/app', { replace: true });
      } else {
        setNeedsVerification(true);
      }
    } catch (err) {
      setError(err?.message || 'Unable to create your account. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col justify-center bg-surface-bg px-4 py-12 dark:bg-slate-950">
      <div className="mx-auto w-full max-w-md">
        <div className="mb-6 text-center">
          <Link to="/" className="inline-block">
            <Logo size="lg" showTagline />
          </Link>
        </div>

        <div className="card p-6 sm:p-8">
          <h1 className="text-2xl font-extrabold text-ink-main dark:text-white">
            Create Your Free Account
          </h1>
          <p className="mt-1 text-sm text-ink-secondary dark:text-slate-400">
            Start simplifying complex text and PDFs in seconds.
          </p>

          {!isConfigured && !needsVerification && (
            <div className="mt-4 rounded-xl border border-brand-primary/25 bg-brand-light/60 p-3.5 text-xs dark:bg-brand-primary/15">
              <p className="font-semibold text-brand-primary dark:text-brand-blue">
                Want to explore immediately without signing up?
              </p>
              <button
                type="button"
                onClick={() => {
                  enterDemoMode();
                  navigate('/app', { replace: true });
                }}
                className="btn-secondary mt-2 w-full py-2 text-xs"
              >
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                Launch Instant Demo Workspace
              </button>
            </div>
          )}

          {needsVerification ? (
            <div className="mt-6 rounded-2xl border border-status-success/30 bg-emerald-50 p-5 text-emerald-950 dark:bg-emerald-950/30 dark:text-emerald-200">
              <div className="flex items-center gap-2 font-bold">
                <CheckCircle2 className="h-5 w-5 text-status-success" aria-hidden="true" />
                Verify Your Email Address
              </div>
              <p className="mt-2 text-sm">
                We sent a verification link to <strong>{email}</strong>. Click the link in your inbox,
                then sign in to open your SimplifyMe workspace.
              </p>
              <Link to="/login" className="btn-primary mt-4 w-full">
                Go to Sign In
              </Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
              {error && (
                <div role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800 dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-200">
                  {error}
                </div>
              )}

              <div>
                <label htmlFor="signup-name" className="mb-1.5 block text-sm font-semibold">
                  Full Name
                </label>
                <input
                  id="signup-name"
                  type="text"
                  autoComplete="name"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="input-field"
                  placeholder="Alex Rivera"
                />
              </div>

              <div>
                <label htmlFor="signup-email" className="mb-1.5 block text-sm font-semibold">
                  Email Address
                </label>
                <input
                  id="signup-email"
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="input-field"
                  placeholder="you@example.com"
                />
              </div>

              <div>
                <label htmlFor="signup-password" className="mb-1.5 block text-sm font-semibold">
                  Password (8+ characters)
                </label>
                <div className="relative">
                  <input
                    id="signup-password"
                    type={showPw ? 'text' : 'password'}
                    autoComplete="new-password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="input-field pr-11"
                    placeholder="At least 8 characters"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPw((v) => !v)}
                    aria-label={showPw ? 'Hide password' : 'Show password'}
                    className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg p-1 text-ink-secondary hover:text-ink-main"
                  >
                    {showPw ? <EyeOff className="h-4 w-4" aria-hidden="true" /> : <Eye className="h-4 w-4" aria-hidden="true" />}
                  </button>
                </div>
              </div>

              <div>
                <label htmlFor="signup-confirm" className="mb-1.5 block text-sm font-semibold">
                  Confirm Password
                </label>
                <input
                  id="signup-confirm"
                  type={showPw ? 'text' : 'password'}
                  autoComplete="new-password"
                  required
                  value={confirmPw}
                  onChange={(e) => setConfirmPw(e.target.value)}
                  className="input-field"
                  placeholder="Repeat your password"
                />
              </div>

              <button type="submit" disabled={submitting} className="btn-primary w-full py-3">
                <UserPlus className="h-4 w-4" aria-hidden="true" />
                {submitting ? 'Creating Account...' : 'Create Free Account'}
              </button>

              <p className="text-center text-xs text-ink-secondary dark:text-slate-400">
                By creating an account, you agree to our{' '}
                <Link to="/terms" className="underline hover:text-brand-primary">Terms</Link> and{' '}
                <Link to="/privacy" className="underline hover:text-brand-primary">Privacy Policy</Link>.
              </p>
            </form>
          )}

          <p className="mt-6 text-center text-sm text-ink-secondary dark:text-slate-400">
            Already have an account?{' '}
            <Link to="/login" className="font-semibold text-brand-primary hover:underline">
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}

