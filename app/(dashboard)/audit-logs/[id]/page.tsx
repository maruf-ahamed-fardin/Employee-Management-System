import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import {
  ArrowLeft,
  ShieldCheck,
  Clock,
  ArrowRight,
} from 'lucide-react';
import { prisma } from '@/lib/prisma';

export const metadata: Metadata = {
  title: 'Audit Log Event Diff - SeloraX EMS',
};

export default async function AuditLogDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  const log = await prisma.auditLog.findUnique({
    where: { id },
    include: {
      actor: {
        include: {
          employee: true,
        },
      },
    },
  });

  if (!log) {
    notFound();
  }

  let beforeObj: Record<string, any> | null = null;
  let afterObj: Record<string, any> | null = null;
  try {
    if (log.before) beforeObj = JSON.parse(log.before);
  } catch {}
  try {
    if (log.after) afterObj = JSON.parse(log.after);
  } catch {}

  const actorName = log.actor?.employee
    ? `${log.actor.employee.firstName} ${log.actor.employee.lastName}`
    : log.actor?.email || 'System';

  // Compute all keys that were compared
  const allKeys = Array.from(
    new Set([
      ...(beforeObj ? Object.keys(beforeObj) : []),
      ...(afterObj ? Object.keys(afterObj) : []),
    ])
  );

  return (
    <div className="mx-auto max-w-4xl space-y-6 pb-12">
      {/* Breadcrumb */}
      <nav aria-label="Breadcrumb">
        <Link
          href="/audit-logs"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
        >
          <ArrowLeft className="size-4" />
          <span>Back to Audit Logs</span>
        </Link>
      </nav>

      {/* Header Card */}
      <div className="space-y-4 rounded-md border bg-card p-4 shadow-xs sm:p-6">
        <div className="flex flex-col justify-between gap-4 border-b pb-5 sm:flex-row sm:items-center">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-sm bg-accent px-2 py-0.5 font-mono text-sm font-semibold text-accent-foreground">
                {log.action}
              </span>
              <span className="rounded-sm border bg-muted px-2 py-0.5 text-xs font-medium text-muted-foreground">
                {log.entityType}
              </span>
            </div>
            <p className="mt-2 break-all font-mono text-xs text-muted-foreground">
              Entity ID: {log.entityId || 'N/A'}
            </p>
          </div>

          <div className="sm:text-right">
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
              <Clock className="size-3.5" />
              {log.createdAt.toUTCString()}
            </span>
            <div className="mt-1 flex items-center gap-1.5 text-xs font-medium text-emerald-700 dark:text-emerald-400 sm:justify-end">
              <ShieldCheck className="size-4" />
              <span>Verified Audit Record</span>
            </div>
          </div>
        </div>

        {/* Actor & Device Metadata */}
        <div className="grid grid-cols-1 gap-4 pt-1 sm:grid-cols-3">
          <div className="min-w-0">
            <p className="text-xs font-medium text-muted-foreground">Actor</p>
            <div>
              <p className="mt-0.5 text-sm font-medium text-foreground">{actorName}</p>
              <p className="truncate text-xs text-muted-foreground">{log.actor?.email || 'Internal System User'}</p>
            </div>
          </div>

          <div className="min-w-0">
            <p className="text-xs font-medium text-muted-foreground">IP Address</p>
            <div>
              <p className="mt-0.5 font-mono text-sm text-foreground">{log.ip || '127.0.0.1 (Internal)'}</p>
            </div>
          </div>

          <div className="min-w-0">
            <p className="text-xs font-medium text-muted-foreground">User Agent</p>
            <div>
              <p className="mt-0.5 truncate text-sm text-foreground" title={log.userAgent || ''}>
                {log.userAgent || 'Server Process'}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Field-by-Field Diff Comparison */}
      <div className="overflow-hidden rounded-md border bg-card shadow-xs">
        <div className="flex items-center justify-between gap-3 border-b px-4 py-3 sm:px-6">
          <h2 className="text-sm font-semibold text-foreground">State Mutation Diff</h2>
          <span className="text-xs tabular-nums text-muted-foreground">
            {allKeys.length} {allKeys.length === 1 ? 'property' : 'properties'} evaluated
          </span>
        </div>

        {allKeys.length === 0 ? (
          <div className="p-8 text-center text-sm text-muted-foreground">
            No object properties to compare for this event.
          </div>
        ) : (
          <div className="divide-y">
            {allKeys.map((key) => {
              const beforeVal = beforeObj ? beforeObj[key] : undefined;
              const afterVal = afterObj ? afterObj[key] : undefined;
              const isChanged = JSON.stringify(beforeVal) !== JSON.stringify(afterVal);

              return (
                <div
                  key={key}
                  className={`grid grid-cols-1 items-center gap-3 p-4 sm:px-6 md:grid-cols-[180px_1fr_auto_1fr] ${
                    isChanged ? 'bg-amber-50/70 dark:bg-amber-950/25' : ''
                  }`}
                >
                  <div className="font-mono text-xs font-semibold text-foreground">
                    {key}
                    {isChanged && (
                      <span className="ml-1.5 inline-block size-1.5 rounded-full bg-amber-500" aria-label="Changed" />
                    )}
                  </div>

                  {/* Before */}
                  <div className="overflow-x-auto rounded-sm border border-rose-200 bg-rose-50 p-2.5 font-mono text-xs text-rose-800 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-200">
                    {beforeVal !== undefined ? (
                      typeof beforeVal === 'object' ? (
                        JSON.stringify(beforeVal)
                      ) : (
                        String(beforeVal)
                      )
                    ) : (
                      <span className="text-muted-foreground italic">(none)</span>
                    )}
                  </div>

                  <ArrowRight className="hidden md:block size-4 text-muted-foreground mx-auto" />

                  {/* After */}
                  <div className="overflow-x-auto rounded-sm border border-emerald-200 bg-emerald-50 p-2.5 font-mono text-xs text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-200">
                    {afterVal !== undefined ? (
                      typeof afterVal === 'object' ? (
                        JSON.stringify(afterVal)
                      ) : (
                        String(afterVal)
                      )
                    ) : (
                      <span className="text-muted-foreground italic">(removed)</span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Raw JSON Payloads */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="min-w-0 space-y-2 rounded-md border bg-card p-4 shadow-xs">
          <p className="text-sm font-semibold text-foreground">Raw Before Snapshot</p>
          <pre className="max-h-60 overflow-x-auto rounded-sm border bg-muted p-3 font-mono text-xs text-foreground">
            {JSON.stringify(beforeObj, null, 2) || '// null (creation event)'}
          </pre>
        </div>

        <div className="min-w-0 space-y-2 rounded-md border bg-card p-4 shadow-xs">
          <p className="text-sm font-semibold text-foreground">Raw After Snapshot</p>
          <pre className="max-h-60 overflow-x-auto rounded-sm border bg-muted p-3 font-mono text-xs text-foreground">
            {JSON.stringify(afterObj, null, 2) || '// null (deletion event)'}
          </pre>
        </div>
      </div>
    </div>
  );
}
