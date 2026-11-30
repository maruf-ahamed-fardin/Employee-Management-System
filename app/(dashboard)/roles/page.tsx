import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { prisma } from '@/lib/prisma';
import { RoleEditor } from '@/components/roles/RoleEditor';
import { Users } from 'lucide-react';

export const metadata: Metadata = {
  title: 'Roles & Permissions - SeloraX EMS',
  description: 'Manage roles and configure granular permission scopes across all organizational modules.',
};

export default async function RolesPage({
  searchParams,
}: {
  searchParams: Promise<{ role?: string }>;
}) {
  const { role: requestedRoleKey } = await searchParams;

  const [rolesData, catalogueData] = await Promise.all([
    prisma.role.findMany({
      include: {
        permissions: {
          include: { permission: true },
        },
        _count: {
          select: { users: true },
        },
      },
      orderBy: { createdAt: 'asc' },
    }),
    prisma.permission.findMany({
      orderBy: [{ module: 'asc' }, { key: 'asc' }],
    }),
  ]);

  const roles = rolesData.map((role) => {
    const permMap: Record<string, string> = {};
    for (const rp of role.permissions) {
      permMap[rp.permission.key] = rp.scope;
    }
    return {
      id: role.id,
      key: role.key,
      name: role.name,
      description: role.description,
      isSystem: role.isSystem,
      userCount: role._count.users,
      permissions: permMap,
      editable: role.key !== 'super_admin',
    };
  });

  const activeRole =
    roles.find((r) => r.key === requestedRoleKey) ||
    roles.find((r) => r.editable) ||
    roles[0];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold tracking-tight text-foreground sm:text-2xl">
          Roles & Access Permissions
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Define access levels across the platform. Scopes control data visibility: <strong>Own</strong> (individual), <strong>Team</strong> (manager’s direct reports), or <strong>Everyone</strong> (organization-wide).
        </p>
      </div>

      {/* Role Navigation Tabs */}
      <nav aria-label="Roles" className="flex items-center gap-5 overflow-x-auto border-b scrollbar-none">
        {roles.map((r) => {
          const isSelected = r.id === activeRole?.id;
          return (
            <Link
              key={r.id}
              href={`/roles?role=${r.key}`}
              className={`-mb-px inline-flex h-10 shrink-0 items-center gap-2 border-b-2 text-sm font-medium transition-colors ${
                isSelected
                  ? 'border-primary text-foreground dark:border-indigo-300'
                  : 'border-transparent text-muted-foreground hover:border-border hover:text-foreground'
              }`}
            >
              <span>{r.name}</span>
              <span
                className={`rounded-sm px-1.5 py-0.5 text-xs tabular-nums ${
                  isSelected ? 'bg-accent text-accent-foreground' : 'bg-muted text-muted-foreground'
                }`}
              >
                {r.userCount} {r.userCount === 1 ? 'user' : 'users'}
              </span>
            </Link>
          );
        })}
      </nav>

      {/* Selected Role Meta */}
      {activeRole && (
        <div className="flex flex-col gap-3 rounded-md border bg-card p-4 shadow-xs sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-0.5">
            <h2 className="flex flex-wrap items-baseline gap-2 text-base font-semibold text-foreground">
              <span>{activeRole.name}</span>
              <span className="font-mono text-xs font-normal text-muted-foreground">
                ({activeRole.key})
              </span>
            </h2>
            {activeRole.description && (
              <p className="text-sm text-muted-foreground">{activeRole.description}</p>
            )}
          </div>

          <div className="flex shrink-0 items-center gap-2 text-sm text-muted-foreground">
            <Users className="size-4" />
            <span className="font-semibold text-foreground">{activeRole.userCount}</span>
            <span>active members assigned</span>
          </div>
        </div>
      )}

      {/* Matrix Editor */}
      {activeRole && (
        <RoleEditor key={activeRole.id} role={activeRole} catalogue={catalogueData} />
      )}
    </div>
  );
}
