'use client';

import { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter, DialogTrigger } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Plus, Loader2 } from 'lucide-react';
import { toast } from 'sonner';

interface EmployeeOption {
  id: string;
  firstName: string;
  lastName: string;
  employeeCode: string;
}

interface Props {
  employees: EmployeeOption[];
  defaultDate: string;
  record?: {
    id?: string;
    employeeId: string;
    workDate: string;
    status: string;
    firstInAt?: string | null;
    lastOutAt?: string | null;
    note?: string | null;
  };
  trigger?: React.ReactNode;
  onSuccess?: () => void;
}

export function CorrectionDialog({ employees, defaultDate, record, trigger, onSuccess }: Props) {
  const [open, setOpen] = useState(false);
  const [employeeId, setEmployeeId] = useState(record?.employeeId || employees[0]?.id || '');
  const [workDate, setWorkDate] = useState(record?.workDate || defaultDate);
  const [status, setStatus] = useState(record?.status || 'PRESENT');
  
  // Format times as HH:mm if available
  const extractTime = (isoString?: string | null) => {
    if (!isoString) return '';
    try {
      const d = new Date(isoString);
      return d.toTimeString().substring(0, 5);
    } catch {
      return '';
    }
  };

  const [timeIn, setTimeIn] = useState(extractTime(record?.firstInAt) || '09:00');
  const [timeOut, setTimeOut] = useState(extractTime(record?.lastOutAt) || '17:00');
  const [note, setNote] = useState(record?.note || '');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!employeeId || !workDate) {
      toast.error('Employee and Date are required');
      return;
    }

    setLoading(true);
    try {
      // Build ISO timestamps for firstIn and lastOut
      let firstInAt = null;
      let lastOutAt = null;

      if (timeIn && status !== 'ABSENT') {
        firstInAt = new Date(`${workDate}T${timeIn}:00`).toISOString();
      }
      if (timeOut && status !== 'ABSENT') {
        lastOutAt = new Date(`${workDate}T${timeOut}:00`).toISOString();
      }

      const res = await fetch('/api/attendance/correction', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          attendanceId: record?.id,
          employeeId,
          workDate,
          status,
          firstInAt,
          lastOutAt,
          note: note.trim() || undefined,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to submit correction');
      }

      toast.success(record?.id ? 'Attendance record updated' : 'Manual attendance logged');
      setOpen(false);
      onSuccess?.();
    } catch (err: any) {
      toast.error(err.message || 'Error updating attendance');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {trigger ? (
          trigger
        ) : (
          <Button variant="outline" size="sm">
            <Plus className="size-4" />
            Manual Log / Correction
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <form onSubmit={handleSubmit}>
          <DialogHeader>
            <DialogTitle className="text-lg">
              {record?.id ? 'Attendance Time Correction' : 'Log Manual Attendance'}
            </DialogTitle>
            <DialogDescription>
              Adjust shift punch times or manually log attendance with a documented audit reason.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            <div>
              <Label>
                Employee
              </Label>
              <select
                disabled={Boolean(record?.id)}
                value={employeeId}
                onChange={(e) => setEmployeeId(e.target.value)}
                className="mt-1.5 w-full h-9 rounded-md border border-input bg-card px-3 text-sm text-foreground shadow-xs transition-colors focus-visible:outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/20 disabled:opacity-50"
                required
              >
                {employees.map((emp) => (
                  <option key={emp.id} value={emp.id}>
                    {emp.firstName} {emp.lastName} ({emp.employeeCode})
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>
                  Work Date
                </Label>
                <Input
                  type="date"
                  value={workDate}
                  disabled={Boolean(record?.id)}
                  onChange={(e) => setWorkDate(e.target.value)}
                  className="mt-1.5"
                  required
                />
              </div>

              <div>
                <Label>
                  Status
                </Label>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value)}
                  className="mt-1.5 w-full h-9 rounded-md border border-input bg-card px-3 text-sm text-foreground shadow-xs transition-colors focus-visible:outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/20"
                >
                  <option value="PRESENT">Present</option>
                  <option value="LATE">Late</option>
                  <option value="HALF_DAY">Half Day</option>
                  <option value="ABSENT">Absent</option>
                  <option value="ON_LEAVE">On Leave</option>
                </select>
              </div>
            </div>

            {status !== 'ABSENT' && status !== 'ON_LEAVE' && (
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>
                    Check In Time
                  </Label>
                  <Input
                    type="time"
                    value={timeIn}
                    onChange={(e) => setTimeIn(e.target.value)}
                    className="mt-1.5"
                  />
                </div>

                <div>
                  <Label>
                    Check Out Time
                  </Label>
                  <Input
                    type="time"
                    value={timeOut}
                    onChange={(e) => setTimeOut(e.target.value)}
                    className="mt-1.5"
                  />
                </div>
              </div>
            )}

            <div>
              <Label>
                Correction Reason / Audit Note
              </Label>
              <Textarea
                placeholder="e.g. Biometric scanner offline, client site deployment approved by manager"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                className="mt-1.5"
                rows={3}
                required
              />
            </div>
          </div>

          <DialogFooter className="gap-2 sm:gap-0">
            <Button type="button" variant="outline" onClick={() => setOpen(false)} disabled={loading}>
              Cancel
            </Button>
            <Button type="submit" disabled={loading}>
              {loading && <Loader2 className="size-4 animate-spin" />}
              Save Correction
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
