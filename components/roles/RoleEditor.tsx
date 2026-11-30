'use client';

import React, { useState, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { Lock, RotateCcw, Save } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';

export interface PermissionCatalogueItem {
  id: string;
  key: string;
  module: string;
  description: string;
}

export interface RoleModelItem {
  id: string;
  key: string;
  name: string;
  description: string | null;
  isSystem: boolean;
  userCount: number;
  permissions: Record<string, string>;
  editable: boolean;
}

const SCOPES = [
  { value: 'NONE', label: 'No Access', desc: 'Forbidden' },
  { value: 'OWN', label: 'Own', desc: 'Own record only' },
  { value: 'TEAM', label: 'Team', desc: 'Direct reports' },
  { value: 'ALL', label: 'Everyone', desc: 'Whole organization' },
];

export function RoleEditor({
  role,
  catalogue,
}: {
  role: RoleModelItem;
  catalogue: PermissionCatalogueItem[];
}) {
  const router = useRouter();
  const [grants, setGrants] = useState<Record<string, string>>({ ...role.permissions });
  const [saving, setSaving] = useState(false);

  // Group by module
  const modules = useMemo(() => {
    const map = new Map<string, PermissionCatalogueItem[]>();
    for (const p of catalogue) {
      const list = map.get(p.module) || [];
      list.push(p);
      map.set(p.module, list);
    }
    return Array.from(map.entries());
  }, [catalogue]);

  // Changed keys
  const changed = useMemo(() => {
    const keys = new Set([...Object.keys(role.permissions), ...Object.keys(grants)]);
    const diffs: string[] = [];
    for (const k of keys) {
      const orig = role.permissions[k] || 'NONE';
      const cur = grants[k] || 'NONE';
      if (orig !== cur) diffs.push(k);
    }
    return diffs;
  }, [role.permissions, grants]);

  const handleScopeChange = (key: string, scope: string) => {
    if (!role.editable) return;
    setGrants((prev) => {
      const next = { ...prev };
      if (scope === 'NONE') {
        delete next[key];
      } else {
        next[key] = scope;
      }
      return next;
    });
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const res = await fetch(`/api/roles/${role.id}/permissions`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ permissions: grants }),
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || 'Failed to update permissions');
      }

      toast.success(`${role.name}: ${changed.length} permissions updated.`);
      router.refresh();
    } catch (e: any) {
      toast.error(e.message || 'Could not save permissions.');
    } finally {
      setSaving(false);
    }
  };

  const handleReset = () => {
    setGrants({ ...role.permissions });
  };

  return (
    <div className="space-y-6">
      {!role.editable && (
        <div className="flex items-start gap-3 rounded-md border bg-card p-4 shadow-xs">
          <Lock className="mt-0.5 size-4 text-muted-foreground" />
          <div>
            <p className="text-sm font-semibold text-foreground">Super Admin Full System Privileges</p>
            <p className="mt-0.5 text-sm text-muted-foreground">
              Super Admin always holds every permission organization-wide so administrative control is never lost.
            </p>
          </div>
        </div>
      )}

      {modules.map(([moduleName, perms]) => (
        <section
          key={moduleName}
          className="overflow-hidden rounded-md border bg-card shadow-xs"
        >
          <div className="flex items-center justify-between border-b bg-muted/60 px-4 py-2.5 sm:px-5">
            <h3 className="text-sm font-semibold capitalize text-foreground">
              {moduleName.replaceAll('_', ' ')}
            </h3>
            <span className="text-xs tabular-nums text-muted-foreground">
              {perms.length} actions
            </span>
          </div>

          <div className="divide-y">
            {perms.map((p) => {
              const currentScope = grants[p.key] || 'NONE';
              const isEdited = changed.includes(p.key);

              return (
                <div
                  key={p.key}
                  className={`flex flex-col items-start justify-between gap-3 px-4 py-3 transition-colors sm:flex-row sm:items-center sm:px-5 ${
                    isEdited ? 'bg-amber-50/70 dark:bg-amber-950/25' : ''
                  }`}
                >
                  <div className="min-w-0 flex-1">
                    <p className="flex items-center gap-1.5 text-sm font-medium text-foreground">
                      <span>{p.description}</span>
                      {isEdited && (
                        <span className="size-1.5 rounded-full bg-amber-500" title="Modified" aria-label="Modified" />
                      )}
                    </p>
                    <p className="font-mono text-xs text-muted-foreground">{p.key}</p>
                  </div>

                  <div className="flex max-w-full shrink-0 items-center gap-0.5 overflow-x-auto rounded-md border bg-muted p-0.5">
                    {SCOPES.map((s) => {
                      const selected = currentScope === s.value;
                      return (
                        <button
                          key={s.value}
                          type="button"
                          disabled={!role.editable || saving}
                          onClick={() => handleScopeChange(p.key, s.value)}
                          className={`h-7 whitespace-nowrap rounded-sm px-2.5 text-xs font-medium transition-colors ${
                            selected
                              ? s.value === 'NONE'
                                ? 'bg-card text-foreground shadow-xs ring-1 ring-border'
                                : 'bg-primary text-primary-foreground shadow-xs'
                              : 'text-muted-foreground hover:bg-card hover:text-foreground'
                          } ${!role.editable ? 'cursor-not-allowed opacity-60' : 'cursor-pointer'}`}
                          title={s.desc}
                        >
                          {s.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      ))}

      {role.editable && (
        <div className="sticky bottom-4 z-20 flex items-center justify-between gap-3 rounded-md border bg-popover p-3 shadow-lg">
          <div className="text-sm">
            {changed.length === 0 ? (
              <span className="text-muted-foreground">All permissions up to date</span>
            ) : (
              <span className="font-medium text-amber-700 dark:text-amber-400">
                {changed.length} {changed.length === 1 ? 'change' : 'changes'} not saved
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              size="sm"
              onClick={handleReset}
              disabled={saving || changed.length === 0}
            >
              <RotateCcw className="mr-1 size-3.5" />
              Undo
            </Button>

            <Button
              size="sm"
              onClick={handleSave}
              disabled={saving || changed.length === 0}
            >
              <Save className="mr-1 size-3.5" />
              Save {role.name}
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
