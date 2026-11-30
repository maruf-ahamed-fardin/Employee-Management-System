'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Inbox, MessageSquare, Loader2, Check, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';

export interface LeaveRequestRow {
  id: string;
  employeeId: string;
  employeeName: string;
  department: string;
  leaveType: string;
  startDate: string;
  endDate: string;
  days: number;
  reason: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED' | 'CANCELLED';
  reviewNote?: string | null;
  reviewedAt?: string | null;
  createdAt: string;
}

const STATUS_VARIANT = {
  PENDING: 'warning',
  APPROVED: 'success',
  REJECTED: 'destructive',
  CANCELLED: 'secondary',
} as const;

const STATUS_LABEL: Record<LeaveRequestRow['status'], string> = {
  PENDING: 'Pending',
  APPROVED: 'Approved',
  REJECTED: 'Rejected',
  CANCELLED: 'Cancelled',
};

export function LeaveRequestsClient({
  initialRequests,
}: {
  initialRequests: LeaveRequestRow[];
}) {
  const [requests, setRequests] = useState<LeaveRequestRow[]>(initialRequests);
  const [view, setView] = useState<'WAITING' | 'APPROVED' | 'REJECTED' | 'ALL'>('WAITING');
  const [activeReviewId, setActiveReviewId] = useState<string | null>(null);
  const [reviewNote, setReviewNote] = useState('');
  const [processing, setProcessing] = useState(false);

  const filtered = requests.filter((r) => {
    if (view === 'WAITING') return r.status === 'PENDING';
    if (view === 'APPROVED') return r.status === 'APPROVED';
    if (view === 'REJECTED') return r.status === 'REJECTED';
    return true;
  });

  const waitingCount = requests.filter((r) => r.status === 'PENDING').length;

  const handleAction = async (id: string, action: 'approve' | 'reject') => {
    setProcessing(true);
    try {
      const res = await fetch(`/api/leave/requests/${id}/${action}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reviewNote }),
      });

      if (!res.ok) throw new Error(`Failed to ${action} leave request`);

      toast.success(`Request ${action === 'approve' ? 'approved' : 'rejected'} successfully`);
      setRequests((prev) =>
        prev.map((r) =>
          r.id === id
            ? {
                ...r,
                status: action === 'approve' ? 'APPROVED' : 'REJECTED',
                reviewNote,
              }
            : r
        )
      );
      setActiveReviewId(null);
      setReviewNote('');
    } catch (e: any) {
      toast.error(e.message || 'Operation failed');
    } finally {
      setProcessing(false);
    }
  };

  const tabs: { key: typeof view; label: string; count?: number }[] = [
    { key: 'WAITING', label: 'Waiting for you', count: waitingCount },
    { key: 'APPROVED', label: 'Approved' },
    { key: 'REJECTED', label: 'Rejected' },
    { key: 'ALL', label: `All requests (${requests.length})` },
  ];

  return (
    <div className="space-y-6">
      {/* Views navigation */}
      <div role="tablist" className="flex items-center gap-1 border-b overflow-x-auto scrollbar-none">
        {tabs.map((t) => (
          <button
            key={t.key}
            type="button"
            role="tab"
            aria-selected={view === t.key}
            onClick={() => setView(t.key)}
            className={`-mb-px inline-flex items-center gap-2 h-10 px-3 border-b-2 text-sm font-medium whitespace-nowrap transition-colors cursor-pointer ${
              view === t.key
                ? 'border-primary text-foreground'
                : 'border-transparent text-muted-foreground hover:text-foreground'
            }`}
          >
            <span>{t.label}</span>
            {Boolean(t.count) && (
              <span className="rounded-sm bg-orange-500 text-white px-1.5 text-xs font-semibold tabular-nums">
                {t.count}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* Requests list */}
      {filtered.length === 0 ? (
        <div className="rounded-md border border-dashed p-12 text-center bg-card">
          <Inbox className="size-6 text-muted-foreground mx-auto mb-3" />
          <h3 className="text-base font-semibold text-foreground">
            {view === 'WAITING' ? 'No pending requests waiting for your decision' : 'No requests here'}
          </h3>
          <p className="text-sm text-muted-foreground mt-1">
            {view === 'WAITING'
              ? 'New leave applications from team members will appear here.'
              : 'Check back later or adjust active status filters.'}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((req) => (
            <article
              key={req.id}
              className="rounded-md border bg-card p-4 sm:p-5 shadow-xs transition-colors hover:border-slate-300 dark:hover:border-slate-600 space-y-4"
            >
              <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
                <div className="flex items-start gap-3 min-w-0 flex-1">
                  <div className="size-10 rounded-full bg-accent text-accent-foreground font-semibold flex items-center justify-center text-sm shrink-0">
                    {req.employeeName.slice(0, 2).toUpperCase()}
                  </div>

                  <div className="min-w-0 flex-1 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                      <Link
                        href={`/employees/${req.employeeId}`}
                        className="text-sm font-semibold text-foreground hover:underline underline-offset-4"
                      >
                        {req.employeeName}
                      </Link>
                      <span className="text-sm text-muted-foreground">· {req.department}</span>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 text-sm">
                      <Badge variant="secondary">{req.leaveType}</Badge>
                      <span className="tabular-nums text-muted-foreground">
                        {req.startDate} to {req.endDate}
                      </span>
                      <span className="font-medium text-foreground">
                        ({req.days} {req.days === 1 ? 'day' : 'days'})
                      </span>
                    </div>

                    <p className="text-sm text-foreground pt-0.5">&ldquo;{req.reason}&rdquo;</p>

                    {req.reviewNote && (
                      <p className="text-sm text-foreground bg-muted px-3 py-2 rounded-sm mt-2 inline-block">
                        <span className="font-medium">Review note:</span>{' '}
                        <span className="text-muted-foreground">{req.reviewNote}</span>
                      </p>
                    )}
                  </div>
                </div>

                {/* Status & actions */}
                <div className="flex flex-row md:flex-col items-center md:items-end justify-between gap-2.5 shrink-0">
                  <Badge variant={STATUS_VARIANT[req.status]}>{STATUS_LABEL[req.status]}</Badge>

                  {req.status === 'PENDING' && (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        setActiveReviewId(activeReviewId === req.id ? null : req.id);
                      }}
                    >
                      <MessageSquare className="size-3.5" />
                      <span>Decide</span>
                    </Button>
                  )}
                </div>
              </div>

              {/* Decision box */}
              {activeReviewId === req.id && (
                <div className="rounded-sm border bg-muted/60 p-4 space-y-3">
                  <div className="space-y-1.5">
                    <label className="text-sm font-medium text-foreground">
                      Decision note / comments (optional)
                    </label>
                    <Input
                      value={reviewNote}
                      onChange={(e) => setReviewNote(e.target.value)}
                      placeholder="e.g. Approved. Please hand over pending tasks."
                    />
                  </div>

                  <div className="flex flex-wrap items-center justify-end gap-2">
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => setActiveReviewId(null)}
                    >
                      Cancel
                    </Button>

                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={processing}
                      onClick={() => handleAction(req.id, 'reject')}
                      className="text-rose-700 dark:text-rose-300 border-rose-300 dark:border-rose-800 hover:bg-rose-50 dark:hover:bg-rose-500/10"
                    >
                      {processing ? <Loader2 className="size-3.5 animate-spin" /> : <X className="size-3.5" />}
                      Reject Request
                    </Button>

                    <Button
                      type="button"
                      size="sm"
                      disabled={processing}
                      onClick={() => handleAction(req.id, 'approve')}
                    >
                      {processing ? <Loader2 className="size-3.5 animate-spin" /> : <Check className="size-3.5" />}
                      Approve Request
                    </Button>
                  </div>
                </div>
              )}
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
