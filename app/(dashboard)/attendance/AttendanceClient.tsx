'use client';

import React, { useState, useMemo } from 'react';
import { LivePunchTerminal } from '@/components/attendance/LivePunchTerminal';
import { CorrectionDialog } from '@/components/attendance/CorrectionDialog';
import {
  Table,
  TableHeader,
  TableBody,
  TableHead,
  TableRow,
  TableCell,
} from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Avatar } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { formatTime, formatDuration } from '@/lib/utils/date';
import {
  Pencil,
  ChevronLeft,
  ChevronRight,
  Download,
  Search,
  Clock,
  LayoutGrid,
  List,
} from 'lucide-react';
import { cn } from '@/lib/utils/format';
import { toast } from 'sonner';

// Attendance status → semantic status color (present = success, late = warning,
// absent = danger, on leave = info).
const INFO_BADGE =
  'bg-blue-50 text-blue-700 ring-blue-200 dark:bg-blue-500/15 dark:text-blue-300 dark:ring-blue-400/25';

function statusBadge(status?: string): {
  variant: 'success' | 'warning' | 'destructive' | 'secondary';
  className?: string;
  label: string;
} {
  switch (status) {
    case 'PRESENT':
      return { variant: 'success', label: 'Present' };
    case 'LATE':
      return { variant: 'warning', label: 'Late' };
    case 'HALF_DAY':
      return { variant: 'warning', label: 'Half day' };
    case 'ABSENT':
      return { variant: 'destructive', label: 'Absent' };
    case 'ON_LEAVE':
      return { variant: 'secondary', className: INFO_BADGE, label: 'On leave' };
    default:
      return { variant: 'secondary', label: status || 'Unknown' };
  }
}

interface EmployeeOption {
  id: string;
  firstName: string;
  lastName: string;
  employeeCode: string;
}

