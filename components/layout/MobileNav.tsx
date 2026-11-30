'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { navigationConfig } from '@/config/navigation';
import { useUIStore } from '@/stores/ui.store';
import { useAuthStore } from '@/stores/auth.store';
import { cn } from '@/lib/utils/format';
import { X } from 'lucide-react';
import { SeloraLogo } from '@/components/brand/SeloraLogo';

export function MobileNav() {
  const pathname = usePathname();
  const { mobileMenuOpen, setMobileMenuOpen } = useUIStore();
  const { user } = useAuthStore();

  if (!mobileMenuOpen) return null;

  const userRole = user?.role || 'employee';

  return (
    <div className="fixed inset-0 z-50 flex md:hidden" role="dialog" aria-modal="true" aria-label="Navigation">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/50 transition-opacity"
        onClick={() => setMobileMenuOpen(false)}
      />

      {/* Drawer */}
      <div className="dark sidebar-brand relative z-50 flex h-full w-72 max-w-[85vw] flex-col border-r border-sidebar-border bg-sidebar text-sidebar-foreground shadow-lg">
        <div className="flex h-16 shrink-0 items-center justify-between border-b border-sidebar-border pl-5 pr-3">
          <Link href="/dashboard" onClick={() => setMobileMenuOpen(false)} aria-label="SeloraX EMS home">
            <SeloraLogo size="sm" subtitle="EMS Enterprise" />
          </Link>
          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            aria-label="Close menu"
            className="inline-flex size-9 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring cursor-pointer"
          >
            <X className="size-5" />
          </button>
        </div>

        <nav aria-label="Main" className="flex-1 overflow-y-auto px-3 py-4 space-y-5 scrollbar-none">
          {(['Workspace', 'Finance & Operations', 'Organization', 'Administration'] as const).map((sectionName) => {
            const sectionItems = navigationConfig.filter(
              (item) => item.section === sectionName && (!item.roles || item.roles.includes(userRole))
            );

            if (sectionItems.length === 0) return null;

            return (
              <div key={sectionName} className="space-y-0.5">
                <div className="px-3 pb-1.5 text-xs font-medium text-muted-foreground">
                  {sectionName}
                </div>

                {sectionItems.map((item) => {
                  const isActive = pathname === item.href || (item.href !== '/dashboard' && pathname.startsWith(item.href));
                  const Icon = item.icon;

                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setMobileMenuOpen(false)}
                      aria-current={isActive ? 'page' : undefined}
                      className={cn(
                        'relative flex h-10 items-center gap-3 rounded-sm px-3 text-sm transition-colors',
                        isActive
                          ? 'bg-accent text-accent-foreground font-semibold'
                          : 'font-medium text-sidebar-foreground hover:bg-muted hover:text-foreground'
                      )}
                    >
                      {isActive && (
                        <span
                          aria-hidden
                          className="absolute left-0 top-2 bottom-2 w-[3px] rounded-r-sm bg-orange-500"
                        />
                      )}
                      <Icon
                        className={cn(
                          'size-4 shrink-0',
                          isActive ? 'text-accent-foreground' : 'text-muted-foreground'
                        )}
                      />
                      <span className="truncate">{item.title}</span>
                      {item.badge && (
                        <span className="ml-auto rounded-sm bg-orange-100 px-1.5 py-0.5 text-xs font-semibold leading-none text-orange-800 dark:bg-orange-500/15 dark:text-orange-300">
                          {item.badge}
                        </span>
                      )}
                    </Link>
                  );
                })}
              </div>
            );
          })}
        </nav>
      </div>
    </div>
  );
}
