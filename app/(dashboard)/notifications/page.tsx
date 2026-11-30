import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { getSession } from '@/lib/auth/session';
import { prisma } from '@/lib/prisma';
import { NotificationList } from '@/components/notifications/NotificationList';
import { MarkAllReadButton } from '@/components/notifications/MarkAllReadButton';

export const metadata: Metadata = {
  title: 'Notifications - SeloraX EMS',
  description: 'View updates, approval alerts, system notices, and requests that need your attention.',
};

export default async function NotificationsPage({
  searchParams,
}: {
  searchParams: Promise<{ unread?: string }>;
}) {
  const session = await getSession();
  if (!session) redirect('/login');

  const { unread } = await searchParams;
  const isUnreadOnly = unread === 'true';

  // Notifications are personal: only ever the signed-in user's own
  const where: any = { userId: session.id };
  if (isUnreadOnly) {
    where.isRead = false;
  }

  const [items, unreadCount] = await Promise.all([
    prisma.notification.findMany({
      where,
      take: 40,
      orderBy: { createdAt: 'desc' },
    }),
    prisma.notification.count({
      where: { userId: session.id, isRead: false },
    }),
  ]);

  const formattedItems = items.map((n) => ({
    id: n.id,
    title: n.title,
    body: n.body,
    type: n.type,
    isRead: n.isRead,
    link: n.link,
    entityType: n.entityType,
    createdAt: n.createdAt.toISOString(),
  }));

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-foreground sm:text-2xl">
            Notifications
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {unreadCount > 0
              ? `${unreadCount} unread notices requiring your attention.`
              : 'You are all caught up.'}
          </p>
        </div>

        {unreadCount > 0 && <MarkAllReadButton />}
      </div>

      {/* Tabs */}
      <nav aria-label="Views" className="flex items-center gap-6 border-b border-border">
        <Link
          href="/notifications"
          aria-current={!isUnreadOnly ? 'page' : undefined}
          className={`-mb-px inline-flex h-10 items-center border-b-2 text-sm transition-colors ${
            !isUnreadOnly
              ? 'border-orange-500 font-semibold text-foreground'
              : 'border-transparent font-medium text-muted-foreground hover:border-input hover:text-foreground'
          }`}
        >
          All notifications
        </Link>
        <Link
          href="/notifications?unread=true"
          aria-current={isUnreadOnly ? 'page' : undefined}
          className={`-mb-px inline-flex h-10 items-center gap-2 border-b-2 text-sm transition-colors ${
            isUnreadOnly
              ? 'border-orange-500 font-semibold text-foreground'
              : 'border-transparent font-medium text-muted-foreground hover:border-input hover:text-foreground'
          }`}
        >
          <span>Unread</span>
          {unreadCount > 0 && (
            <span className="rounded-sm bg-orange-100 px-1.5 py-0.5 text-xs font-semibold leading-none text-orange-800 dark:bg-orange-500/15 dark:text-orange-300">
              {unreadCount}
            </span>
          )}
        </Link>
      </nav>

      {/* List Container */}
      <section className="overflow-hidden rounded-none border-y border-border bg-card shadow-xs -mx-4 sm:mx-0 sm:rounded-md sm:border-x">
        <NotificationList items={formattedItems} />
      </section>
    </div>
  );
}
