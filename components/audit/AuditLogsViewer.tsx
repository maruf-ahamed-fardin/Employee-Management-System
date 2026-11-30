'use client';

import React, { useState, useMemo } from 'react';
import Link from 'next/link';
import { ScrollText, Search, ArrowRight } from 'lucide-react';
import { Input } from '@/components/ui/input';

export interface AuditItem {
  id: string;
  action: string;
  entityType: string;
  entityId: string | null;
  actor: {
    id: string | null;
    name: string;
    email?: string | null;
  };
  changedFields: string[];
  before: any;
  after: any;
  ip: string | null;
  userAgent: string | null;
  createdAt: string;
}

// Entity type is a category, not a status: one neutral tag style for all.
const ENTITY_BADGES: Record<string, string> = {};

function formatAction(action: string): string {
  const parts = action.split('.');
  if (parts.length === 2) {
    return `${parts[1].toUpperCase()} ${parts[0].toUpperCase()}`;
  }
  return action.toUpperCase();
}

function formatDate(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  });
}

export function AuditLogsViewer({ initialLogs }: { initialLogs: AuditItem[] }) {
  const [search, setSearch] = useState('');
  const [entityFilter, setEntityFilter] = useState('ALL');

  const filteredLogs = useMemo(() => {
    return initialLogs.filter((log) => {
      if (entityFilter !== 'ALL' && log.entityType.toLowerCase() !== entityFilter.toLowerCase()) {
        return false;
      }
      if (search.trim()) {
        const q = search.toLowerCase();
        const matchAction = log.action.toLowerCase().includes(q);
        const matchActor = log.actor.name.toLowerCase().includes(q);
        const matchEntity = log.entityType.toLowerCase().includes(q);
        const matchIp = log.ip?.toLowerCase().includes(q);
        const matchField = log.changedFields.some((f) => f.toLowerCase().includes(q));
        if (!matchAction && !matchActor && !matchEntity && !matchIp && !matchField) {
          return false;
        }
      }
      return true;
    });
  }, [initialLogs, search, entityFilter]);

  const entities = ['ALL', 'employee', 'leave', 'department', 'role', 'user'];

  return (
    <div className="space-y-5">
      {/* Search & Filter Bar */}
      <div className="rounded-md border bg-card p-3 shadow-xs sm:p-4">
        <div className="flex flex-col items-center gap-3 lg:flex-row">
          <div className="relative w-full flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search audit trail by actor, action verb, or changed field name..."
              className="h-9 pl-9 text-sm"
            />
          </div>

          <div className="flex w-full items-center gap-0.5 overflow-x-auto rounded-md border bg-muted p-0.5 scrollbar-none lg:w-auto">
            {entities.map((ent) => (
              <button
                key={ent}
                type="button"
                aria-pressed={entityFilter === ent}
                onClick={() => setEntityFilter(ent)}
                className={`h-8 whitespace-nowrap rounded-sm px-3 text-xs font-medium transition-colors ${
                  entityFilter === ent
                    ? 'bg-card text-foreground shadow-xs ring-1 ring-border'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                {ent === 'ALL' ? 'All Entities' : ent.charAt(0).toUpperCase() + ent.slice(1)}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Audit Log Entries List */}
      <div className="overflow-hidden rounded-md border bg-card shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b px-4 py-3 sm:px-6">
          <h2 className="text-sm font-semibold text-foreground">
            Immutable Audit Trail <span className="font-normal tabular-nums text-muted-foreground">({filteredLogs.length} events)</span>
          </h2>
          <span className="text-xs text-muted-foreground">Chronological (Latest First)</span>
        </div>

        {filteredLogs.length === 0 ? (
          <div className="p-12 text-center">
            <ScrollText className="mx-auto mb-3 size-6 text-muted-foreground" />
            <h4 className="text-sm font-semibold text-foreground">No audit entries found</h4>
            <p className="mt-1 text-sm text-muted-foreground">
              Try adjusting your search terms or clearing the entity filter.
            </p>
          </div>
        ) : (
          <ul className="divide-y">
            {filteredLogs.map((log) => {
              const badgeClass =
                ENTITY_BADGES[log.entityType.toLowerCase()] ||
                'border-border bg-muted text-muted-foreground';

              return (
                <li
                  key={log.id}
                  className="relative flex flex-col items-start justify-between gap-3 px-4 py-3.5 transition-colors hover:bg-muted/50 sm:flex-row sm:items-center sm:px-6"
                >
                  <div className="flex min-w-0 flex-1 items-start gap-3">
                    <span className="grid size-8 shrink-0 place-items-center rounded-full bg-accent text-xs font-semibold text-accent-foreground">
                      {log.actor.name.charAt(0).toUpperCase()}
                    </span>

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-semibold text-foreground">{log.actor.name}</span>
                        <span className="text-sm text-muted-foreground">performed</span>
                        <span className="rounded-sm bg-accent px-1.5 py-0.5 font-mono text-xs font-medium text-accent-foreground">
                          {log.action}
                        </span>
                        <span
                          className={`rounded-sm border px-1.5 py-0.5 text-xs font-medium ${badgeClass}`}
                        >
                          {log.entityType}
                        </span>
                      </div>

                      <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                        <time className="tabular-nums">{formatDate(log.createdAt)}</time>
                        {log.ip && (
                          <>
                            <span aria-hidden>·</span>
                            <span className="font-mono text-xs">{log.ip}</span>
                          </>
                        )}
                        {log.changedFields.length > 0 && (
                          <span className="inline-flex flex-wrap items-center gap-1 text-foreground">
                            <span aria-hidden className="text-muted-foreground">·</span>
                            {log.changedFields.length}{' '}
                            {log.changedFields.length === 1 ? 'field modified' : 'fields modified'}:{' '}
                            <span className="font-mono text-xs text-muted-foreground">
                              {log.changedFields.slice(0, 3).join(', ')}
                              {log.changedFields.length > 3 ? '...' : ''}
                            </span>
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <Link
                    href={`/audit-logs/${log.id}`}
                    className="inline-flex h-8 shrink-0 items-center gap-1 self-end rounded-sm px-2 text-sm font-medium text-brand-blue transition-colors hover:bg-muted sm:self-auto"
                  >
                    <span>View Diff</span>
                    <ArrowRight className="size-3.5" />
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}
