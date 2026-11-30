'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Clock, LogIn, LogOut, CheckCircle2 } from 'lucide-react';
import { formatTime, formatDuration } from '@/lib/utils/date';
import { toast } from 'sonner';

export function CheckInCard({
  initialAttendance,
  onRefresh,
}: {
  initialAttendance?: any;
  onRefresh?: () => void;
}) {
  const [attendance, setAttendance] = useState(initialAttendance);
  const [punching, setPunching] = useState(false);

  const hasCheckedIn = Boolean(attendance?.firstInAt);
  const hasCheckedOut = Boolean(attendance?.lastOutAt);

  useEffect(() => {
    if (initialAttendance) {
      setAttendance(initialAttendance);
    }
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
        toast.success(type === 'CHECK_IN' ? 'Checked in successfully!' : 'Checked out successfully!');
        const now = new Date().toISOString();
        const updatedAtt = data.data?.attendance || {
          ...attendance,
          firstInAt: type === 'CHECK_IN' ? now : attendance?.firstInAt,
          lastOutAt: type === 'CHECK_OUT' ? now : attendance?.lastOutAt,
        };
        setAttendance(updatedAtt);
        if (typeof window !== 'undefined') {
          window.dispatchEvent(
            new CustomEvent('ems:attendance-changed', {
              detail: { type, attendance: updatedAtt },
            })
          );
        }
        if (onRefresh) onRefresh();
      } else {
        toast.error(data.error || 'Failed to punch');
      }
    } catch {
      toast.error('Punch network error');
    } finally {
      setPunching(false);
    }
  };

  return (
    <Card className="overflow-hidden">
      <CardContent className="p-4 sm:p-5 flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="size-10 rounded-sm bg-muted text-muted-foreground flex items-center justify-center shrink-0">
            <Clock className="size-5" />
          </div>
          <div>
            <h3 className="font-semibold text-base text-foreground">
              Today’s Attendance Punch
            </h3>
            <p className="text-sm text-muted-foreground mt-0.5">
              Standard shift 09:00 AM – 05:00 PM
            </p>
          </div>
        </div>

        <dl className="grid grid-cols-3 divide-x rounded-sm border text-center">
          <div className="px-4 py-2">
            <dt className="text-xs text-muted-foreground">First in</dt>
            <dd className="text-sm font-semibold text-foreground tabular-nums">
              {formatTime(attendance?.firstInAt)}
            </dd>
          </div>
          <div className="px-4 py-2">
            <dt className="text-xs text-muted-foreground">Last out</dt>
            <dd className="text-sm font-semibold text-foreground tabular-nums">
              {formatTime(attendance?.lastOutAt)}
            </dd>
          </div>
          <div className="px-4 py-2">
            <dt className="text-xs text-muted-foreground">Worked</dt>
            <dd className="text-sm font-semibold text-foreground tabular-nums">
              {formatDuration(attendance?.workedMinutes || 0)}
            </dd>
          </div>
        </dl>

        <div className="flex items-center gap-2.5">
          {!hasCheckedIn ? (
            <Button
              onClick={() => handlePunch('CHECK_IN')}
              disabled={punching}
              className="w-full md:w-auto"
            >
              <LogIn className="size-4" />
              Check In
            </Button>
          ) : !hasCheckedOut ? (
            <Button
              onClick={() => handlePunch('CHECK_OUT')}
              disabled={punching}
              variant="outline"
              className="w-full md:w-auto"
            >
              <LogOut className="size-4" />
              Check Out
            </Button>
          ) : (
            <div className="flex items-center gap-1.5 h-9 px-3 rounded-md border bg-muted text-sm font-medium text-foreground">
              <CheckCircle2 className="size-4 text-emerald-600 dark:text-emerald-400" />
              Shift Completed
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
