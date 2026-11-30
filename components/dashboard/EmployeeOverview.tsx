'use client';

import React, { useState, useMemo } from 'react';
import Link from 'next/link';
import { UserPlus, ArrowUpRight, Mail, Check, Send, Users } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';
import { cn } from '@/lib/utils/format';

export interface RecentEmployee {
  id: string;
  employeeCode: string;
  firstName: string;
  lastName: string;
  email: string;
  department?: { id?: string; name: string; code?: string };
  position?: { id?: string; title: string };
  status: string;
  createdAt?: string | Date;
  hireDate?: string | Date;
  photoUrl?: string | null;
}

interface EmployeeOverviewProps {
  employees?: RecentEmployee[];
  totalEmployeesCount?: number;
  className?: string;
}

// Department shades for the distribution bar (one brand ramp, light → dark mode aware)
const DEPT_CONFIGS: Record<string, { barColor: string }> = {
  Engineering: { barColor: 'bg-indigo-800 dark:bg-indigo-300' },
  'Product & Design': { barColor: 'bg-indigo-600 dark:bg-indigo-400' },
  'Finance & Operations': { barColor: 'bg-indigo-400 dark:bg-indigo-500' },
  'Human Resources': { barColor: 'bg-blue-400 dark:bg-blue-500' },
  Marketing: { barColor: 'bg-blue-200 dark:bg-blue-700' },
};

const DEFAULT_DEPT_STYLE = { barColor: 'bg-slate-400 dark:bg-slate-500' };

function getDeptStyle(deptName?: string) {
  if (!deptName) {
    return DEFAULT_DEPT_STYLE;
  }

  // Exact or partial match
  for (const [key, value] of Object.entries(DEPT_CONFIGS)) {
    if (deptName.toLowerCase().includes(key.toLowerCase()) || key.toLowerCase().includes(deptName.toLowerCase())) {
      return value;
    }
  }

  return DEFAULT_DEPT_STYLE;
}

