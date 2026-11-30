'use client';

import React, { useEffect, useState } from 'react';
import { useAttendanceStore } from '@/stores/attendance.store';
import { Clock, LogIn, LogOut, CheckCircle2 } from 'lucide-react';
import { formatTime, formatDuration } from '@/lib/utils/date';
import Link from 'next/link';

export function HeaderPunchWidget() {
  const {
    attendance,
    isCheckedIn,
    isCheckedOut,
    isPunching,
    fetchToday,
    punch,
    hasLoaded,
  } = useAttendanceStore();

  const [elapsed, setElapsed] = useState<string>('');

  useEffect(() => {
    fetchToday();
  }, [fetchToday]);

  useEffect(() => {
    const handleBroadcast = (e: any) => {
      if (e?.detail?.attendance) {
        useAttendanceStore.getState().setAttendance(e.detail.attendance);
      } else {
        fetchToday();
      }
    };
    window.addEventListener('ems:attendance-changed', handleBroadcast);
    return () => window.removeEventListener('ems:attendance-changed', handleBroadcast);
  }, [fetchToday]);

  // Live stopwatch when checked in
  useEffect(() => {
    if (!isCheckedIn || !attendance?.firstInAt) {
      setElapsed('');
      return;
    }

    const start = new Date(attendance.firstInAt).getTime();
    const update = () => {
      const diffSecs = Math.max(0, Math.floor((Date.now() - start) / 1000));
      const h = Math.floor(diffSecs / 3600);
      const m = Math.floor((diffSecs % 3600) / 60);
      const s = diffSecs % 60;
      setElapsed(
        `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
      );
    };

    update();
    const interval = setInterval(update, 1000);
    return () => clearInterval(interval);
  }, [isCheckedIn, attendance?.firstInAt]);

  if (!hasLoaded) return null;

  if (isCheckedOut) {
    return (
      <Link
        href="/attendance"
        title="Shift completed for today"
        className="hidden sm:inline-flex items-center gap-1.5 h-8 px-2.5 rounded-sm border bg-card text-xs font-medium text-foreground hover:bg-muted transition-colors"
      >
        <CheckCircle2 className="size-3.5 text-emerald-600 dark:text-emerald-400" />
        <span>Completed ({formatDuration(attendance?.workedMinutes || 0)})</span>
      </Link>
    );
  }

  if (isCheckedIn) {
    return (
      <div className="hidden sm:inline-flex items-center gap-2 h-8 pl-2.5 pr-1 rounded-sm border bg-card text-xs">
        <span className="flex items-center gap-1.5 font-semibold tabular-nums text-foreground">
          <span aria-hidden className="size-2 rounded-full bg-emerald-500" />
          {elapsed || '00:00:00'}
        </span>
        <button
          onClick={() => punch('CHECK_OUT')}
          disabled={isPunching}
          className="flex items-center gap-1 h-6 px-2 rounded-sm bg-muted hover:bg-slate-200 dark:hover:bg-slate-700 text-foreground font-medium text-xs transition-colors cursor-pointer disabled:opacity-50"
          title="Click to Check Out"
        >
          <LogOut className={`size-3.5 ${isPunching ? 'animate-spin' : ''}`} />
          <span>{isPunching ? 'Checking out...' : 'Check Out'}</span>
        </button>
      </div>
    );
  }

  return (
    <button
      onClick={() => punch('CHECK_IN')}
      disabled={isPunching}
      className="hidden sm:inline-flex items-center gap-1.5 h-8 px-3 rounded-sm text-xs font-medium bg-primary text-primary-foreground hover:bg-indigo-900 dark:hover:bg-indigo-600 shadow-xs transition-colors cursor-pointer disabled:opacity-50"
      title="Click to Check In for your workday"
    >
      <Clock className={`size-3.5 ${isPunching ? 'animate-spin' : ''}`} />
      <span>{isPunching ? 'Checking in...' : 'Check In'}</span>
    </button>
  );
}
