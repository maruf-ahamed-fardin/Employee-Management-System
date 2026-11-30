'use client';

import React, { useState, useEffect, useMemo } from 'react';
import {
  LogIn,
  LogOut,
  CheckCircle2,
  Coffee,
  SunMedium,
  Moon,
  Check,
  RotateCcw,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { formatTime, formatDuration } from '@/lib/utils/date';
import { toast } from 'sonner';
import { cn } from '@/lib/utils/format';

export type ShiftType = 'DAY' | 'NIGHT';

interface ShiftConfig {
  type: ShiftType;
  title: string;
  shortLabel: string;
  timeRange: string;
  startHour: number;
  startMinute: number;
  endHour: number;
  endMinute: number;
  graceMinutes: number;
  breakTitle: string;
  breakTimeRange: string;
  breakStartHour: number;
  breakEndHour: number;
  badgeTone: string;
}

const SHIFT_CONFIGS: Record<ShiftType, ShiftConfig> = {
  DAY: {
    type: 'DAY',
    title: 'Standard Day Shift',
    shortLabel: 'Day Shift',
    timeRange: '09:00 AM – 05:00 PM',
    startHour: 9,
    startMinute: 0,
    endHour: 17,
    endMinute: 0,
    graceMinutes: 15,
    breakTitle: 'Lunch & Prayer (Zohr) Break',
    breakTimeRange: '01:00 PM – 02:00 PM',
    breakStartHour: 13,
    breakEndHour: 14,
    badgeTone: 'bg-muted text-foreground',
  },
  NIGHT: {
    type: 'NIGHT',
    title: 'Overnight Operations Shift',
    shortLabel: 'Night Shift',
    timeRange: '09:00 PM – 05:00 AM',
    startHour: 21,
    startMinute: 0,
    endHour: 5,
    endMinute: 0,
    graceMinutes: 15,
    breakTitle: 'Midnight Meal & Prayer (Isha/Tahajjud)',
    breakTimeRange: '01:00 AM – 02:00 AM',
    breakStartHour: 1,
    breakEndHour: 2,
    badgeTone: 'bg-muted text-foreground',
  },
};

const COFFEE_BREAK_MAX = 2;
const COFFEE_BREAK_MINUTES = 15;

export interface LivePunchTerminalProps {
  initialAttendance?: any;
  onRefresh?: () => void;
  userRole?: string;
  employeeName?: string;
}

export function LivePunchTerminal({
  initialAttendance,
  onRefresh,
  employeeName = 'Team Member',
}: LivePunchTerminalProps) {
  const [attendance, setAttendance] = useState(initialAttendance);
  const [punching, setPunching] = useState(false);
  const [elapsedSeconds, setElapsedSeconds] = useState<number>(0);

  // Day & Night Shift State (Defaults auto-based on local hour)
  const [selectedShift, setSelectedShift] = useState<ShiftType>('DAY');

  // Flexible Coffee Break State (15m x 2 times a day)
  const [coffeeBreaksUsed, setCoffeeBreaksUsed] = useState<number>(0);
  const [isCoffeeBreakActive, setIsCoffeeBreakActive] = useState<boolean>(false);
  const [coffeeSecondsLeft, setCoffeeSecondsLeft] = useState<number>(COFFEE_BREAK_MINUTES * 60);

  // Clock tick
  const [currentTime, setCurrentTime] = useState<Date>(new Date());

  const hasCheckedIn = Boolean(attendance?.firstInAt);
  const hasCheckedOut = Boolean(attendance?.lastOutAt);

  const todayStr = useMemo(() => new Date().toISOString().split('T')[0], []);
  const currentShiftConfig = SHIFT_CONFIGS[selectedShift];

  // Auto detect initial shift or restore saved preference
  useEffect(() => {
    try {
      const savedShift = localStorage.getItem('selorax_active_shift') as ShiftType;
      if (savedShift && (savedShift === 'DAY' || savedShift === 'NIGHT')) {
        setSelectedShift(savedShift);
      } else {
        const curH = new Date().getHours();
        // Day shift: 8:00 AM - 7:59 PM; Night shift: 8:00 PM - 7:59 AM
        setSelectedShift(curH >= 8 && curH < 20 ? 'DAY' : 'NIGHT');
      }

      const storedCoffee = localStorage.getItem(`selorax_coffee_${todayStr}`);
      if (storedCoffee) {
        setCoffeeBreaksUsed(Math.min(COFFEE_BREAK_MAX, parseInt(storedCoffee, 10) || 0));
      }
    } catch {}
  }, [todayStr]);

  const handleShiftChange = (shift: ShiftType) => {
    setSelectedShift(shift);
    try {
      localStorage.setItem('selorax_active_shift', shift);
    } catch {}
    toast.info(
      shift === 'DAY'
        ? 'Switched to Standard Day Shift (09:00 AM – 05:00 PM)'
        : 'Switched to Overnight Operations Shift (09:00 PM – 05:00 AM) 🌙'
    );
  };

  // Sync state if initialAttendance changes or broadcast event arrives
  useEffect(() => {
    if (initialAttendance) {
      setAttendance(initialAttendance);
    }
    // Always fetch latest from server on mount to ensure fresh state
    fetch('/api/attendance/today', { cache: 'no-store' })
      .then((res) => res.json())
      .then((data) => {
        if (data.success && data.data?.attendance) {
          setAttendance(data.data.attendance);
        }
      })
      .catch(() => {});
  }, [initialAttendance]);

  useEffect(() => {
    const handleBroadcast = (e: any) => {
      if (e?.detail?.attendance) {
        setAttendance(e.detail.attendance);
        if (onRefresh) onRefresh();
      }
    };
    window.addEventListener('ems:attendance-changed', handleBroadcast);
    return () => window.removeEventListener('ems:attendance-changed', handleBroadcast);
  }, [onRefresh]);

  const handleResumeShift = async () => {
    setPunching(true);
    try {
      const res = await fetch('/api/attendance/resume', { method: 'POST' });
      const data = await res.json();
      if (data.success) {
        const updatedAtt = data.data?.attendance;
        setAttendance(updatedAtt);
        if (typeof window !== 'undefined') {
          window.dispatchEvent(
            new CustomEvent('ems:attendance-changed', {
              detail: { type: 'CHECK_IN', attendance: updatedAtt },
            })
          );
        }
        toast.success('Shift resumed! Welcome back to active duty.');
        if (onRefresh) onRefresh();
      } else {
        toast.error(data.error || 'Failed to resume shift');
      }
    } catch {
      toast.error('Network error resuming shift');
    } finally {
      setPunching(false);
    }
  };

  // Clock tick every second for current time and auto lunch/prayer check
  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  // Check if current time is within Shift's Fixed Break Window
  const fixedBreakStatus = useMemo(() => {
    const hours = currentTime.getHours();
    const minutes = currentTime.getMinutes();
    const currentMins = hours * 60 + minutes;

    const startMins = currentShiftConfig.breakStartHour * 60;
    const endMins = currentShiftConfig.breakEndHour * 60;

    const isActive =
      currentShiftConfig.breakStartHour < currentShiftConfig.breakEndHour
        ? currentMins >= startMins && currentMins < endMins
        : currentMins >= startMins || currentMins < endMins;

    if (isActive) {
      return {
        status: 'ACTIVE',
        label: `${selectedShift === 'DAY' ? 'Lunch & Prayer' : 'Midnight Meal & Prayer'} Break Active`,
        detail: `Auto scheduled break in progress (${currentShiftConfig.breakTimeRange})`,
        badgeClass: 'bg-emerald-50 text-emerald-700 ring-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-300 dark:ring-emerald-400/25',
      };
    } else if (
      selectedShift === 'DAY'
        ? currentMins < startMins
        : currentMins < startMins && currentMins >= 21 * 60
    ) {
      return {
        status: 'UPCOMING',
        label: `Scheduled ${selectedShift === 'DAY' ? 'Lunch & Prayer' : 'Midnight Break'}`,
        detail: `Slot: ${currentShiftConfig.breakTimeRange}`,
        badgeClass: 'bg-blue-50 text-blue-700 ring-blue-200 dark:bg-blue-500/15 dark:text-blue-300 dark:ring-blue-400/25',
      };
    } else {
      return {
        status: 'COMPLETED',
        label: `${selectedShift === 'DAY' ? 'Lunch & Prayer' : 'Midnight Break'} Recorded`,
        detail: `Fixed 1h break (${currentShiftConfig.breakTimeRange}) slot`,
        badgeClass: 'bg-muted text-muted-foreground ring-border',
      };
    }
  }, [currentTime, currentShiftConfig, selectedShift]);

  // Coffee break countdown timer
  useEffect(() => {
    if (!isCoffeeBreakActive) return;

    const interval = setInterval(() => {
      setCoffeeSecondsLeft((prev) => {
        if (prev <= 1) {
          clearInterval(interval);
          setIsCoffeeBreakActive(false);
          toast.success('15-minute coffee break completed! Welcome back to work.');
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [isCoffeeBreakActive]);

  // Live work stopwatch
  useEffect(() => {
    if (!hasCheckedIn || hasCheckedOut) {
      if (hasCheckedOut && attendance?.workedMinutes) {
        setElapsedSeconds(attendance.workedMinutes * 60);
      } else {
        setElapsedSeconds(0);
      }
      return;
    }

    const firstInTime = new Date(attendance.firstInAt).getTime();

    const updateTimer = () => {
      const now = Date.now();
      const diff = Math.max(0, Math.floor((now - firstInTime) / 1000));
      setElapsedSeconds(diff);
    };

    updateTimer();
    const interval = setInterval(updateTimer, 1000);
    return () => clearInterval(interval);
  }, [hasCheckedIn, hasCheckedOut, attendance?.firstInAt, attendance?.workedMinutes]);

  const handlePunch = async (type: 'CHECK_IN' | 'CHECK_OUT') => {
    setPunching(true);
    try {
      const res = await fetch('/api/attendance', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type }),
      });
      const data = await res.json();
      if (data.success) {
        const now = new Date().toISOString();
        toast.success(
          type === 'CHECK_IN'
            ? `Checked in successfully! ${currentShiftConfig.shortLabel} started.`
            : 'Checked out successfully! Have a restful time.'
        );
        const updatedAtt = data.data?.attendance || {
          ...attendance,
          firstInAt: type === 'CHECK_IN' ? now : attendance?.firstInAt,
          lastOutAt: type === 'CHECK_OUT' ? now : attendance?.lastOutAt,
          status: type === 'CHECK_IN' ? 'PRESENT' : attendance?.status,
        };
        setAttendance(updatedAtt);
        if (typeof window !== 'undefined') {
          window.dispatchEvent(
            new CustomEvent('ems:attendance-changed', {
              detail: { type, attendance: updatedAtt },
            })
          );
        }
        if (type === 'CHECK_OUT') {
          setIsCoffeeBreakActive(false);
        }
        if (onRefresh) onRefresh();
      } else {
        toast.error(data.error || 'Failed to record punch');
      }
    } catch {
      toast.error('Network error recording punch');
    } finally {
      setPunching(false);
    }
  };

  // Start a flexible 15-min coffee break
  const handleStartCoffeeBreak = () => {
    if (coffeeBreaksUsed >= COFFEE_BREAK_MAX) {
      toast.error(
        `Daily coffee break limit reached! You have already used all ${COFFEE_BREAK_MAX} breaks (15 min each) today.`
      );
      return;
    }

    const nextUsed = coffeeBreaksUsed + 1;
    setCoffeeBreaksUsed(nextUsed);
    try {
      localStorage.setItem(`selorax_coffee_${todayStr}`, String(nextUsed));
    } catch {}

    setCoffeeSecondsLeft(COFFEE_BREAK_MINUTES * 60);
    setIsCoffeeBreakActive(true);
    toast.info(`Coffee break #${nextUsed} started! 15 minutes timer active. Refresh & relax!`);
  };

  const handleEndCoffeeBreakEarly = () => {
    setIsCoffeeBreakActive(false);
    toast.success('Resumed work early! Active shift running.');
  };

  // Format elapsed time as HH : MM : SS
  const hours = Math.floor(elapsedSeconds / 3600);
  const minutes = Math.floor((elapsedSeconds % 3600) / 60);
  const seconds = elapsedSeconds % 60;
  const pad = (n: number) => String(n).padStart(2, '0');

  // Format coffee countdown MM : SS
  const coffeeMins = Math.floor(coffeeSecondsLeft / 60);
  const coffeeSecs = coffeeSecondsLeft % 60;

  // Standard Shift: 8 hours = 28800 seconds
  const shiftTargetSeconds = 8 * 3600;
  const shiftPercent = Math.min(100, Math.round((elapsedSeconds / shiftTargetSeconds) * 100));

  // Punctuality check based on selected shift
  let punctualityBadge = null;
  if (attendance?.firstInAt) {
    const inDate = new Date(attendance.firstInAt);
    const inHour = inDate.getHours();
    const inMin = inDate.getMinutes();

    let isLate = false;
    if (selectedShift === 'DAY') {
      isLate = inHour > 9 || (inHour === 9 && inMin > 15);
    } else {
      // Night shift: 9:00 PM (21:00), grace till 21:15
      isLate = inHour > 21 || (inHour === 21 && inMin > 15);
    }

    if (isLate) {
      punctualityBadge = {
        label: 'Grace Period / Late',
        color: 'warning' as const,
      };
    } else {
      punctualityBadge = {
        label: 'On-Time Arrival',
        color: 'success' as const,
      };
    }
  }

  const isAnyBreakActive = isCoffeeBreakActive || fixedBreakStatus.status === 'ACTIVE';

  return (
    <div className="rounded-md border bg-card text-card-foreground p-4 sm:p-6 shadow-xs space-y-6">
      {/* Shift selector, timer and punch actions */}
      <div className="flex flex-col xl:flex-row items-stretch xl:items-center justify-between gap-6">
        {/* Left: shift details & day/night toggle */}
        <div className="space-y-3 max-w-md">
          <div className="flex items-center gap-2 flex-wrap">
            <div
              role="group"
              aria-label="Shift"
              className="inline-flex items-center gap-0.5 p-0.5 rounded-md bg-muted border"
            >
              <button
                type="button"
                onClick={() => handleShiftChange('DAY')}
                aria-pressed={selectedShift === 'DAY'}
                className={cn(
                  'flex items-center gap-1.5 h-8 px-3 rounded-sm text-xs font-medium transition-colors cursor-pointer select-none',
                  selectedShift === 'DAY'
                    ? 'bg-card text-foreground shadow-xs ring-1 ring-border'
                    : 'text-muted-foreground hover:text-foreground'
                )}
              >
                <SunMedium className="size-3.5" />
                <span>Day (09 AM – 05 PM)</span>
              </button>

              <button
                type="button"
                onClick={() => handleShiftChange('NIGHT')}
                aria-pressed={selectedShift === 'NIGHT'}
                className={cn(
                  'flex items-center gap-1.5 h-8 px-3 rounded-sm text-xs font-medium transition-colors cursor-pointer select-none',
                  selectedShift === 'NIGHT'
                    ? 'bg-card text-foreground shadow-xs ring-1 ring-border'
                    : 'text-muted-foreground hover:text-foreground'
                )}
              >
                <Moon className="size-3.5" />
                <span>Night (09 PM – 05 AM)</span>
              </button>
            </div>

            {punctualityBadge && (
              <Badge variant={punctualityBadge.color}>{punctualityBadge.label}</Badge>
            )}
          </div>

          <div>
            <h2 className="text-lg font-semibold tracking-tight text-foreground">
              {currentShiftConfig.title}
            </h2>
            <p className="text-sm text-muted-foreground mt-1">
              {currentShiftConfig.timeRange} · includes a fixed{' '}
              {selectedShift === 'DAY' ? 'lunch & prayer' : 'midnight meal & prayer'} break.
            </p>
          </div>
        </div>

        {/* Center: work timer & progress */}
        <div className="flex-1 max-w-md mx-auto xl:mx-0 w-full rounded-sm border bg-muted/50 p-4 sm:p-5 text-center">
          <div className="flex items-center justify-between gap-3 text-xs font-medium text-muted-foreground">
            <span className="flex items-center gap-1.5 text-foreground">
              <span
                aria-hidden
                className={cn(
                  'size-2 rounded-full',
                  hasCheckedOut
                    ? 'bg-slate-400'
                    : hasCheckedIn
                    ? isAnyBreakActive
                      ? 'bg-amber-500'
                      : 'bg-emerald-500'
                    : 'bg-slate-400'
                )}
              />
              {hasCheckedOut
                ? `${currentShiftConfig.shortLabel} completed`
                : hasCheckedIn
                ? isCoffeeBreakActive
                  ? 'Coffee break (15m) active'
                  : fixedBreakStatus.status === 'ACTIVE'
                  ? `${selectedShift === 'DAY' ? 'Lunch & prayer' : 'Midnight'} break active`
                  : 'Session active'
                : 'Not checked in'}
            </span>
            <span className="tabular-nums">{shiftPercent}% of target</span>
          </div>

          {/* Worked time */}
          <div
            className="text-4xl sm:text-5xl font-semibold tracking-tight tabular-nums text-foreground py-3"
            aria-label={`Worked ${hours} hours ${minutes} minutes ${seconds} seconds`}
          >
            <span>{pad(hours)}</span>
            <span className="text-muted-foreground mx-0.5">:</span>
            <span>{pad(minutes)}</span>
            <span className="text-muted-foreground mx-0.5">:</span>
            <span className="text-muted-foreground">{pad(seconds)}</span>
          </div>

          {/* Shift progress */}
          <div className="h-1.5 w-full rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
            <div
              className={cn(
                'h-full rounded-full transition-[width] duration-1000',
                hasCheckedOut
                  ? 'bg-slate-500 dark:bg-slate-400'
                  : isAnyBreakActive
                  ? 'bg-amber-500'
                  : 'bg-primary'
              )}
              style={{ width: `${Math.max(shiftPercent, 4)}%` }}
            />
          </div>

          <div className="flex items-center justify-between text-xs text-muted-foreground mt-2 tabular-nums">
            <span>{currentShiftConfig.timeRange.split('–')[0]?.trim()} start</span>
            <span>8h target</span>
            <span>{currentShiftConfig.timeRange.split('–')[1]?.trim()} end</span>
          </div>
        </div>

        {/* Right: timestamps & punch actions */}
        <div className="flex flex-col sm:flex-row xl:flex-col items-stretch sm:items-center xl:items-stretch justify-between gap-4 xl:min-w-[280px]">
          <dl className="grid grid-cols-3 w-full rounded-sm border divide-x text-center">
            <div className="px-3 py-2">
              <dt className="text-xs text-muted-foreground">First in</dt>
              <dd className="text-sm font-semibold tabular-nums text-foreground">
                {formatTime(attendance?.firstInAt)}
              </dd>
            </div>
            <div className="px-3 py-2">
              <dt className="text-xs text-muted-foreground">Last out</dt>
              <dd className="text-sm font-semibold tabular-nums text-foreground">
                {formatTime(attendance?.lastOutAt)}
              </dd>
            </div>
            <div className="px-3 py-2">
              <dt className="text-xs text-muted-foreground">Total</dt>
              <dd className="text-sm font-semibold tabular-nums text-foreground">
                {formatDuration(attendance?.workedMinutes || Math.floor(elapsedSeconds / 60))}
              </dd>
            </div>
          </dl>

          {/* Primary action */}
          <div className="w-full sm:w-auto xl:w-full">
            {!hasCheckedIn ? (
              <Button
                type="button"
                size="lg"
                onClick={() => handlePunch('CHECK_IN')}
                disabled={punching}
                className="w-full h-11"
              >
                <LogIn className="size-4" />
                <span>{punching ? 'Recording punch...' : `Check in (${currentShiftConfig.shortLabel})`}</span>
              </Button>
            ) : !hasCheckedOut ? (
              <Button
                type="button"
                size="lg"
                onClick={() => handlePunch('CHECK_OUT')}
                disabled={punching}
                className="w-full h-11"
              >
                <LogOut className="size-4" />
                <span>{punching ? 'Recording...' : `Check out (${currentShiftConfig.shortLabel})`}</span>
              </Button>
            ) : (
              <div className="flex flex-col sm:flex-row items-stretch gap-2 w-full">
                <div className="flex-1 h-11 rounded-md border bg-muted text-foreground text-sm font-medium flex items-center justify-center gap-2 px-4">
                  <CheckCircle2 className="size-4 text-emerald-600 dark:text-emerald-400" />
                  <span>{currentShiftConfig.shortLabel} completed</span>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  size="lg"
                  onClick={handleResumeShift}
                  disabled={punching}
                  className="h-11 shrink-0"
                  title="Accidentally checked out? Click to resume shift"
                >
                  <RotateCcw className={cn('size-4', punching && 'animate-spin')} />
                  <span>Resume shift</span>
                </Button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Break management */}
      <div className="border-t pt-5">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Fixed shift break */}
          <div
            className={cn(
              'rounded-sm border p-4 transition-colors',
              fixedBreakStatus.status === 'ACTIVE'
                ? 'border-emerald-300 dark:border-emerald-800'
                : 'border-border'
            )}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-3 min-w-0">
                <div className="size-9 rounded-sm flex items-center justify-center shrink-0 bg-muted text-muted-foreground">
                  {selectedShift === 'DAY' ? (
                    <SunMedium className="size-4" />
                  ) : (
                    <Moon className="size-4" />
                  )}
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h4 className="text-sm font-semibold text-foreground">
                      {currentShiftConfig.breakTitle}
                    </h4>
                    <span className="px-1.5 py-0.5 rounded-sm text-xs font-medium bg-muted text-muted-foreground">
                      Auto · fixed 60m
                    </span>
                  </div>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    Official slot:{' '}
                    <span className="font-medium text-foreground">{currentShiftConfig.breakTimeRange}</span>
                  </p>
                </div>
              </div>

              <span
                className={cn(
                  'px-2 py-0.5 rounded-sm text-xs font-medium ring-1 ring-inset shrink-0',
                  fixedBreakStatus.badgeClass
                )}
              >
                {fixedBreakStatus.label}
              </span>
            </div>

            <div className="mt-3 pt-3 border-t flex items-center justify-between gap-3 text-xs text-muted-foreground">
              <span>{fixedBreakStatus.detail}</span>
              <span className="tabular-nums shrink-0">1h 00m slot</span>
            </div>
          </div>

          {/* Flexible coffee breaks (15 min each, 2 per day) */}
          <div
            className={cn(
              'rounded-sm border p-4 transition-colors',
              isCoffeeBreakActive ? 'border-amber-300 dark:border-amber-800' : 'border-border'
            )}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-3 min-w-0">
                <div className="size-9 rounded-sm bg-muted text-muted-foreground flex items-center justify-center shrink-0">
                  <Coffee className="size-4" />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h4 className="text-sm font-semibold text-foreground">
                      Flexible coffee breaks
                    </h4>
                    <span className="px-1.5 py-0.5 rounded-sm text-xs font-medium bg-muted text-muted-foreground">
                      15 min · 2/day
                    </span>
                  </div>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    Self-timed breaks:{' '}
                    <span className="font-medium text-foreground">
                      {coffeeBreaksUsed} of {COFFEE_BREAK_MAX} used
                    </span>
                  </p>
                </div>
              </div>

              {/* Slot indicators */}
              <div className="flex items-center gap-1.5 shrink-0">
                {[1, 2].map((slot) => {
                  const isUsed = coffeeBreaksUsed >= slot;
                  const isCurrent = isCoffeeBreakActive && coffeeBreaksUsed === slot;
                  return (
                    <span
                      key={slot}
                      className={cn(
                        'size-7 rounded-sm flex items-center justify-center text-xs font-medium border transition-colors',
                        isCurrent
                          ? 'bg-amber-50 text-amber-800 border-amber-300 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-700'
                          : isUsed
                          ? 'bg-muted text-muted-foreground border-border'
                          : 'bg-card text-foreground border-input'
                      )}
                      title={`Break slot ${slot} (${COFFEE_BREAK_MINUTES}m)`}
                    >
                      {isUsed && !isCurrent ? <Check className="size-3.5" aria-label="Used" /> : `#${slot}`}
                    </span>
                  );
                })}
              </div>
            </div>

            {/* Action / live countdown */}
            <div className="mt-3 pt-3 border-t flex items-center justify-between gap-3">
              {isCoffeeBreakActive ? (
                <>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-medium text-amber-700 dark:text-amber-300">
                      Break active
                    </span>
                    <span className="font-semibold text-sm tabular-nums text-foreground">
                      {pad(coffeeMins)}:{pad(coffeeSecs)}
                    </span>
                  </div>

                  <Button type="button" size="sm" onClick={handleEndCoffeeBreakEarly}>
                    Resume work
                  </Button>
                </>
              ) : (
                <>
                  <span className="text-xs text-muted-foreground">
                    {coffeeBreaksUsed >= COFFEE_BREAK_MAX
                      ? 'All coffee breaks used for today'
                      : `${COFFEE_BREAK_MAX - coffeeBreaksUsed} break${
                          COFFEE_BREAK_MAX - coffeeBreaksUsed > 1 ? 's' : ''
                        } available (15m each)`}
                  </span>

                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={handleStartCoffeeBreak}
                    disabled={!hasCheckedIn || hasCheckedOut || coffeeBreaksUsed >= COFFEE_BREAK_MAX}
                    className="shrink-0"
                  >
                    <Coffee className="size-3.5" />
                    <span>Take coffee break</span>
                  </Button>
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
