'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Home,
  Users,
  Receipt,
  Laptop,
  Contact,
} from 'lucide-react';
import { cn } from '@/lib/utils/format';

interface NavItem {
  label: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  isCenter?: boolean;
  colorName: string;
  activeGradient: string;
  inactiveIconColor: string;
  activeLabelColor: string;
  glowColor: string;
  softBg: string;
}

const BOTTOM_NAV_ITEMS: NavItem[] = [
  {
    label: 'Staff',
    href: '/employees',
    icon: Users,
    colorName: 'sky',
    activeGradient: 'bg-blue-500 text-white',
    inactiveIconColor: 'text-blue-500 dark:text-blue-400',
    activeLabelColor: 'text-blue-500 dark:text-blue-400 font-bold',
    glowColor: '',
    softBg: 'bg-blue-500/10 dark:bg-blue-500/15',
  },
  {
    label: 'Expenses',
    href: '/expenses',
    icon: Receipt,
    colorName: 'emerald',
    activeGradient: 'bg-emerald-500 text-white',
    inactiveIconColor: 'text-emerald-500 dark:text-emerald-400',
    activeLabelColor: 'text-emerald-500 dark:text-emerald-400 font-bold',
    glowColor: '',
    softBg: 'bg-emerald-500/10 dark:bg-emerald-500/15',
  },
  {
    label: 'Home',
    href: '/dashboard',
    icon: Home,
    isCenter: true,
    colorName: 'orange',
    activeGradient: 'bg-orange-500 text-white',
    inactiveIconColor: 'text-orange-500 dark:text-orange-400',
    activeLabelColor: 'text-orange-500 dark:text-orange-400 font-bold',
    glowColor: '',
    softBg: 'bg-orange-500/10 dark:bg-orange-500/15',
  },
  {
    label: 'Assets',
    href: '/assets',
    icon: Laptop,
    colorName: 'purple',
    activeGradient: 'bg-indigo-500 text-white',
    inactiveIconColor: 'text-indigo-500 dark:text-indigo-400',
    activeLabelColor: 'text-indigo-500 dark:text-indigo-400 font-bold',
    glowColor: '',
    softBg: 'bg-indigo-500/10 dark:bg-indigo-500/15',
  },
  {
    label: 'Cards',
    href: '/team-profile',
    icon: Contact,
    colorName: 'rose',
    activeGradient: 'bg-rose-500 text-white',
    inactiveIconColor: 'text-rose-500 dark:text-rose-400',
    activeLabelColor: 'text-rose-500 dark:text-rose-400 font-bold',
    glowColor: '',
    softBg: 'bg-rose-500/10 dark:bg-rose-500/15',
  },
];

export function MobileBottomNav() {
  const pathname = usePathname();

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-40 md:hidden bg-white/95 dark:bg-slate-950/95 backdrop-blur-2xl border-t border-slate-200/80 dark:border-slate-800/80 px-2 py-1 shadow-lg">
      <div className="flex items-center justify-around max-w-md mx-auto">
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
              className="flex flex-col items-center justify-center py-1 px-1.5 min-w-[56px] transition-all select-none group focus:outline-none"
            >
              {/* Colorful Icon Container (Balanced Size for all 5 buttons) */}
              <div
                className={cn(
                  'size-9 rounded-md flex items-center justify-center transition-all duration-300 relative',
                  isActive
                    ? cn(item.activeGradient, 'shadow-md', item.glowColor, 'scale-105')
                    : cn(
                        item.softBg,
                        item.inactiveIconColor,
                        'border border-transparent hover:border-current/20'
                      )
                )}
              >
                <Icon
                  className={cn(
                    'size-4.5 transition-transform duration-200',
                    isActive ? 'stroke-[2.4]' : 'stroke-[2]'
                  )}
                />

                {/* Tiny Active Pill Indicator */}
                {isActive && (
                  <span className="absolute -bottom-1 size-1 rounded-full bg-white dark:bg-slate-900" />
                )}
              </div>

              {/* Label */}
              <span
                className={cn(
                  'text-[11px] mt-1 font-semibold tracking-tight transition-colors',
                  isActive
                    ? item.activeLabelColor
                    : 'text-slate-500 dark:text-slate-400 group-hover:text-slate-800 dark:group-hover:text-slate-200'
                )}
              >
                {item.label}
              </span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
