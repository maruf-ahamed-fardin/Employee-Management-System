'use client';

import { useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { AlertTriangle, RefreshCw, Home } from 'lucide-react';
import Link from 'next/link';

export default function DashboardError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="flex min-h-[400px] flex-col items-center justify-center gap-6 rounded-md border border-border bg-card p-6 text-center shadow-xs sm:p-8">
      <AlertTriangle className="size-8 text-rose-700 dark:text-rose-400" aria-hidden />
      <div>
        <h2 className="text-xl font-semibold tracking-tight text-foreground">Something went wrong</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          An unexpected error occurred. The issue has been logged.
        </p>
        {error.digest && (
          <p className="mt-2 font-mono text-xs text-muted-foreground">
            Reference: {error.digest}
          </p>
        )}
      </div>
      <div className="flex flex-wrap justify-center gap-3">
        <Button variant="outline" onClick={reset}>
          <RefreshCw className="size-4" aria-hidden />
          Try again
        </Button>
        <Button asChild>
          <Link href="/dashboard">
            <Home className="size-4" aria-hidden />
            Go to Dashboard
          </Link>
        </Button>
      </div>
    </div>
  );
}
