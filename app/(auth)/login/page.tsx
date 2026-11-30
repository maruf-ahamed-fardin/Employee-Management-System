'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { CheckCircle2, ShieldAlert } from 'lucide-react';
import { toast } from 'sonner';
import { SeloraLogo } from '@/components/brand/SeloraLogo';
import {
  isFirebaseConfigured,
  signInWithGoogle,
  signInWithEmail,
  signUpWithEmail,
  resendVerificationEmail,
} from '@/lib/firebase/client';

export default function LoginPage() {
  const router = useRouter();
  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [needsVerification, setNeedsVerification] = useState(false);
  const [verificationSent, setVerificationSent] = useState(false);
  const [hasFirebaseConfig, setHasFirebaseConfig] = useState(true);

  useEffect(() => {
    setHasFirebaseConfig(isFirebaseConfigured());
  }, []);

  const authenticateWithBackend = async (idToken: string) => {
    const res = await fetch('/api/auth/firebase', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ idToken }),
    });

    let data: any = {};
    const text = await res.text();
    try {
      data = JSON.parse(text);
    } catch {
      data = { success: false, error: res.statusText || 'Server error verifying authentication' };
    }
    return { ok: res.ok, status: res.status, data };
  };

  const handleGoogleSignIn = async () => {
    if (!hasFirebaseConfig) {
      toast.error('Firebase configuration is missing in .env');
      return;
    }

    setGoogleLoading(true);
    try {
      const { idToken } = await signInWithGoogle();
      const result = await authenticateWithBackend(idToken);

      if (result.ok && result.data.success) {
        toast.success(result.data.message || 'Signed in with Google!');
        window.location.href = '/dashboard';
      } else {
        toast.error(result.data.error || 'Google sign-in verification failed');
      }
    } catch (err: any) {
      if (err?.code !== 'auth/popup-closed-by-user') {
        toast.error(err?.message || 'Google sign-in failed');
      }
    } finally {
      setGoogleLoading(false);
    }
  };

  const handleEmailAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setNeedsVerification(false);
    setVerificationSent(false);

    try {
      if (!hasFirebaseConfig) {
        // Fallback to legacy mock login if Firebase is not yet configured
        const res = await fetch('/api/auth/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email, password }),
        });
        const data = await res.json();
        if (data.success) {
          toast.success('Signed in successfully (demo mode)!');
          router.push('/dashboard');
          router.refresh();
        } else {
          toast.error(data.error || 'Invalid credentials');
        }
        return;
      }

      if (mode === 'signup') {
        if (password.length < 6) {
          toast.error('Password must be at least 6 characters');
          return;
        }
        if (password !== confirmPassword) {
          toast.error('Passwords do not match');
          return;
        }

        // Firebase create account + sends verification email
        await signUpWithEmail(email.trim(), password);
        setNeedsVerification(true);
        setVerificationSent(true);
        toast.success('Account created! A verification link was sent to your email.');
      } else {
        // Sign in mode
        const { user, idToken } = await signInWithEmail(email.trim(), password);

        // Check if user has verified email
        if (!user.emailVerified) {
          setNeedsVerification(true);
          toast.error('Please verify your email address before signing in.');
          return;
        }

        const result = await authenticateWithBackend(idToken);

        if (result.ok && result.data.success) {
          toast.success('Signed in successfully!');
          window.location.href = '/dashboard';
        } else if (result.status === 403 && result.data.emailVerified === false) {
          setNeedsVerification(true);
          toast.error(result.data.error || 'Please verify your email address.');
        } else {
          toast.error(result.data.error || 'Authentication failed');
        }
      }
    } catch (err: any) {
      if (err?.code === 'auth/email-already-in-use') {
        toast.error('An account with this email already exists. Please sign in instead.');
      } else if (err?.code === 'auth/invalid-credential' || err?.code === 'auth/user-not-found' || err?.code === 'auth/wrong-password') {
        toast.error('Invalid email or password');
      } else if (err?.code === 'auth/weak-password') {
        toast.error('Password should be at least 6 characters');
      } else {
        toast.error(err?.message || 'Authentication error');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleResendVerification = async () => {
    try {
      await resendVerificationEmail();
      setVerificationSent(true);
      toast.success('Verification email sent! Please check your inbox.');
    } catch (err: any) {
      toast.error(err?.message || 'Could not resend verification email');
    }
  };

  const fillDemo = async (demoEmail: string) => {
    setEmail(demoEmail);
    setPassword('Demo@123456');

    // Direct legacy demo login for rapid testing
    setLoading(true);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: demoEmail, password: 'Demo@123456' }),
      });
      const data = await res.json();
      if (data.success) {
        toast.success(`Logged in as ${data.data.user.role}`);
        router.push('/dashboard');
        router.refresh();
      } else {
        toast.error(data.error || 'Demo login failed');
      }
    } catch {
      toast.error('Demo login request failed');
    } finally {
      setLoading(false);
    }
  };


  const demoAccounts = [
    { email: 'superadmin@selorax.test', name: 'Super Admin', desc: 'Full system control' },
    { email: 'hr@selorax.test', name: 'HR Admin', desc: 'Staff & payroll' },
    { email: 'manager@selorax.test', name: 'Manager', desc: 'Team approvals' },
    { email: 'employee@selorax.test', name: 'Employee', desc: 'Self service & card' },
  ];

  const tabClass = (active: boolean) =>
    `h-8 rounded-sm text-sm transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
      active
        ? 'bg-card font-semibold text-foreground shadow-xs dark:bg-slate-700'
        : 'font-medium text-muted-foreground hover:text-foreground'
    }`;

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-background px-4 py-10 sm:py-16">
      <div className="w-full max-w-[400px]">
        {/* Brand */}
        <div className="mb-8 flex flex-col items-center text-center">
          <SeloraLogo size="lg" subtitle="EMS Enterprise" />
          <p className="mt-4 text-sm text-muted-foreground">
            Enterprise Workforce & Employee Management
          </p>
        </div>

        {/* Warning if Firebase env is missing */}
        {!hasFirebaseConfig && (
          <div
            role="alert"
            className="mb-4 flex items-start gap-2.5 rounded-md border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200"
          >
            <ShieldAlert className="mt-0.5 size-4 shrink-0 text-amber-700 dark:text-amber-400" aria-hidden />
            <div>
              <p className="font-semibold">Firebase config missing</p>
              <p className="mt-0.5 text-xs leading-relaxed">
                Add your Firebase API keys to{' '}
                <code className="rounded-sm bg-amber-100 px-1 py-0.5 font-mono dark:bg-amber-500/20">.env</code>{' '}
                to activate Google & Email verification sign-in.
              </p>
            </div>
          </div>
        )}

        <Card className="shadow-xs">
          <CardHeader className="space-y-4 p-5 sm:p-6 sm:pb-5">
            {/* Mode toggle */}
            <div
              role="tablist"
              aria-label="Authentication mode"
              className="grid grid-cols-2 gap-1 rounded-md border border-border bg-muted p-1"
            >
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'signin'}
                onClick={() => {
                  setMode('signin');
                  setNeedsVerification(false);
                }}
                className={tabClass(mode === 'signin')}
              >
                Sign In
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'signup'}
                onClick={() => {
                  setMode('signup');
                  setNeedsVerification(false);
                }}
                className={tabClass(mode === 'signup')}
              >
                Create Account
              </button>
            </div>

            <div className="space-y-1">
              <CardTitle className="text-xl font-semibold tracking-tight text-foreground">
                {mode === 'signin' ? 'Welcome back' : 'Create an employee account'}
              </CardTitle>
              <CardDescription>
                {mode === 'signin'
                  ? 'Sign in using your Google account or work email'
                  : 'Registration creates a verified Employee account'}
              </CardDescription>
            </div>
          </CardHeader>

          <CardContent className="space-y-5 p-5 pt-0 sm:p-6 sm:pt-0">
            {/* Verification notice */}
            {needsVerification && (
              <div className="space-y-3 rounded-md border border-blue-200 bg-blue-50 p-3 text-sm text-blue-900 dark:border-blue-500/30 dark:bg-blue-500/10 dark:text-blue-100">
                <div className="flex items-start gap-2.5">
                  <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-blue-700 dark:text-blue-300" aria-hidden />
                  <div>
                    <p className="font-semibold">Verify your email address</p>
                    <p className="mt-0.5 text-xs leading-relaxed">
                      We sent a verification link to <span className="font-semibold">{email}</span>. Click the link in your email, then return here to sign in.
                    </p>
                  </div>
                </div>
                <div className="flex items-center justify-between pl-6.5">
                  <Button type="button" variant="outline" size="sm" onClick={handleResendVerification}>
                    Resend link
                  </Button>
                  {verificationSent && (
                    <span className="text-xs font-medium text-blue-800 dark:text-blue-200">
                      Link sent!
                    </span>
                  )}
                </div>
              </div>
            )}

            {/* Google sign in */}
            <Button
              type="button"
              variant="outline"
              onClick={handleGoogleSignIn}
              disabled={loading || googleLoading || !hasFirebaseConfig}
              className="h-10 w-full gap-2.5"
            >
              <svg className="size-4" viewBox="0 0 24 24" aria-hidden>
                <path
                  d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                  fill="#4285F4"
                />
                <path
                  d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                  fill="#34A853"
                />
                <path
                  d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                  fill="#FBBC05"
                />
                <path
                  d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                  fill="#EA4335"
                />
              </svg>
              <span>
                {googleLoading
                  ? 'Connecting to Google...'
                  : mode === 'signup'
                  ? 'Sign up with Google'
                  : 'Continue with Google'}
              </span>
            </Button>

            <div className="relative flex items-center justify-center">
              <div className="absolute inset-0 flex items-center" aria-hidden>
                <span className="w-full border-t border-border" />
              </div>
              <span className="relative bg-card px-3 text-xs text-muted-foreground">
                Or with work email
              </span>
            </div>

            {/* Email + password form */}
            <form onSubmit={handleEmailAuth} className="space-y-4">
              <div className="space-y-1.5">
                <label htmlFor="login-email" className="text-sm font-medium text-foreground">
                  Work Email
                </label>
                <Input
                  id="login-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  autoComplete="email"
                  placeholder="name@company.com"
                  className="h-10"
                />
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label htmlFor="login-password" className="text-sm font-medium text-foreground">
                    Password
                  </label>
                  {mode === 'signin' && (
                    <Link
                      href="/forgot-password"
                      className="rounded-sm text-sm font-medium text-indigo-700 underline-offset-4 transition-colors hover:underline dark:text-indigo-300"
                    >
                      Forgot password?
                    </Link>
                  )}
                </div>
                <Input
                  id="login-password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
                  placeholder="••••••••"
                  className="h-10"
                  minLength={6}
                />
              </div>

              {mode === 'signup' && (
                <div className="space-y-1.5">
                  <label htmlFor="login-confirm-password" className="text-sm font-medium text-foreground">
                    Confirm Password
                  </label>
                  <Input
                    id="login-confirm-password"
                    type="password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    required
                    autoComplete="new-password"
                    placeholder="••••••••"
                    className="h-10"
                    minLength={6}
                  />
                  <p className="pt-1.5 text-xs leading-relaxed text-muted-foreground">
                    Self-service registration assigns the standard{' '}
                    <span className="font-semibold text-foreground">Employee</span> role. Elevated permissions require an administrator.
                  </p>
                </div>
              )}

              <Button type="submit" disabled={loading || googleLoading} className="h-10 w-full">
                {loading
                  ? 'Processing...'
                  : mode === 'signup'
                  ? 'Create Employee Account'
                  : 'Sign in to EMS'}
              </Button>
            </form>

            {/* Quick demo logins for testing */}
            <div className="border-t border-border pt-5">
              <p className="mb-2.5 text-xs font-medium text-muted-foreground">Quick demo accounts</p>
              <div className="grid grid-cols-2 gap-2">
                {demoAccounts.map((account) => (
                  <button
                    key={account.email}
                    type="button"
                    onClick={() => fillDemo(account.email)}
                    className="rounded-sm border border-border bg-card px-3 py-2.5 text-left transition-colors hover:border-input hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring cursor-pointer"
                  >
                    <p className="text-sm font-medium text-foreground">{account.name}</p>
                    <p className="text-xs text-muted-foreground">{account.desc}</p>
                  </button>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
