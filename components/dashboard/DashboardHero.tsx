'use client';

import React, { useState, useEffect } from 'react';
import { useAuth } from '@/hooks/useAuth';
import {
  Clock,
  LogIn,
  LogOut,
  RotateCcw,
  CalendarPlus,
  Receipt,
  CheckSquare,
  CreditCard,
  CheckCircle2,
  ChevronRight,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { LeaveRequestModal } from '@/components/leave/LeaveRequestModal';
import { SubmitExpenseModal } from '@/components/expenses/SubmitExpenseModal';
import { AssignTaskModal } from '@/components/employees/AssignTaskModal';
import { useAttendanceStore } from '@/stores/attendance.store';
import { formatTime, formatDuration } from '@/lib/utils/date';
import { toast } from 'sonner';
import Link from 'next/link';
import { confirmDialog } from '@/components/ui/confirm';

export function DashboardHero({
  leaveTypes = [],
  employees = [],
}: {
  leaveTypes?: any[];
  employees?: any[];
}) {
  const { user } = useAuth();
  const [timeStr, setTimeStr] = useState<string>('');
  const [dateStr, setDateStr] = useState<string>('');
  const [greeting, setGreeting] = useState<string>('Good Day');

  // Modals state
  const [leaveModalOpen, setLeaveModalOpen] = useState(false);
  const [expenseModalOpen, setExpenseModalOpen] = useState(false);
  const [taskModalOpen, setTaskModalOpen] = useState(false);

  // Global synchronized attendance state
  const {
    attendance,
    isCheckedIn,
    isCheckedOut,
    isPunching,
    fetchToday,
    punch,
    resumeShift,
  } = useAttendanceStore();

  const [elapsed, setElapsed] = useState<string>('');

  // Fetch initial attendance on mount
  useEffect(() => {
    fetchToday();
  }, [fetchToday]);

  // Listen to broadcast events from LivePunchTerminal or Header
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

  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      const hours = now.getHours();

      if (hours < 12) setGreeting('Good morning');
      else if (hours < 17) setGreeting('Good afternoon');
      else setGreeting('Good evening');

      setTimeStr(
        now.toLocaleTimeString('en-US', {
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
          hour12: true,
        })
      );

      setDateStr(
        now.toLocaleDateString('en-US', {
          weekday: 'long',
          day: 'numeric',
          month: 'short',
          year: 'numeric',
        })
      );
    };

    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, []);

  const handlePunchAction = async () => {
    if (isCheckedIn) {
      const confirmed = await confirmDialog({
        title: 'Check out for today?',
        description: 'This ends your workday and stops the timer. You can resume the shift if you check out by mistake.',
        confirmLabel: 'Check Out',
        cancelLabel: 'Keep Working',
        tone: 'warning',
      });
      if (!confirmed) return;
    }
    const action = isCheckedIn ? 'CHECK_OUT' : 'CHECK_IN';
    await punch(action);
  };

  const displayName = user?.employeeName || user?.email?.split('@')[0] || 'Team Member';

  return (
    <div className="rounded-md border bg-card text-card-foreground p-4 sm:p-6 shadow-xs">
      <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
        {/* Left: Personalized Greeting & Live Clock */}
        <div className="space-y-2 min-w-0">
          {/* Status Row */}
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs">
            <span className="inline-flex items-center gap-1.5 font-medium text-emerald-700 dark:text-emerald-400">
              <span className="size-2 rounded-full bg-emerald-500" />
              Dhaka HQ Operational
            </span>
            <span className="font-mono font-medium tabular-nums text-foreground">
              {timeStr || '16:30:00 PM'}
            </span>
            <span className="text-muted-foreground hidden sm:inline">{dateStr}</span>
          </div>

          {/* Heading */}
          <h1 className="text-xl sm:text-2xl font-semibold tracking-tight text-foreground">
            {greeting}, {displayName}
          </h1>

          <p className="text-sm text-muted-foreground max-w-xl">
            Track team workloads, approve requests, and monitor presence in real time.
          </p>
        </div>

        {/* Right: Presence Station & Quick Action Dock */}
        <div className="w-full lg:w-auto flex flex-col items-stretch lg:items-end gap-3">
          {/* Workday Presence Panel */}
          <div className="w-full sm:w-[430px] rounded-md border bg-muted/50 p-4">
            <div className="flex items-center justify-between gap-2 mb-3">
              <div className="flex items-center gap-2">
                <span
                  className={`inline-flex rounded-full size-2 ${
                    isCheckedIn
                      ? 'bg-emerald-500'
                      : isCheckedOut
                      ? 'bg-slate-400'
                      : 'bg-amber-500'
                  }`}
                />
                <span className="text-sm font-semibold text-foreground">
                  {isCheckedIn
                    ? 'Active workday'
                    : isCheckedOut
                    ? 'Workday finished'
                    : 'Awaiting check-in'}
                </span>
              </div>

              {/* Status / Stopwatch */}
              {isCheckedIn ? (
                <span className="font-mono font-semibold tabular-nums text-sm text-emerald-700 dark:text-emerald-400">
                  {elapsed || '00:00:00'}
                </span>
              ) : isCheckedOut ? (
                <span className="text-xs font-semibold font-mono text-emerald-700 dark:text-emerald-400">
                  {formatDuration(attendance?.workedMinutes || 0)} Worked
                </span>
              ) : (
                <span className="text-xs text-muted-foreground font-mono">
                  Shift: 09:00 – 17:00
                </span>
              )}
            </div>

            {/* Main Action Button */}
            <div>
              {isCheckedOut ? (
                <div className="flex flex-wrap items-center justify-between gap-3 px-3 py-2.5 rounded-md border border-emerald-200 bg-card dark:border-emerald-500/30 text-sm">
                  <span className="flex items-center gap-2 font-medium text-emerald-700 dark:text-emerald-400 whitespace-nowrap">
                    <CheckCircle2 className="size-4 shrink-0" />
                    Shift completed today
                  </span>
                  <div className="flex items-center gap-3 shrink-0">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => resumeShift()}
                      disabled={isPunching}
                      title="Accidentally checked out? Click to resume shift"
                    >
                      <RotateCcw className={`size-3.5 ${isPunching ? 'animate-spin' : ''}`} />
                      <span>{isPunching ? 'Resuming...' : 'Resume Shift'}</span>
                    </Button>
                    <Link
                      href="/attendance"
                      className="text-xs font-medium text-foreground underline underline-offset-4 hover:text-primary dark:hover:text-indigo-300 whitespace-nowrap transition-colors"
                    >
                      Logs
                    </Link>
                  </div>
                </div>
              ) : (
                <Button
                  onClick={handlePunchAction}
                  disabled={isPunching}
                  size="lg"
                  variant={isCheckedIn ? 'outline' : 'default'}
                  className="w-full"
                >
                  {isPunching ? (
                    <>
                      <Clock className="size-4 animate-spin" />
                      <span>Recording...</span>
                    </>
                  ) : isCheckedIn ? (
                    <>
                      <LogOut className="size-4" />
                      <span>Check Out (End Workday)</span>
                    </>
                  ) : (
                    <>
                      <LogIn className="size-4" />
                      <span>Check In Now</span>
                      <span className="text-xs font-medium px-1.5 py-0.5 rounded-sm bg-white/15 text-primary-foreground">
                        Day Shift
                      </span>
                    </>
                  )}
                </Button>
              )}
            </div>

            {/* Bottom info & link */}
            <div className="mt-3 flex items-center justify-between gap-2 text-xs text-muted-foreground">
              <span>
                {isCheckedIn
                  ? `Checked in at ${formatTime(attendance?.firstInAt)}`
                  : isCheckedOut
                  ? `Checked out at ${formatTime(attendance?.lastOutAt)}`
                  : 'HQ Biometric & Web Punch'}
              </span>
              <Link
                href="/attendance"
                className="font-medium text-foreground hover:text-primary dark:hover:text-indigo-300 transition-colors flex items-center gap-0.5"
              >
                <span>Terminal</span>
                <ChevronRight className="size-3.5" />
              </Link>
            </div>
          </div>

          {/* Quick Action Shortcuts */}
          <div className="grid grid-cols-2 sm:flex sm:flex-nowrap items-center gap-2 w-full sm:w-auto">
            <Button variant="outline" size="sm" className="h-9" onClick={() => setLeaveModalOpen(true)}>
              <CalendarPlus className="size-4 text-muted-foreground" />
              <span>Apply Leave</span>
            </Button>

            <Button variant="outline" size="sm" className="h-9" onClick={() => setExpenseModalOpen(true)}>
              <Receipt className="size-4 text-muted-foreground" />
              <span>Claim Expense</span>
            </Button>

            <Button variant="outline" size="sm" className="h-9" onClick={() => setTaskModalOpen(true)}>
              <CheckSquare className="size-4 text-muted-foreground" />
              <span>Assign Task</span>
            </Button>

            <Button asChild variant="outline" size="sm" className="h-9">
              <Link href="/payroll">
                <CreditCard className="size-4 text-muted-foreground" />
                <span>My Payslip</span>
              </Link>
            </Button>
          </div>
        </div>
      </div>

      {/* Embedded Modals for 1-Click Dock */}
      <LeaveRequestModal
        open={leaveModalOpen}
        onOpenChange={setLeaveModalOpen}
        leaveTypes={leaveTypes}
      />

      <SubmitExpenseModal
        open={expenseModalOpen}
        onOpenChange={setExpenseModalOpen}
        employees={employees}
      />

      <AssignTaskModal
        open={taskModalOpen}
        onOpenChange={setTaskModalOpen}
        targetEmployee={employees[0]}
        onTaskAssigned={() => {
          toast.success('Task delegated successfully');
        }}
      />
    </div>
  );
}