export function AttendanceClient({
  initialToday,
  initialList = [],
  departments = [],
  employees = [],
  todayDate,
}: {
  initialToday?: any;
  initialList: any[];
  departments: { id: string; name: string }[];
  employees?: EmployeeOption[];
  todayDate: string;
}) {
  const [list, setList] = useState<any[]>(initialList);
  const [selectedDate, setSelectedDate] = useState(todayDate);
  const [departmentId, setDepartmentId] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [viewMode, setViewMode] = useState<'table' | 'grid'>('table');
  const [loading, setLoading] = useState(false);

  // Fetch records for date & filters
  const fetchAttendance = async (date: string, depId: string, status: string) => {
    setLoading(true);
    try {
      const q = new URLSearchParams();
      if (date) q.set('workDate', date);
      if (depId) q.set('departmentId', depId);
      if (status) q.set('status', status);

      const res = await fetch(`/api/attendance?${q.toString()}`);
      const data = await res.json();
      if (data.success) {
        setList(data.data.items || []);
      }
    } catch {
      toast.error('Failed to fetch attendance records');
    } finally {
      setLoading(false);
    }
  };

  // Date stepper handlers
  const handleDateChange = (newDate: string) => {
    setSelectedDate(newDate);
    fetchAttendance(newDate, departmentId, statusFilter);
  };

  const handleStepDay = (days: number) => {
    const current = new Date(selectedDate);
    current.setDate(current.getDate() + days);
    const newDateStr = current.toISOString().split('T')[0];
    handleDateChange(newDateStr);
  };

  const handleJumpToday = () => {
    handleDateChange(todayDate);
  };

  const handleDepartmentChange = (newDep: string) => {
    setDepartmentId(newDep);
    fetchAttendance(selectedDate, newDep, statusFilter);
  };

  const handleStatusChange = (newStatus: string) => {
    setStatusFilter(newStatus);
    fetchAttendance(selectedDate, departmentId, newStatus);
  };

  // Client-side search filtering
  const filteredList = useMemo(() => {
    if (!searchQuery.trim()) return list;
    const q = searchQuery.toLowerCase();
    return list.filter((item) => {
      const name = `${item.employee?.firstName || ''} ${item.employee?.lastName || ''}`.toLowerCase();
      const code = (item.employee?.employeeCode || '').toLowerCase();
      const dept = (item.employee?.department?.name || '').toLowerCase();
      return name.includes(q) || code.includes(q) || dept.includes(q);
    });
  }, [list, searchQuery]);

  // Attendance Pulse KPIs computed from current list
  const pulseMetrics = useMemo(() => {
    const totalLogged = list.length;
    const presentCount = list.filter((i) => i.status === 'PRESENT').length;
    const lateCount = list.filter((i) => i.status === 'LATE').length;
    const onLeaveCount = list.filter((i) => i.status === 'ON_LEAVE').length;

    const totalWorkedMinutes = list.reduce(
      (sum, item) => sum + (item.workedMinutes || 0),
      0
    );
    const avgMinutes = totalLogged > 0 ? Math.round(totalWorkedMinutes / totalLogged) : 0;
    const avgHoursStr = `${Math.floor(avgMinutes / 60)}h ${avgMinutes % 60}m`;

    return {
      presentCount,
      lateCount,
      onLeaveCount,
      totalLogged,
      avgHoursStr,
      attendancePercent: totalLogged > 0 ? Math.round(((presentCount + lateCount) / totalLogged) * 100) : 0,
    };
  }, [list]);

  // Export current table view as CSV
  const handleExportCSV = () => {
    if (filteredList.length === 0) {
      toast.error('No records available to export');
      return;
    }

    const headers = [
      'Employee Code',
      'Employee Name',
      'Department',
      'Date',
      'First In',
      'Last Out',
      'Worked Minutes',
      'Worked Hours',
      'Status',
    ];

    const rows = filteredList.map((item) => {
      const name = `"${item.employee?.firstName || ''} ${item.employee?.lastName || ''}"`;
      const code = `"${item.employee?.employeeCode || ''}"`;
      const dept = `"${item.employee?.department?.name || 'General'}"`;
      const firstIn = `"${formatTime(item.firstInAt)}"`;
      const lastOut = `"${formatTime(item.lastOutAt)}"`;
      const workedMin = item.workedMinutes || 0;
      const workedFormatted = `"${formatDuration(workedMin)}"`;
      const status = `"${item.status || ''}"`;

      return [
        code,
        name,
        dept,
        `"${selectedDate}"`,
        firstIn,
        lastOut,
        workedMin,
        workedFormatted,
        status,
      ].join(',');
    });

    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `selorax_attendance_${selectedDate}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success('Attendance CSV downloaded successfully!');
  };

  const selectClass =
    'h-9 rounded-md border border-input bg-card px-3 text-sm text-foreground shadow-xs cursor-pointer transition-colors focus-visible:outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/20';

  const kpis = [
    {
      label: 'Present today',
      dot: 'bg-emerald-500',
      value: pulseMetrics.presentCount,
      hint: `${pulseMetrics.attendancePercent}% of logged roster`,
    },
    {
      label: 'Late arrivals',
      dot: 'bg-amber-500',
      value: pulseMetrics.lateCount,
      hint: 'Punched past 09:15 AM BST',
    },
    {
      label: 'On approved leave',
      dot: 'bg-blue-500',
      value: pulseMetrics.onLeaveCount,
      hint: 'Official & study leaves',
    },
    {
      label: 'Avg shift length',
      dot: null,
      value: pulseMetrics.avgHoursStr,
      hint: 'Target shift: 8h 00m',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Live punch panel */}
      <LivePunchTerminal
        initialAttendance={initialToday}
        onRefresh={() => fetchAttendance(selectedDate, departmentId, statusFilter)}
      />

      {/* KPI strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {kpis.map((k) => (
          <div key={k.label} className="rounded-md border bg-card p-4 sm:p-5 shadow-xs">
            <div className="flex items-center gap-2">
              {k.dot && <span aria-hidden className={cn('size-2 rounded-full shrink-0', k.dot)} />}
              <span className="text-xs font-medium text-muted-foreground">{k.label}</span>
            </div>
            <p className="mt-2 text-2xl sm:text-3xl font-bold tabular-nums tracking-tight text-foreground">
              {k.value}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">{k.hint}</p>
          </div>
        ))}
      </div>

      {/* Toolbar: date stepper, filters, export */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 p-3 sm:p-4 rounded-md border bg-card shadow-xs">
        {/* Date stepper */}
        <div className="flex items-center gap-1.5 flex-wrap sm:flex-nowrap">
          <Button
            type="button"
            variant="outline"
            size="icon"
            onClick={() => handleStepDay(-1)}
            title="Previous Day"
            aria-label="Previous day"
          >
            <ChevronLeft className="size-4" />
          </Button>

          <Input
            type="date"
            value={selectedDate}
            onChange={(e) => handleDateChange(e.target.value)}
            aria-label="Date"
            className="w-auto tabular-nums"
          />

          <Button
            type="button"
            variant="outline"
            size="icon"
            onClick={() => handleStepDay(1)}
            title="Next Day"
            aria-label="Next day"
          >
            <ChevronRight className="size-4" />
          </Button>

          {selectedDate !== todayDate && (
            <Button type="button" variant="outline" onClick={handleJumpToday}>
              Today
            </Button>
          )}
        </div>

        {/* Search, filters, export & correction */}
        <div className="flex flex-wrap sm:flex-nowrap items-center gap-2">
          <div className="relative flex-1 min-w-[160px] sm:w-52 sm:flex-none">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 size-4 text-muted-foreground pointer-events-none" />
            <Input
              type="text"
              placeholder="Search staff..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              aria-label="Search staff"
              className="pl-8"
            />
          </div>

          <select
            value={departmentId}
            onChange={(e) => handleDepartmentChange(e.target.value)}
            aria-label="Department"
            className={selectClass}
          >
            <option value="">All Departments</option>
            {departments.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name}
              </option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(e) => handleStatusChange(e.target.value)}
            aria-label="Status"
            className={selectClass}
          >
            <option value="">All Statuses</option>
            <option value="PRESENT">Present</option>
            <option value="LATE">Late</option>
            <option value="ABSENT">Absent</option>
            <option value="ON_LEAVE">On Leave</option>
          </select>

          {/* View mode toggle (tablet & desktop) */}
          <div
            role="group"
            aria-label="View mode"
            className="hidden sm:flex items-center gap-0.5 p-0.5 h-9 rounded-md bg-muted border"
          >
            <button
              type="button"
              onClick={() => setViewMode('table')}
              aria-pressed={viewMode === 'table'}
              className={cn(
                'grid place-items-center size-7 rounded-sm transition-colors cursor-pointer',
                viewMode === 'table'
                  ? 'bg-card text-foreground shadow-xs ring-1 ring-border'
                  : 'text-muted-foreground hover:text-foreground'
              )}
              title="Table View"
              aria-label="Table view"
            >
              <List className="size-4" />
            </button>
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              aria-pressed={viewMode === 'grid'}
              className={cn(
                'grid place-items-center size-7 rounded-sm transition-colors cursor-pointer',
                viewMode === 'grid'
                  ? 'bg-card text-foreground shadow-xs ring-1 ring-border'
                  : 'text-muted-foreground hover:text-foreground'
              )}
              title="Cards Grid View"
              aria-label="Grid view"
            >
              <LayoutGrid className="size-4" />
            </button>
          </div>

          <Button
            type="button"
            variant="outline"
            onClick={handleExportCSV}
            title="Download CSV attendance sheet"
            aria-label="Export CSV"
          >
            <Download className="size-4" />
            <span className="hidden md:inline">Export CSV</span>
          </Button>

          <CorrectionDialog
            employees={employees}
            defaultDate={selectedDate}
            onSuccess={() => fetchAttendance(selectedDate, departmentId, statusFilter)}
          />
        </div>
      </div>

      {/* Records — desktop table */}
      <div className={cn('hidden md:block', viewMode !== 'table' && 'md:hidden')}>
        <div className="rounded-md border bg-card overflow-hidden shadow-xs">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="pl-5">Employee</TableHead>
                <TableHead>Department</TableHead>
                <TableHead>First in</TableHead>
                <TableHead>Last out</TableHead>
                <TableHead>Worked</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="pr-5 text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredList.length === 0 ? (
                <TableRow className="hover:bg-transparent">
                  <TableCell colSpan={7} className="h-44 text-center">
                    <div className="flex flex-col items-center justify-center gap-1">
                      <Clock className="size-6 text-muted-foreground mb-1" />
                      <p className="font-semibold text-sm text-foreground">
                        No attendance records found
                      </p>
                      <p className="text-sm text-muted-foreground max-w-sm">
                        No punch activity recorded for {selectedDate}. Use "+ Manual Log" to record an entry.
                      </p>
                    </div>
                  </TableCell>
                </TableRow>
              ) : (
                filteredList.map((item) => {
                  const fullName = `${item.employee?.firstName || ''} ${item.employee?.lastName || ''}`;
                  const initials = `${item.employee?.firstName?.[0] || ''}${item.employee?.lastName?.[0] || ''}`;
                  const workedMin = item.workedMinutes || 0;
                  const shiftPercent = Math.min(100, Math.round((workedMin / 480) * 100));
                  const st = statusBadge(item.status);

                  return (
                    <TableRow key={item.id}>
                      <TableCell className="pl-5">
                        <div className="flex items-center gap-3">
                          <Avatar initials={initials || 'EM'} size="sm" />
                          <div className="min-w-0">
                            <p className="font-medium text-sm text-foreground truncate">
                              {fullName || 'Staff Member'}
                            </p>
                            <span className="text-xs tabular-nums text-muted-foreground">
                              {item.employee?.employeeCode}
                            </span>
                          </div>
                        </div>
                      </TableCell>

                      <TableCell className="text-sm text-foreground">
                        {item.employee?.department?.name || 'General'}
                      </TableCell>

                      <TableCell className="text-sm tabular-nums text-foreground">
                        {formatTime(item.firstInAt)}
                      </TableCell>

                      <TableCell className="text-sm tabular-nums text-foreground">
                        {formatTime(item.lastOutAt)}
                      </TableCell>

                      <TableCell>
                        <div className="space-y-1.5 max-w-[140px]">
                          <div className="flex items-baseline justify-between gap-2 text-xs">
                            <span className="text-sm font-medium tabular-nums text-foreground">
                              {formatDuration(workedMin)}
                            </span>
                            <span className="tabular-nums text-muted-foreground">{shiftPercent}%</span>
                          </div>
                          <div className="h-1.5 w-full rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
                            <div
                              className="h-full rounded-full bg-primary"
                              style={{ width: `${Math.max(shiftPercent, 6)}%` }}
                            />
                          </div>
                        </div>
                      </TableCell>

                      <TableCell>
                        <Badge variant={st.variant} className={st.className}>
                          {st.label}
                        </Badge>
                      </TableCell>

                      <TableCell className="pr-5 text-right">
                        <CorrectionDialog
                          employees={employees}
                          defaultDate={selectedDate}
                          record={{
                            id: item.id,
                            employeeId: item.employeeId,
                            workDate: item.workDate,
                            status: item.status,
                            firstInAt: item.firstInAt,
                            lastOutAt: item.lastOutAt,
                            note: item.note,
                          }}
                          trigger={
                            <Button
                              variant="ghost"
                              size="icon"
                              className="size-8 rounded-md text-muted-foreground hover:text-foreground"
                              title="Edit / Correct Time"
                              aria-label={`Edit attendance for ${fullName || 'staff member'}`}
                            >
                              <Pencil className="size-4" />
                            </Button>
                          }
                          onSuccess={() =>
                            fetchAttendance(selectedDate, departmentId, statusFilter)
                          }
                        />
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </div>
      </div>

      {/* Records — mobile cards & grid mode */}
      <div
        className={cn(
          'space-y-3',
          viewMode === 'table' ? 'block md:hidden' : 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 space-y-0'
        )}
      >
        {filteredList.length === 0 ? (
          <div className="rounded-md border bg-card p-8 text-center">
            <Clock className="size-6 mx-auto mb-2 text-muted-foreground" />
            <p className="font-semibold text-sm text-foreground">No attendance records found</p>
            <p className="text-sm text-muted-foreground mt-0.5">No logs for {selectedDate}.</p>
          </div>
        ) : (
          filteredList.map((item) => {
            const fullName = `${item.employee?.firstName || ''} ${item.employee?.lastName || ''}`;
            const initials = `${item.employee?.firstName?.[0] || ''}${item.employee?.lastName?.[0] || ''}`;
            const workedMin = item.workedMinutes || 0;
            const shiftPercent = Math.min(100, Math.round((workedMin / 480) * 100));
            const st = statusBadge(item.status);

            return (
              <div key={item.id} className="rounded-md border bg-card p-4 shadow-xs">
                {/* Name & status */}
                <div className="flex items-start justify-between gap-3 mb-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <Avatar initials={initials || 'EM'} size="sm" />
                    <div className="min-w-0">
                      <p className="font-medium text-sm text-foreground truncate">
                        {fullName || 'Staff Member'}
                      </p>
                      <p className="text-xs text-muted-foreground truncate">
                        <span className="tabular-nums">{item.employee?.employeeCode}</span> ·{' '}
                        {item.employee?.department?.name || 'General'}
                      </p>
                    </div>
                  </div>

                  <Badge variant={st.variant} className={cn('shrink-0', st.className)}>
                    {st.label}
                  </Badge>
                </div>

                {/* Timestamps */}
                <dl className="grid grid-cols-2 divide-x rounded-sm border text-center mb-3">
                  <div className="py-2">
                    <dt className="text-xs text-muted-foreground">First in</dt>
                    <dd className="text-sm font-semibold tabular-nums text-foreground">
                      {formatTime(item.firstInAt)}
                    </dd>
                  </div>
                  <div className="py-2">
                    <dt className="text-xs text-muted-foreground">Last out</dt>
                    <dd className="text-sm font-semibold tabular-nums text-foreground">
                      {formatTime(item.lastOutAt)}
                    </dd>
                  </div>
                </dl>

                {/* Worked progress */}
                <div className="space-y-1.5 mb-3">
                  <div className="flex items-baseline justify-between text-xs">
                    <span className="text-muted-foreground">Worked time</span>
                    <span className="font-medium tabular-nums text-foreground">
                      {formatDuration(workedMin)} ({shiftPercent}%)
                    </span>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-primary"
                      style={{ width: `${Math.max(shiftPercent, 6)}%` }}
                    />
                  </div>
                </div>

                {/* Edit */}
                <div className="flex justify-end pt-2 border-t">
                  <CorrectionDialog
                    employees={employees}
                    defaultDate={selectedDate}
                    record={{
                      id: item.id,
                      employeeId: item.employeeId,
                      workDate: item.workDate,
                      status: item.status,
                      firstInAt: item.firstInAt,
                      lastOutAt: item.lastOutAt,
                      note: item.note,
                    }}
                    trigger={
                      <Button type="button" variant="ghost" size="sm">
                        <Pencil className="size-3.5" />
                        <span>Edit Punch Log</span>
                      </Button>
                    }
                    onSuccess={() =>
                      fetchAttendance(selectedDate, departmentId, statusFilter)
                    }
                  />
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
