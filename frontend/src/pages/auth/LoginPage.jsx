import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, LogIn, Sparkles } from 'lucide-react';
import Logo from '../../components/Logo';
import { useAuth } from '../../contexts/AuthContext';

export default function LoginPage() {
  const { signIn, isConfigured, enterDemoMode } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo = location.state?.from?.pathname || '/app';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleInstantDemo = () => {
    enterDemoMode();
    navigate(redirectTo, { replace: true });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!email.trim() || !email.includes('@')) {
      setError('Please enter a valid email address.');
      return;
    }
    if (!password) {
      setError('Please enter your password.');
      return;
    }

    setSubmitting(true);
    try {
      await signIn({ email: email.trim(), password });
      navigate(redirectTo, { replace: true });
    } catch (err) {
      const msg = err?.message || 'Unable to sign in. Please check your credentials.';
      if (msg.toLowerCase().includes('email not confirmed')) {
        setError('Please verify your email address using the link we sent you before signing in.');
      } else {
        setError(msg);
      }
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
          <h1 className="text-2xl font-extrabold text-ink-main dark:text-white">Welcome Back</h1>
          <p className="mt-1 text-sm text-ink-secondary dark:text-slate-400">
            Sign in to continue learning with SimplifyMe.
          </p>

          {!isConfigured && (
            <div className="mt-4 rounded-xl border border-brand-primary/25 bg-brand-light/60 p-3.5 text-xs text-ink-main dark:bg-brand-primary/15 dark:text-slate-200">
              <div className="flex items-center gap-2 font-bold text-brand-primary dark:text-brand-blue">
                <Sparkles className="h-4 w-4 shrink-0" aria-hidden="true" />
                Instant Browser Workspace Ready
              </div>
              <p className="mt-1 text-ink-secondary dark:text-slate-300">
                All 15 learning tools run directly in your browser. Sign in with a local account or jump straight in with Demo Mode.
              </p>
              <button
                type="button"
                onClick={handleInstantDemo}
                className="btn-primary mt-3 w-full py-2 text-xs"
              >
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                Continue Instantly in Demo Mode
              </button>
            </div>
          )}

          {error && (
            <div role="alert" className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800 dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-200">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
            <div>
              <label htmlFor="login-email" className="mb-1.5 block text-sm font-semibold">
                Email Address
              </label>
              <input
                id="login-email"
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
              <div className="mb-1.5 flex items-center justify-between">
                <label htmlFor="login-password" className="text-sm font-semibold">
                  Password
                </label>
                <Link to="/forgot-password" className="text-xs font-semibold text-brand-primary hover:underline">
                  Forgot password?
                </Link>
              </div>
              <div className="relative">
                <input
                  id="login-password"
                  type={showPw ? 'text' : 'password'}
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="input-field pr-11"
                  placeholder="Enter your password"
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

            <button type="submit" disabled={submitting} className="btn-primary w-full py-3">
              <LogIn className="h-4 w-4" aria-hidden="true" />
              {submitting ? 'Signing In...' : 'Sign In'}
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-ink-secondary dark:text-slate-400">
            New to SimplifyMe?{' '}
            <Link to="/signup" className="font-semibold text-brand-primary hover:underline">
              Create a free account
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
