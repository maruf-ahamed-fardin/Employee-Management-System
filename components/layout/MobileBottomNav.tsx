'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Home, Users, Receipt, Laptop, Contact } from 'lucide-react';
import { cn } from '@/lib/utils/format';

interface NavItem {
  label: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
}

const BOTTOM_NAV_ITEMS: NavItem[] = [
  { label: 'Staff', href: '/employees', icon: Users },
  { label: 'Expenses', href: '/expenses', icon: Receipt },
  { label: 'Home', href: '/dashboard', icon: Home },
  { label: 'Assets', href: '/assets', icon: Laptop },
  { label: 'Cards', href: '/team-profile', icon: Contact },
];

export function MobileBottomNav() {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Quick navigation"
      className="fixed bottom-0 left-0 right-0 z-40 border-t border-border bg-card pb-[env(safe-area-inset-bottom)] md:hidden"
    >
      <div className="mx-auto flex max-w-md items-stretch justify-around">
        {BOTTOM_NAV_ITEMS.map((item) => {
          const isActive =
            pathname === item.href ||
            (item.href !== '/dashboard' && pathname.startsWith(item.href));
          const Icon = item.icon;

          return (
            <Link
              key={item.href}
              href={item.href}
              prefetch={true}
              aria-current={isActive ? 'page' : undefined}
              className={cn(
                'relative flex min-h-14 min-w-[56px] flex-1 select-none flex-col items-center justify-center gap-1 px-1 py-2 transition-colors focus-visible:outline-none focus-visible:bg-muted',
                isActive
                  ? 'text-indigo-800 dark:text-indigo-200'
                  : 'text-muted-foreground hover:text-foreground'
              )}
            >
              {isActive && (
                <span aria-hidden className="absolute inset-x-4 top-0 h-0.5 rounded-b-sm bg-orange-500" />
              )}
              <Icon className="size-5" />
              <span className={cn('text-xs leading-none', isActive ? 'font-semibold' : 'font-medium')}>
                {item.label}
              </span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
