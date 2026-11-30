'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { ArrowLeft, CheckCircle2 } from 'lucide-react';
import { toast } from 'sonner';
import { SeloraLogo } from '@/components/brand/SeloraLogo';
import { resetPassword, isFirebaseConfigured } from '@/lib/firebase/client';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      if (isFirebaseConfigured()) {
        await resetPassword(email.trim());
      }
      setSubmitted(true);
      toast.success('Reset link dispatched to your work email');
    } catch (err: any) {
      toast.error(err?.message || 'Failed to send password reset email');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-background px-4 py-10 sm:py-16">
      <div className="w-full max-w-[400px]">
        <div className="mb-8 flex justify-center">
          <Link href="/login" aria-label="Back to sign in" className="rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
            <SeloraLogo size="lg" subtitle="EMS Enterprise" />
          </Link>
        </div>

        <Card className="shadow-xs">
          <CardHeader className="p-5 sm:p-6 sm:pb-5">
            <CardTitle className="text-xl font-semibold tracking-tight text-foreground">
              Reset your password
            </CardTitle>
            <CardDescription>
              We’ll send password recovery instructions to your registered email
            </CardDescription>
          </CardHeader>
          <CardContent className="p-5 pt-0 sm:p-6 sm:pt-0">
            {submitted ? (
              <div className="space-y-3 py-4 text-center">
                <CheckCircle2 className="mx-auto size-8 text-emerald-700 dark:text-emerald-400" aria-hidden />
                <h3 className="text-base font-semibold text-foreground">Check your inbox</h3>
                <p className="mx-auto max-w-xs text-sm text-muted-foreground">
                  If an account matches <span className="font-medium text-foreground">{email}</span>, you will receive a link to choose a new password.
                </p>
                <div className="pt-3">
                  <Button asChild variant="outline">
                    <Link href="/login">Back to Login</Link>
                  </Button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-5">
                <div className="space-y-1.5">
                  <label htmlFor="reset-email" className="text-sm font-medium text-foreground">
                    Registered Work Email
                  </label>
                  <Input
                    id="reset-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    autoComplete="email"
                    placeholder="name@company.com"
                    className="h-10"
                  />
                </div>

                <Button type="submit" disabled={loading} className="h-10 w-full">
                  {loading ? 'Sending...' : 'Send reset instructions'}
                </Button>

                <div className="text-center">
                  <Link
                    href="/login"
                    className="inline-flex items-center gap-1.5 rounded-sm text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
                  >
                    <ArrowLeft className="size-4" aria-hidden />
                    Back to Sign In
                  </Link>
                </div>
              </form>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
