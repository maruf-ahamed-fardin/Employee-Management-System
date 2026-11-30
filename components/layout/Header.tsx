'use client';

import { useEffect } from 'react';
import { useUIStore } from '@/stores/ui.store';
import { useAuth } from '@/hooks/useAuth';
import { Breadcrumb } from './Breadcrumb';
import { Avatar } from '@/components/ui/avatar';
import { Dropdown, DropdownTrigger, DropdownMenu, DropdownItem } from '@/components/ui/dropdown';
import { Menu, Moon, Sun, LogOut, UserCircle, Shield } from 'lucide-react';
import Link from 'next/link';
import { NotificationBell } from '@/components/notifications/NotificationBell';
import { CommandSearch } from './CommandSearch';
import { HeaderPunchWidget } from '@/components/attendance/HeaderPunchWidget';

const iconButton =
  'inline-flex size-9 shrink-0 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring cursor-pointer';

export function Header() {
  const { setMobileMenuOpen, theme, toggleTheme, syncTheme } = useUIStore();
  useEffect(syncTheme, [syncTheme]);
  const { user, signOut } = useAuth();

  return (
    <header className="sticky top-0 z-20 flex h-16 w-full shrink-0 items-center justify-between gap-3 border-b border-border bg-card px-4 md:px-6">
      {/* Left: mobile menu & breadcrumb */}
      <div className="flex min-w-0 items-center gap-2">
        <button
          type="button"
          onClick={() => setMobileMenuOpen(true)}
          className={`md:hidden ${iconButton}`}
        >
          <Menu className="size-5" />
          <span className="sr-only">Open navigation</span>
        </button>
        <div className="hidden min-w-0 sm:block">
          <Breadcrumb />
        </div>
      </div>

      {/* Middle: search */}
      <div className="flex items-center">
        <CommandSearch />
      </div>

      {/* Right: actions & user menu */}
      <div className="flex items-center gap-1.5 sm:gap-2">
        <HeaderPunchWidget />

        <button
          type="button"
          onClick={toggleTheme}
          title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
          className={iconButton}
        >
          {theme === 'dark' ? <Sun className="size-4.5" /> : <Moon className="size-4.5" />}
          <span className="sr-only">Toggle theme</span>
        </button>

        <NotificationBell />

        <div className="mx-1 hidden h-6 w-px bg-border sm:block" />

        <Dropdown>
          <DropdownTrigger>
            <div className="flex items-center gap-2.5 rounded-md p-1 transition-colors hover:bg-muted lg:pr-2">
              <Avatar
                initials={user?.employeeName ? user.employeeName.slice(0, 2).toUpperCase() : 'AD'}
                size="sm"
                src={user?.photoUrl}
              />
              <div className="hidden text-left lg:block">
                <p className="max-w-40 truncate text-sm font-medium leading-tight text-foreground">
                  {user?.employeeName || user?.email || 'Super Admin'}
                </p>
                <p className="text-xs leading-tight text-muted-foreground capitalize">
                  {user?.role || 'admin'}
                </p>
              </div>
            </div>
          </DropdownTrigger>
          <DropdownMenu align="right" className="w-60">
            <div className="mb-1 border-b border-border px-3 pb-2.5 pt-1.5">
              <p className="truncate text-sm font-semibold text-foreground">
                {user?.employeeName || 'Super Admin'}
              </p>
              <p className="truncate text-xs text-muted-foreground">{user?.email || 'admin@selorax.test'}</p>
            </div>
            <DropdownItem className="rounded-sm">
              <Link href="/profile" className="flex size-full items-center gap-2">
                <UserCircle className="size-4 text-muted-foreground" />
                <span>My Profile</span>
              </Link>
            </DropdownItem>
            <DropdownItem className="rounded-sm">
              <Link href="/profile/security" className="flex size-full items-center gap-2">
                <Shield className="size-4 text-muted-foreground" />
                <span>Password & Sign-in</span>
              </Link>
            </DropdownItem>
            <DropdownItem onClick={signOut} destructive className="rounded-sm">
              <LogOut className="size-4" />
              <span>Sign out</span>
            </DropdownItem>
          </DropdownMenu>
        </Dropdown>
      </div>
    </header>
  );
}
