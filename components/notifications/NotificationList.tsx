'use client';

import React from 'react';
import Link from 'next/link';
import { Bell, CheckCircle2, AlertTriangle, Info } from 'lucide-react';
import { cn } from '@/lib/utils/format';

export interface NotificationItem {
  id: string;
  title: string;
  body: string;
  type: string;
  isRead: boolean;
  link?: string | null;
  entityType?: string | null;
  createdAt: string;
}

function timeAgo(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diff / (1000 * 60));
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
}

export function NotificationList({
  items,
  compact = false,
  onItemClick,
}: {
  items: NotificationItem[];
  compact?: boolean;
  onItemClick?: () => void;
}) {
  if (items.length === 0) {
    return (
      <div className={cn('text-center text-sm text-muted-foreground', compact ? 'p-8' : 'p-12')}>
        <Bell className="mx-auto mb-3 size-6 text-muted-foreground" aria-hidden />
        <p className="font-medium text-foreground">You&apos;re all caught up</p>
        <p className="mt-0.5 text-sm">No notifications to display right now.</p>
      </div>
    );
  }

  const getTypeIcon = (type: string) => {
    switch (type.toUpperCase()) {
      case 'SUCCESS':
        return <CheckCircle2 className="size-4 text-emerald-700 dark:text-emerald-400" aria-hidden />;
      case 'WARNING':
      case 'ALERT':
        return <AlertTriangle className="size-4 text-amber-700 dark:text-amber-400" aria-hidden />;
      case 'INFO':
      default:
        return <Info className="size-4 text-blue-700 dark:text-blue-400" aria-hidden />;
    }
  };

  return (
    <ul className="divide-y divide-border">
      {items.map((item) => {
        const content = (
          <div
            className={cn(
              'flex items-start gap-3 transition-colors',
              compact ? 'px-4 py-3' : 'px-4 py-3.5 sm:px-5 sm:py-4',
              !item.isRead && 'bg-accent',
              item.link && 'group-hover:bg-muted'
            )}
          >
            <div className="mt-0.5 shrink-0">{getTypeIcon(item.type)}</div>

            <div className="min-w-0 flex-1">
              <div className="flex items-baseline justify-between gap-3">
                <p
                  className={cn(
                    'truncate text-sm text-foreground',
                    item.isRead ? 'font-medium' : 'font-semibold'
                  )}
                >
                  {item.title}
                </p>
                <span className="shrink-0 text-xs text-muted-foreground tabular-nums">
                  {timeAgo(item.createdAt)}
                </span>
              </div>

              <p
                className={cn(
                  'mt-0.5 line-clamp-2 leading-relaxed text-muted-foreground',
                  compact ? 'text-xs' : 'text-sm'
                )}
              >
                {item.body}
              </p>

              {item.link && (
                <span className="mt-1.5 inline-block text-xs font-medium text-indigo-700 group-hover:underline dark:text-indigo-300">
                  View details
                </span>
              )}
            </div>

            {!item.isRead && (
              <span className="mt-1.5 size-2 shrink-0 rounded-full bg-orange-500" title="Unread notification">
                <span className="sr-only">Unread</span>
              </span>
            )}
          </div>
        );

        return (
          <li key={item.id} onClick={onItemClick}>
            {item.link ? (
              <Link
                href={item.link}
                className="group block focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
              >
                {content}
              </Link>
            ) : (
              content
            )}
          </li>
        );
      })}
    </ul>
  );
}
