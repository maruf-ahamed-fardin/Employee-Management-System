'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { navigationConfig } from '@/config/navigation';
import { useUIStore } from '@/stores/ui.store';
import { useAuthStore } from '@/stores/auth.store';
import { cn } from '@/lib/utils/format';
import { ChevronLeft } from 'lucide-react';
import { SeloraLogo, SeloraIcon } from '@/components/brand/SeloraLogo';

export function Sidebar({ organizationName = 'SeloraX Enterprise' }: { organizationName?: string }) {
  const pathname = usePathname();
  const { sidebarCollapsed, toggleSidebar } = useUIStore();
  const { user } = useAuthStore();

  const userRole = user?.role || 'employee';

  return (
    <aside
      className={cn(
        'hidden md:flex flex-col border-r border-sidebar-border bg-sidebar text-sidebar-foreground transition-[width] duration-200 relative z-30',
        sidebarCollapsed ? 'w-20' : 'w-64'
      )}
    >
      {/* Edge collapse / expand toggle */}
      <button
        type="button"
        onClick={toggleSidebar}
        aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        className="absolute -right-3 top-5 z-40 flex size-6 items-center justify-center rounded-md border border-border bg-card text-muted-foreground shadow-xs hover:bg-muted hover:text-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring cursor-pointer"
      >
        <ChevronLeft
          className={cn('size-3.5 transition-transform duration-200', sidebarCollapsed && 'rotate-180')}
        />
      </button>

      {/* Brand */}
      <div
        className={cn(
          'flex h-16 shrink-0 items-center border-b border-sidebar-border',
          sidebarCollapsed ? 'justify-center px-2' : 'px-5'
        )}
      >
        <Link
          href="/dashboard"
          aria-label="SeloraX EMS home"
          className="flex items-center overflow-hidden rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          {sidebarCollapsed ? (
            <SeloraIcon size={28} />
          ) : (
            <SeloraLogo size="md" subtitle="EMS Enterprise" />
          )}
        </Link>
      </div>

      {/* Navigation grouped by section */}
      <nav aria-label="Main" className="flex-1 overflow-y-auto px-3 py-4 space-y-5 scrollbar-none">
        {(['Workspace', 'Finance & Operations', 'Organization', 'Administration'] as const).map((sectionName) => {
          const sectionItems = navigationConfig.filter(
            (item) => item.section === sectionName && (!item.roles || item.roles.includes(userRole))
          );

          if (sectionItems.length === 0) return null;

          return (
            <div key={sectionName} className="space-y-0.5">
              {!sidebarCollapsed ? (
                <div className="px-3 pb-1.5 text-xs font-medium text-muted-foreground">
                  {sectionName}
                </div>
              ) : (
                <div className="mx-2 mb-2 border-t border-sidebar-border" />
              )}

              {sectionItems.map((item) => {
                const isActive = pathname === item.href || (item.href !== '/dashboard' && pathname.startsWith(item.href));
                const Icon = item.icon;

                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    prefetch={true}
                    title={sidebarCollapsed ? item.title : undefined}
                    aria-label={sidebarCollapsed ? item.title : undefined}
                    aria-current={isActive ? 'page' : undefined}
                    className={cn(
                      'group relative flex h-9 items-center gap-3 rounded-sm text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                      sidebarCollapsed ? 'justify-center px-0' : 'px-3',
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
                        'size-4 shrink-0 transition-colors',
                        isActive
                          ? 'text-accent-foreground'
                          : 'text-muted-foreground group-hover:text-foreground'
                      )}
                    />
                    {!sidebarCollapsed && <span className="truncate">{item.title}</span>}
                    {!sidebarCollapsed && item.badge && (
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

      {/* Organization footer */}
      {!sidebarCollapsed && (
        <div className="shrink-0 border-t border-sidebar-border px-5 py-3">
          <p className="text-xs text-muted-foreground">Organization</p>
          <p className="truncate text-sm font-medium text-foreground">{organizationName}</p>
        </div>
      )}
    </aside>
  );
}
