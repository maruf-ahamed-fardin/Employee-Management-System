'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { DashboardHero } from './DashboardHero';
import { StatsCards } from './StatsCards';
import { AttendanceChart } from './AttendanceChart';
import { EmployeeOverview } from './EmployeeOverview';
import { RecentActivity } from './RecentActivity';
import { CompanyNoticeBoard } from './CompanyNoticeBoard';
import { cn } from '@/lib/utils/format';

export type DashboardTab = 'overview' | 'pulse' | 'workforce';

interface DepartmentMetric {
  id: string;
  name: string;
  code: string;
  count: number;
}

interface DashboardClientViewProps {
  metrics: {
    totalEmployees: number;
    activeEmployees: number;
    departmentsCount: number;
    pendingLeaves: number;
    attendance: {
      present: number;
      late: number;
      absent: number;
      onLeave: number;
      attendanceRate: number;
    };
    recentEmployees: any[];
  };
  leaveTypes: any[];
  employees: any[];
  departments?: DepartmentMetric[];
  todayAttendance?: any[];
}

export function DashboardClientView({
  metrics,
  leaveTypes,
  employees,
  departments = [],
  todayAttendance = [],
}: DashboardClientViewProps) {
  const [activeTab, setActiveTab] = useState<DashboardTab>('overview');

  const tabs = [
    {
      id: 'overview' as const,
      label: 'Overview',
      badge: null,
      desc: 'KPIs, attendance trends & recent events',
    },
    {
      id: 'pulse' as const,
      label: 'Company Pulse',
      badge: null,
      desc: 'Notice board, holidays & peer kudos',
    },
    {
      id: 'workforce' as const,
      label: 'Workforce',
      badge: `${metrics.totalEmployees}`,
      desc: 'Department headcounts & team directory',
    },
  ];

  return (
    <div className="space-y-6">
      {/* ─── Hero Welcome & Quick Action Dock ─────────────────────────────────── */}
      <DashboardHero leaveTypes={leaveTypes} employees={employees} />

      {/* ─── Page Tabs (underline) ────────────────────────────────────────────── */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 border-b">
        <div role="tablist" className="flex items-center gap-1 overflow-x-auto scrollbar-none -mb-px">
          {tabs.map((tab) => {
            const isActive = activeTab === tab.id;

            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setActiveTab(tab.id)}
                className={cn(
                  'inline-flex items-center gap-2 h-10 px-3 border-b-2 text-sm font-medium whitespace-nowrap transition-colors cursor-pointer select-none',
                  isActive
                    ? 'border-primary text-foreground dark:border-indigo-400'
                    : 'border-transparent text-muted-foreground hover:text-foreground hover:border-slate-300 dark:hover:border-slate-600'
                )}
              >
                <span>{tab.label}</span>
                {tab.badge && (
                  <span
                    className={cn(
                      'inline-flex items-center px-1.5 py-0.5 rounded-sm text-xs font-medium tabular-nums',
                      isActive
                        ? 'bg-accent text-accent-foreground'
                        : 'bg-muted text-muted-foreground'
                    )}
                  >
                    {tab.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Tab Context Subtitle */}
        <p className="hidden sm:block pb-2.5 text-xs text-muted-foreground">
          {activeTab === 'overview' && 'Real-time operations & presence'}
          {activeTab === 'pulse' && 'Corporate notice board & cultural pulse'}
          {activeTab === 'workforce' && 'Staff distribution across departments'}
        </p>
      </div>

      {/* ─── TAB 1: DAILY OVERVIEW ───────────────────────────────────────────── */}
      {activeTab === 'overview' && (
        <div className="space-y-6 animate-fadeIn">
          {/* Top 4 Key Metric Cards */}
          <StatsCards
            totalEmployees={metrics.totalEmployees}
            presentToday={metrics.attendance.present}
            lateToday={metrics.attendance.late}
            pendingLeaves={metrics.pendingLeaves}
            attendanceRate={metrics.attendance.attendanceRate}
          />

          {/* 12-Column Grid: Trends (8 cols) + Recent Joiners (4 cols) */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <AttendanceChart
              attendanceMetrics={metrics.attendance}
              totalEmployees={metrics.totalEmployees}
              employees={employees}
              initialTodayAttendance={todayAttendance}
            />
            <EmployeeOverview
              employees={metrics.recentEmployees as any}
              totalEmployeesCount={metrics.totalEmployees}
            />
          </div>

          {/* Full-Width Real-time System Activity Feed */}
          <RecentActivity />
        </div>
      )}

      {/* ─── TAB 2: COMPANY PULSE ────────────────────────────────────────────── */}
      {activeTab === 'pulse' && (
        <div className="space-y-6 animate-fadeIn">
          <CompanyNoticeBoard employees={employees} />
        </div>
      )}

      {/* ─── TAB 3: WORKFORCE & DEPARTMENTS ──────────────────────────────────── */}
      {activeTab === 'workforce' && (
        <div className="space-y-6 animate-fadeIn">
          {/* Summary Strip */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="rounded-md border bg-card p-4 sm:p-5 shadow-xs">
              <p className="text-sm font-medium text-muted-foreground">Total workforce</p>
              <p className="mt-2 text-3xl font-bold tracking-tight tabular-nums text-foreground">
                {metrics.totalEmployees}
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                {metrics.activeEmployees} active on payroll
              </p>
            </div>

            <div className="rounded-md border bg-card p-4 sm:p-5 shadow-xs">
              <p className="text-sm font-medium text-muted-foreground">Departments</p>
              <p className="mt-2 text-3xl font-bold tracking-tight tabular-nums text-foreground">
                {departments.length || metrics.departmentsCount}
              </p>
              <p className="mt-1 text-xs text-muted-foreground">Functional units at Dhaka HQ</p>
            </div>

            <div className="rounded-md border bg-card p-4 sm:p-5 shadow-xs">
              <p className="text-sm font-medium text-muted-foreground">Today&apos;s attendance rate</p>
              <p className="mt-2 text-3xl font-bold tracking-tight tabular-nums text-emerald-700 dark:text-emerald-400">
                {metrics.attendance.attendanceRate}%
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                {metrics.attendance.present} present today
              </p>
            </div>
          </div>

          {/* Department Headcount Breakdown */}
          <div className="rounded-md border bg-card p-4 sm:p-6 shadow-xs">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
              <div>
                <h3 className="text-base font-semibold text-foreground">
                  Department headcount & allocation
                </h3>
                <p className="text-sm text-muted-foreground mt-0.5">
                  Workforce distribution across all functional business units
                </p>
              </div>

              <div className="flex items-center gap-2">
                <Button asChild size="sm">
                  <Link href="/employees">
                    <span>Manage Employees</span>
                    <ArrowRight className="size-3.5" />
                  </Link>
                </Button>
                <Button asChild size="sm" variant="outline">
                  <Link href="/team-profile">
                    <span>Digital Cards</span>
                  </Link>
                </Button>
              </div>
            </div>

            {/* Department Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {departments.map((dept) => {
                const total = metrics.totalEmployees || 1;
                const percentage = Math.round((dept.count / total) * 100);

                return (
                  <div
                    key={dept.id}
                    className="p-4 rounded-sm border bg-card hover:bg-muted/50 transition-colors"
                  >
                    <div className="flex items-center justify-between gap-2 mb-3">
                      <span className="font-semibold text-sm text-foreground truncate">
                        {dept.name}
                      </span>
                      <span className="px-1.5 py-0.5 rounded-sm text-xs font-mono font-medium bg-muted text-muted-foreground">
                        {dept.code}
                      </span>
                    </div>

                    <div className="flex items-baseline justify-between mt-2">
                      <div className="flex items-baseline gap-1.5">
                        <span className="text-2xl font-bold tabular-nums text-foreground">
                          {dept.count}
                        </span>
                        <span className="text-xs text-muted-foreground font-medium">staff</span>
                      </div>
                      <span className="text-xs font-medium text-muted-foreground tabular-nums">
                        {percentage}% of total
                      </span>
                    </div>

                    {/* Progress Bar */}
                    <div className="mt-3 h-1.5 w-full rounded-full bg-muted overflow-hidden">
                      <div
                        className="h-full rounded-full bg-primary transition-[width] duration-500"
                        style={{ width: `${Math.max(percentage, 8)}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Recent Joiners full list */}
          <EmployeeOverview
            employees={metrics.recentEmployees as any}
            totalEmployeesCount={metrics.totalEmployees}
          />
        </div>
      )}
    </div>
  );
}
