'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ChevronRight, Home } from 'lucide-react';

export function Breadcrumb() {
  const pathname = usePathname();
  const segments = pathname.split('/').filter(Boolean);

  if (segments.length === 0) return null;

  return (
    <nav aria-label="Breadcrumb" className="flex min-w-0 items-center gap-1.5 text-sm text-muted-foreground">
      <Link
        href="/dashboard"
        aria-label="Dashboard"
        className="flex items-center rounded-sm transition-colors hover:text-foreground"
      >
        <Home className="size-4" />
      </Link>
      {segments.map((segment, index) => {
        const href = `/${segments.slice(0, index + 1).join('/')}`;
        const isLast = index === segments.length - 1;
        const formatted = segment
          .replace(/-/g, ' ')
          .replace(/\b\w/g, (c) => c.toUpperCase());

        return (
          <div key={href} className="flex min-w-0 items-center gap-1.5">
            <ChevronRight className="size-3.5 text-muted-foreground/70" aria-hidden />
            {isLast ? (
              <span aria-current="page" className="truncate font-medium text-foreground">
                {formatted}
              </span>
            ) : (
              <Link href={href} className="truncate transition-colors hover:text-foreground">
                {formatted}
              </Link>
            )}
          </div>
        );
      })}
    </nav>
  );
}
