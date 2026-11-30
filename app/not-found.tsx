import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { SeloraLogo } from '@/components/brand/SeloraLogo';

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-background p-6 text-center">
      <div className="mb-10">
        <SeloraLogo size="lg" subtitle="EMS Enterprise" />
      </div>
      <p className="text-sm font-semibold text-orange-700 dark:text-orange-400">404</p>
      <h2 className="mt-1 text-2xl font-semibold tracking-tight text-foreground">
        Page not found
      </h2>
      <p className="mt-2 max-w-sm text-sm text-muted-foreground">
        The employee, report or directory view you are looking for does not exist or has been removed.
      </p>
      <Button asChild className="mt-6">
        <Link href="/dashboard">Return to Dashboard</Link>
      </Button>
    </div>
  );
}
