'use client';

import React, { useState, useMemo } from 'react';
import { LeaveBalanceCards } from '@/components/leave/LeaveBalanceCards';
import { LeaveRequestModal } from '@/components/leave/LeaveRequestModal';
import {
  Table,
  TableHeader,
  TableBody,
  TableHead,
  TableRow,
  TableCell,
} from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Avatar } from '@/components/ui/avatar';
import { formatDate } from '@/lib/utils/date';
import { Plus, Check, X, Search, Download, Clock } from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils/format';

function leaveStatus(status?: string): {
  variant: 'success' | 'warning' | 'destructive' | 'secondary';
  label: string;
} {
  switch (status) {
    case 'APPROVED':
      return { variant: 'success', label: 'Approved' };
    case 'PENDING':
      return { variant: 'warning', label: 'Pending' };
    case 'REJECTED':
      return { variant: 'destructive', label: 'Rejected' };
    case 'CANCELLED':
      return { variant: 'secondary', label: 'Cancelled' };
    default:
      return { variant: 'secondary', label: status || 'Unknown' };
  }
}

export function LeaveClient({
  initialBalances = [],
  initialRequests = [],
  leaveTypes = [],
  userRole = 'employee',
}: {
  initialBalances: any[];
  initialRequests: any[];
  leaveTypes: any[];
  userRole: string;
}) {
  const [requests, setRequests] = useState<any[]>(initialRequests);
  const [requestOpen, setRequestOpen] = useState(false);
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'PENDING' | 'APPROVED' | 'REJECTED'>('ALL');
  const [leaveTypeFilter, setLeaveTypeFilter] = useState<string>('');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [reviewingId, setReviewingId] = useState<string | null>(null);

  const canApprove = userRole === 'superadmin' || userRole === 'admin' || userRole === 'manager';

  const handleReview = async (requestId: string, status: 'APPROVED' | 'REJECTED') => {
    setReviewingId(requestId);
    try {
      const res = await fetch('/api/leave', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ requestId, status }),
      });
      const data = await res.json();
      if (data.success) {
        setRequests((prev) =>
          prev.map((r) => (r.id === requestId ? { ...r, status } : r))
        );
        toast.success(`Leave request ${status.toLowerCase()} successfully!`);
      } else {
        toast.error(data.error || 'Failed to review request');
      }
    } catch {
      toast.error('Network error reviewing request');
    } finally {
      setReviewingId(null);
    }
  };

  const handleRefresh = async () => {
    try {
      const res = await fetch('/api/leave');
      const data = await res.json();
      if (data.success) {
        setRequests(data.data.items || []);
      }
    } catch {}
  };

  // Status Counts
  const counts = useMemo(() => {
    return {
      all: requests.length,
      pending: requests.filter((r) => r.status === 'PENDING').length,
      approved: requests.filter((r) => r.status === 'APPROVED').length,
      rejected: requests.filter((r) => r.status === 'REJECTED').length,
    };
  }, [requests]);

  // Filtered Leave Applications
  const filteredRequests = useMemo(() => {
    return requests.filter((r) => {
      // Status filter
      if (statusFilter !== 'ALL' && r.status !== statusFilter) return false;

      // Leave Type filter
      if (leaveTypeFilter && r.leaveType?.id !== leaveTypeFilter && r.leaveType?.name !== leaveTypeFilter) {
        return false;
      }

      // Search query
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const empName = `${r.employee?.firstName || ''} ${r.employee?.lastName || ''}`.toLowerCase();
        const empCode = (r.employee?.employeeCode || '').toLowerCase();
        const reason = (r.reason || '').toLowerCase();
        const typeName = (r.leaveType?.name || '').toLowerCase();
        if (!empName.includes(q) && !empCode.includes(q) && !reason.includes(q) && !typeName.includes(q)) {
          return false;
        }
      }

      return true;
    });
  }, [requests, statusFilter, leaveTypeFilter, searchQuery]);

  // Export CSV Handler
  const handleExportCSV = () => {
    if (filteredRequests.length === 0) {
      toast.error('No leave records to export');
      return;
    }

    const headers = [
      'Employee Code',
      'Employee Name',
      'Department',
      'Leave Type',
      'Start Date',
      'End Date',
      'Duration (Days)',
      'Reason',
      'Status',
    ];

    const rows = filteredRequests.map((r) => {
      const code = `"${r.employee?.employeeCode || ''}"`;
      const name = `"${r.employee?.firstName || ''} ${r.employee?.lastName || ''}"`;
      const dept = `"${r.employee?.department?.name || 'General'}"`;
      const type = `"${r.leaveType?.name || ''}"`;
      const start = `"${r.startDate || ''}"`;
      const end = `"${r.endDate || ''}"`;
      const duration = r.duration || 1;
      const reason = `"${(r.reason || '').replace(/"/g, '""')}"`;
      const status = `"${r.status || ''}"`;

      return [code, name, dept, type, start, end, duration, reason, status].join(',');
    });

    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `selorax_leave_requests_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success('Leave report exported to CSV!');
  };

  const statusTabs: { key: typeof statusFilter; label: string; count: number }[] = [
    { key: 'ALL', label: 'All', count: counts.all },
    { key: 'PENDING', label: 'Pending', count: counts.pending },
    { key: 'APPROVED', label: 'Approved', count: counts.approved },
    { key: 'REJECTED', label: 'Rejected', count: counts.rejected },
  ];

  const selectClass =
    'h-9 rounded-md border border-input bg-card px-3 text-sm text-foreground shadow-xs cursor-pointer transition-colors focus-visible:outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/20';

  return (
    <div className="space-y-6">
      {/* Quota balances */}
      <LeaveBalanceCards
        balances={initialBalances}
        canManage={canApprove}
        onRefresh={() => window.location.reload()}
      />

      {/* Toolbar */}
      <div className="flex flex-col gap-4 p-4 sm:p-5 rounded-md border bg-card shadow-xs">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <h2 className="text-base font-semibold text-foreground flex items-center gap-2">
            <span>Leave Applications</span>
            <span className="px-1.5 py-0.5 rounded-sm text-xs font-medium tabular-nums bg-muted text-muted-foreground">
              {filteredRequests.length}
            </span>
          </h2>

          {/* Status filter */}
          <div
            role="group"
            aria-label="Filter by status"
            className="flex items-center gap-0.5 p-0.5 rounded-md bg-muted border overflow-x-auto scrollbar-none max-w-full"
          >
            {statusTabs.map((t) => (
              <button
                key={t.key}
                type="button"
                onClick={() => setStatusFilter(t.key)}
                aria-pressed={statusFilter === t.key}
                className={cn(
                  'h-8 px-3 rounded-sm text-xs font-medium transition-colors whitespace-nowrap cursor-pointer',
                  statusFilter === t.key
                    ? 'bg-card text-foreground shadow-xs ring-1 ring-border'
                    : 'text-muted-foreground hover:text-foreground'
                )}
              >
                {t.label} <span className="tabular-nums">({t.count})</span>
              </button>
            ))}
          </div>

          <Button onClick={() => setRequestOpen(true)} className="shrink-0">
            <Plus className="size-4" />
            Apply for Leave
          </Button>
        </div>

        {/* Search, type filter & export */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-4 border-t">
          <div className="flex items-center gap-2 flex-1">
            <div className="relative flex-1 max-w-sm">
              <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 size-4 text-muted-foreground pointer-events-none" />
              <Input
                type="text"
                placeholder="Search by staff, ID or reason..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                aria-label="Search leave applications"
                className="pl-8"
              />
            </div>

            <select
              value={leaveTypeFilter}
              onChange={(e) => setLeaveTypeFilter(e.target.value)}
              aria-label="Leave type"
              className={cn(selectClass, 'min-w-0')}
            >
              <option value="">All Leave Types</option>
              {leaveTypes.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </select>
          </div>

          <Button
            type="button"
            variant="outline"
            onClick={handleExportCSV}
            className="shrink-0 self-end sm:self-auto"
            title="Download CSV leave report"
          >
            <Download className="size-4" />
            <span>Export CSV</span>
          </Button>
        </div>
      </div>

      {/* Applications — desktop table */}
      <div className="hidden md:block">
        <div className="rounded-md border bg-card overflow-hidden shadow-xs">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="pl-5">Employee</TableHead>
                <TableHead>Leave type</TableHead>
                <TableHead>Period</TableHead>
                <TableHead>Duration</TableHead>
                <TableHead>Reason</TableHead>
                <TableHead>Status</TableHead>
                {canApprove && <TableHead className="pr-5 text-right">Actions</TableHead>}
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredRequests.length === 0 ? (
                <TableRow className="hover:bg-transparent">
                  <TableCell colSpan={7} className="h-44 text-center">
                    <div className="flex flex-col items-center justify-center gap-1">
                      <Clock className="size-6 text-muted-foreground mb-1" />
                      <p className="font-semibold text-sm text-foreground">No leave applications found</p>
                      <p className="text-sm text-muted-foreground max-w-sm">
                        No requests match your current filters. Click "Apply for Leave" to submit a new request.
                      </p>
                    </div>
                  </TableCell>
                </TableRow>
              ) : (
                filteredRequests.map((req) => {
                  const fullName = `${req.employee?.firstName || ''} ${req.employee?.lastName || ''}`;
                  const initials = `${req.employee?.firstName?.[0] || ''}${req.employee?.lastName?.[0] || ''}`;
                  const st = leaveStatus(req.status);

                  return (
                    <TableRow key={req.id}>
                      <TableCell className="pl-5">
                        <div className="flex items-center gap-3">
                          <Avatar initials={initials || 'EM'} size="sm" />
                          <div className="min-w-0">
                            <p className="font-medium text-sm text-foreground truncate">
                              {fullName || 'Staff Member'}
                            </p>
                            <span className="text-xs tabular-nums text-muted-foreground">
                              {req.employee?.employeeCode}
                            </span>
                          </div>
                        </div>
                      </TableCell>

                      <TableCell>
                        <Badge variant="secondary">{req.leaveType?.name || 'General'}</Badge>
                      </TableCell>

                      <TableCell className="text-sm text-foreground whitespace-nowrap">
                        {formatDate(req.startDate)} – {formatDate(req.endDate)}
                      </TableCell>

                      <TableCell className="text-sm font-medium tabular-nums text-foreground whitespace-nowrap">
                        {req.duration || 1} {req.duration === 1 ? 'day' : 'days'}
                      </TableCell>

                      <TableCell className="max-w-[220px]">
                        <p className="text-sm text-muted-foreground truncate" title={req.reason}>
                          {req.reason || 'No details provided'}
                        </p>
                      </TableCell>

                      <TableCell>
                        <Badge variant={st.variant}>{st.label}</Badge>
                      </TableCell>

                      {canApprove && (
                        <TableCell className="pr-5 text-right">
                          {req.status === 'PENDING' ? (
                            <div className="flex items-center justify-end gap-1.5">
                              <Button
                                size="sm"
                                variant="outline"
                                disabled={reviewingId === req.id}
                                onClick={() => handleReview(req.id, 'APPROVED')}
                                title="Approve Request"
                              >
                                <Check className="size-3.5 text-emerald-600 dark:text-emerald-400" />
                                Approve
                              </Button>
                              <Button
                                size="sm"
                                variant="outline"
                                disabled={reviewingId === req.id}
                                onClick={() => handleReview(req.id, 'REJECTED')}
                                className="w-8 px-0 text-rose-700 dark:text-rose-300 hover:bg-rose-50 dark:hover:bg-rose-500/10"
                                title="Reject Request"
                                aria-label="Reject request"
                              >
                                <X className="size-3.5" />
                              </Button>
                            </div>
                          ) : (
                            <span className="text-xs text-muted-foreground">Reviewed</span>
                          )}
                        </TableCell>
                      )}
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </div>
      </div>

      {/* Applications — mobile cards */}
      <div className="block md:hidden space-y-3">
        {filteredRequests.length === 0 ? (
          <div className="rounded-md border bg-card p-8 text-center">
            <Clock className="size-6 mx-auto mb-2 text-muted-foreground" />
            <p className="font-semibold text-sm text-foreground">No leave applications found</p>
            <p className="text-sm text-muted-foreground mt-0.5">
              Click "Apply for Leave" to create a new request.
            </p>
          </div>
        ) : (
          filteredRequests.map((req) => {
            const fullName = `${req.employee?.firstName || ''} ${req.employee?.lastName || ''}`;
            const initials = `${req.employee?.firstName?.[0] || ''}${req.employee?.lastName?.[0] || ''}`;
            const st = leaveStatus(req.status);

            return (
              <div key={req.id} className="rounded-md border bg-card p-4 shadow-xs space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <Avatar initials={initials || 'EM'} size="sm" />
                    <div className="min-w-0">
                      <p className="font-medium text-sm text-foreground truncate">
                        {fullName || 'Staff Member'}
                      </p>
                      <span className="text-xs tabular-nums text-muted-foreground">
                        {req.employee?.employeeCode}
                      </span>
                    </div>
                  </div>

                  <Badge variant={st.variant} className="shrink-0">
                    {st.label}
                  </Badge>
                </div>

                <div className="p-3 rounded-sm bg-muted/60 space-y-1 text-sm">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-medium text-foreground">{req.leaveType?.name || 'Leave'}</span>
                    <span className="font-medium tabular-nums text-foreground">
                      {req.duration || 1} {req.duration === 1 ? 'day' : 'days'}
                    </span>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {formatDate(req.startDate)} – {formatDate(req.endDate)}
                  </p>
                </div>

                {req.reason && <p className="text-sm text-foreground">"{req.reason}"</p>}

                {canApprove && req.status === 'PENDING' && (
                  <div className="flex items-center gap-2 pt-3 border-t">
                    <Button
                      disabled={reviewingId === req.id}
                      onClick={() => handleReview(req.id, 'APPROVED')}
                      className="flex-1"
                    >
                      <Check className="size-4" />
                      Approve
                    </Button>
                    <Button
                      variant="outline"
                      disabled={reviewingId === req.id}
                      onClick={() => handleReview(req.id, 'REJECTED')}
                      className="flex-1 text-rose-700 dark:text-rose-300 hover:bg-rose-50 dark:hover:bg-rose-500/10"
                    >
                      <X className="size-4" />
                      Reject
                    </Button>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      <LeaveRequestModal
        open={requestOpen}
        onOpenChange={setRequestOpen}
        leaveTypes={leaveTypes}
        onSuccess={handleRefresh}
      />
    </div>
  );
}
