'use client';

import React from 'react';
import { BalanceAdjustDialog } from './BalanceAdjustDialog';
import { cn } from '@/lib/utils/format';

export interface LeaveBalanceItem {
  id: string;
  leaveTypeName: string;
  allocated: number;
  used: number;
  pending?: number;
  available: number;
  carriedForward?: number;
}

interface Props {
  balances: LeaveBalanceItem[];
  canManage?: boolean;
  onRefresh?: () => void;
}

// A small identifying dot per leave category; the cards themselves stay neutral.
const LEAVE_DOTS: Record<string, string> = {
  'University Class': 'bg-blue-500',
  Exam: 'bg-indigo-500',
  'Casual Leave': 'bg-slate-400',
  'Annual Paid Leave': 'bg-amber-500',
  'Medical / Sick Leave': 'bg-emerald-500',
  'Parental Leave': 'bg-rose-500',
  Others: 'bg-slate-400',
};

export function LeaveBalanceCards({ balances, canManage = false, onRefresh }: Props) {
  if (balances.length === 0) {
    return (
      <div className="rounded-md border bg-card p-8 text-center text-sm text-muted-foreground">
        No leave quotas allocated for the current fiscal year.
      </div>
    );
  }

  // Calculate overall summary metrics
  const totalAvailable = balances.reduce((sum, b) => sum + Math.max(0, b.available), 0);
  const totalAllocated = balances.reduce((sum, b) => sum + b.allocated, 0);
  const totalUsed = balances.reduce((sum, b) => sum + b.used, 0);
  const totalPending = balances.reduce((sum, b) => sum + (b.pending || 0), 0);
  const overallUsedPct = Math.min(100, Math.round((totalUsed / Math.max(totalAllocated, 1)) * 100));

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {/* Overall entitlement summary */}
      <div className="rounded-md border bg-card p-4 sm:p-5 shadow-xs flex flex-col justify-between">
        <div>
          <div className="flex items-center justify-between gap-2">
            <span className="text-sm font-semibold text-foreground">Total quota balance</span>
            <span className="px-1.5 py-0.5 rounded-sm text-xs font-medium bg-muted text-muted-foreground">
              FY 2026
            </span>
          </div>

          <div className="mt-3 flex items-baseline gap-1.5">
            <span className="text-3xl font-bold tabular-nums tracking-tight text-foreground">
              {totalAvailable}
            </span>
            <span className="text-sm text-muted-foreground">total days left</span>
          </div>

          <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
            <div
              className="h-full rounded-full bg-primary transition-[width] duration-500"
              style={{ width: `${Math.max(overallUsedPct, 6)}%` }}
            />
          </div>
        </div>

        <div className="mt-4 pt-3 border-t flex items-center justify-between gap-2 text-xs text-muted-foreground tabular-nums">
          <span>Used: {totalUsed}d</span>
          {totalPending > 0 && (
            <span className="font-medium text-amber-700 dark:text-amber-300">Pending: {totalPending}d</span>
          )}
          <span className="font-medium text-foreground">Total: {totalAllocated}d</span>
        </div>
      </div>

      {/* Individual leave quotas */}
      {balances.map((b) => {
        const total = Math.max(b.allocated + (b.carriedForward || 0), 1);
        const usedPct = Math.min(100, Math.round((b.used / total) * 100));
        const pendingPct = Math.min(100 - usedPct, Math.round(((b.pending || 0) / total) * 100));
        const availableDays = Math.max(0, b.available);
        const dot = LEAVE_DOTS[b.leaveTypeName] || 'bg-slate-400';

        return (
          <div
            key={b.id}
            className="rounded-md border bg-card p-4 sm:p-5 shadow-xs flex flex-col justify-between"
          >
            <div>
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <span aria-hidden className={cn('size-2 rounded-full shrink-0', dot)} />
                  <span className="text-sm font-semibold text-foreground truncate">
                    {b.leaveTypeName}
                  </span>
                </div>

                {canManage && (
                  <BalanceAdjustDialog
                    balanceId={b.id}
                    leaveTypeName={b.leaveTypeName}
                    currentAllocated={b.allocated}
                    onSuccess={onRefresh}
                  />
                )}
              </div>

              <div className="mt-3 flex items-baseline gap-1.5">
                <span className="text-3xl font-bold tabular-nums tracking-tight text-foreground">
                  {availableDays}
                </span>
                <span className="text-sm text-muted-foreground">days left</span>
              </div>

              {/* Used + pending */}
              <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700 flex">
                <div
                  className="bg-primary transition-[width] duration-500"
                  style={{ width: `${usedPct}%` }}
                  title={`Used: ${b.used}d`}
                />
                <div
                  className="bg-amber-500 transition-[width] duration-500"
                  style={{ width: `${pendingPct}%` }}
                  title={`Pending: ${b.pending || 0}d`}
                />
              </div>
            </div>

            <div className="mt-4 pt-3 border-t flex items-center justify-between gap-2 text-xs text-muted-foreground tabular-nums">
              <span>Used: {b.used}d</span>
              {Boolean(b.pending) && (
                <span className="font-medium text-amber-700 dark:text-amber-300">
                  Pending: {b.pending}d
                </span>
              )}
              <span className="font-medium text-foreground">Total: {b.allocated}d</span>
            </div>
          </div>
        );
      })}
    </div>
  );
}