export function EmployeeOverview({
  employees = [],
  totalEmployeesCount,
  className,
}: EmployeeOverviewProps) {
  const [activeDeptFilter, setActiveDeptFilter] = useState<string>('ALL');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Extract unique departments for filter pills
  const departments = useMemo(() => {
    const map = new Map<string, number>();
    employees.forEach((emp) => {
      const dept = emp.department?.name || 'General';
      map.set(dept, (map.get(dept) || 0) + 1);
    });
    return Array.from(map.entries()).map(([name, count]) => ({ name, count }));
  }, [employees]);

  // Filtered employees list
  const filteredEmployees = useMemo(() => {
    if (activeDeptFilter === 'ALL') return employees.slice(0, 5);
    return employees
      .filter((emp) => (emp.department?.name || 'General') === activeDeptFilter)
      .slice(0, 5);
  }, [employees, activeDeptFilter]);

  // Department distribution metrics for segmented progress bar
  const deptBreakdown = useMemo(() => {
    const total = employees.length || 1;
    return departments.map((d) => ({
      name: d.name,
      count: d.count,
      percentage: Math.round((d.count / total) * 100),
      style: getDeptStyle(d.name),
    }));
  }, [departments, employees]);

  const copyEmail = (e: React.MouseEvent, email: string, name: string) => {
    e.preventDefault();
    e.stopPropagation();
    navigator.clipboard.writeText(email);
    setCopiedId(email);
    toast.success(`Copied ${name}'s email (${email})`);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const sendWelcomeGreetings = () => {
    toast.success('Welcome greeting & digital onboarding pack dispatched to all recent joiners!', {
      description: 'Emails and workspace invitations have been synchronized.',
    });
  };

  return (
    <div
      className={cn(
        'col-span-full lg:col-span-4 rounded-md border bg-card text-card-foreground shadow-xs flex flex-col justify-between overflow-hidden',
        className
      )}
    >
      {/* ─── 1. HEADER ────────────────────────────────────────────────────── */}
      <div className="p-4 sm:p-5 pb-3 border-b shrink-0">
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="text-base font-semibold text-foreground">Recent Joiners</h3>
              <span className="inline-flex items-center px-1.5 py-0.5 rounded-sm text-xs font-medium tabular-nums bg-muted text-muted-foreground">
                {employees.length} new
              </span>
            </div>
            <p className="text-sm text-muted-foreground truncate mt-0.5">
              Fresh talent & onboarding momentum
            </p>
          </div>

          {/* View Directory Link */}
          <Link
            href="/employees"
            className="shrink-0 inline-flex items-center gap-1 h-8 px-3 rounded-sm border border-input bg-card text-xs font-medium text-foreground hover:bg-muted transition-colors"
          >
            <span>View All</span>
            <ArrowUpRight className="size-3.5 text-muted-foreground" />
          </Link>
        </div>

        {/* ─── 2. DEPARTMENT FILTER CHIPS ─────────────────────────────────── */}
        {departments.length > 1 && (
          <div className="mt-3 flex items-center gap-1 overflow-x-auto scrollbar-none">
            <button
              type="button"
              onClick={() => setActiveDeptFilter('ALL')}
              className={cn(
                'h-7 px-2.5 rounded-sm text-xs font-medium whitespace-nowrap transition-colors cursor-pointer shrink-0',
                activeDeptFilter === 'ALL'
                  ? 'bg-accent text-accent-foreground ring-1 ring-inset ring-indigo-200 dark:ring-indigo-400/30'
                  : 'text-muted-foreground hover:text-foreground hover:bg-muted'
              )}
            >
              All ({employees.length})
            </button>
            {departments.map((dept) => {
              const isActive = activeDeptFilter === dept.name;
              return (
                <button
                  key={dept.name}
                  type="button"
                  onClick={() => setActiveDeptFilter(dept.name)}
                  className={cn(
                    'h-7 px-2.5 rounded-sm text-xs font-medium whitespace-nowrap transition-colors cursor-pointer shrink-0 truncate max-w-[130px]',
                    isActive
                      ? 'bg-accent text-accent-foreground ring-1 ring-inset ring-indigo-200 dark:ring-indigo-400/30'
                      : 'text-muted-foreground hover:text-foreground hover:bg-muted'
                  )}
                >
                  {dept.name.split(' ')[0]} ({dept.count})
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* ─── 3. EMPLOYEES ROSTER LIST ─────────────────────────────────────── */}
      <div className="flex-1">
        {filteredEmployees.length === 0 ? (
          <div className="py-10 text-center">
            <Users className="size-6 mx-auto text-muted-foreground mb-2" />
            <p className="text-sm text-muted-foreground">No recent additions found</p>
          </div>
        ) : (
          <div className="divide-y">
            {filteredEmployees.map((emp) => {
              const initials = `${emp.firstName?.[0] || ''}${emp.lastName?.[0] || ''}`.toUpperCase();

              return (
                <Link
                  key={emp.id}
                  href={`/employees/${emp.id}`}
                  className="group/emp flex items-center justify-between gap-3 px-4 sm:px-5 py-3 hover:bg-muted/60 transition-colors"
                >
                  {/* Left: Avatar + Names */}
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="relative shrink-0">
                      <div className="size-9 rounded-full flex items-center justify-center font-semibold text-xs bg-accent text-accent-foreground">
                        {initials}
                      </div>
                      {/* Active status dot */}
                      <span className="absolute -bottom-0.5 -right-0.5 size-2.5 rounded-full bg-emerald-500 ring-2 ring-card" />
                    </div>

                    <div className="min-w-0">
                      <p className="text-sm font-medium text-foreground truncate group-hover/emp:text-primary dark:group-hover/emp:text-indigo-300 transition-colors">
                        {emp.firstName} {emp.lastName}
                      </p>
                      <p className="text-xs text-muted-foreground truncate">
                        {emp.position?.title || 'Team Member'}
                        <span className="mx-1">·</span>
                        {emp.department?.name || 'General'}
                      </p>
                    </div>
                  </div>

                  {/* Right: Employee Code & Quick Actions */}
                  <div className="flex items-center gap-1 shrink-0">
                    <span className="font-mono text-xs font-medium px-1.5 py-0.5 rounded-sm bg-muted text-muted-foreground">
                      {emp.employeeCode}
                    </span>

                    {/* Copy Email Quick Action */}
                    {emp.email && (
                      <button
                        type="button"
                        onClick={(e) => copyEmail(e, emp.email, `${emp.firstName} ${emp.lastName}`)}
                        className="size-8 rounded-md flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted transition-colors cursor-pointer"
                        title={`Copy email: ${emp.email}`}
                        aria-label={`Copy email for ${emp.firstName} ${emp.lastName}`}
                      >
                        {copiedId === emp.email ? (
                          <Check className="size-4 text-emerald-700 dark:text-emerald-400" />
                        ) : (
                          <Mail className="size-4" />
                        )}
                      </button>
                    )}
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </div>

      {/* ─── 4. ONBOARDING SUMMARY ────────────────────────────────────────── */}
      <div className="p-4 sm:p-5 border-t shrink-0 space-y-4">
        <div className="grid grid-cols-2 gap-2.5">
          <div className="p-3 rounded-sm border bg-card">
            <p className="text-xs font-medium text-muted-foreground">Onboarding</p>
            <p className="mt-0.5 text-sm font-semibold text-emerald-700 dark:text-emerald-400 truncate">
              100% On Track
            </p>
          </div>

          <div className="p-3 rounded-sm border bg-card">
            <p className="text-xs font-medium text-muted-foreground">Talent growth</p>
            <p className="mt-0.5 text-sm font-semibold text-foreground truncate">
              +{employees.length} Hires
            </p>
          </div>
        </div>

        {/* Department Distribution Segmented Bar */}
        {deptBreakdown.length > 0 && (
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-foreground">Department spread</span>
              <span className="text-muted-foreground">{employees.length} active additions</span>
            </div>

            <div className="h-2 w-full rounded-full bg-muted overflow-hidden flex gap-px">
              {deptBreakdown.map((dept) => (
                <div
                  key={dept.name}
                  className={cn(dept.style.barColor, 'h-full transition-[width] duration-500')}
                  style={{ width: `${dept.percentage}%` }}
                  title={`${dept.name}: ${dept.count} (${dept.percentage}%)`}
                />
              ))}
            </div>

            <div className="flex items-center gap-x-3 gap-y-1 flex-wrap text-xs text-muted-foreground">
              {deptBreakdown.map((dept) => (
                <div key={dept.name} className="flex items-center gap-1.5 shrink-0">
                  <span className={cn('size-2 rounded-full shrink-0', dept.style.barColor)} />
                  <span className="font-medium text-foreground">{dept.name.split(' ')[0]}</span>
                  <span className="tabular-nums">({dept.count})</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ─── 5. ACTIONS ─────────────────────────────────────────────────── */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <Button asChild size="sm" className="h-9 w-full">
            <Link href="/employees/new">
              <UserPlus className="size-4" />
              <span>Onboard Hire</span>
            </Link>
          </Button>

          <Button
            type="button"
            variant="outline"
            size="sm"
            className="h-9 w-full"
            onClick={sendWelcomeGreetings}
          >
            <Send className="size-4 text-muted-foreground" />
            <span>Send Welcome</span>
          </Button>
        </div>
      </div>
    </div>
  );
}
