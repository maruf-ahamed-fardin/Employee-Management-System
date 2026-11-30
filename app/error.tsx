'use client';

import { useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { AlertTriangle } from 'lucide-react';

export default function ErrorBoundary({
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
    <div className="flex min-h-screen flex-col items-center justify-center bg-background p-6 text-center">
      <AlertTriangle className="mb-4 size-8 text-rose-700 dark:text-rose-400" aria-hidden />
      <h2 className="text-xl font-semibold tracking-tight text-foreground">
        Something unexpected happened
      </h2>
      <p className="mt-1.5 max-w-sm text-sm text-muted-foreground">
        {error.message || 'An error occurred while loading this page'}
      </p>
      <Button onClick={() => reset()} className="mt-6">
        Try again
      </Button>
    </div>
  );
}
