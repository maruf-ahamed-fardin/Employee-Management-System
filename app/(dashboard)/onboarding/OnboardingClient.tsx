'use client';

import React, { useState, useEffect } from 'react';
import {
  ClipboardCheck,
  CheckCircle2,
  Circle,
  Plus,
  Search,
  RefreshCw,
  Trash2,
  ExternalLink,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { AddTaskModal } from '@/components/onboarding/AddTaskModal';
import { toast } from 'sonner';
import Link from 'next/link';

interface OnboardingTask {
  id: string;
  employeeId: string;
  type: string;
  title: string;
  category: string;
  status: string;
  assignedTo: string;
  completedAt?: string | null;
  notes?: string | null;
}

interface OnboardingCase {
  employeeId: string;
  employeeCode: string;
  firstName: string;
  lastName: string;
  fullName: string;
  photoUrl?: string | null;
  joiningDate?: string | null;
  departmentName?: string | null;
  positionTitle?: string | null;
  tasks: OnboardingTask[];
  totalTasks: number;
  completedTasks: number;
  completionPercent: number;
}

export function OnboardingClient({ employees = [] }: { employees: any[] }) {
  const [cases, setCases] = useState<OnboardingCase[]>([]);
  const [metrics, setMetrics] = useState({
    totalTasks: 0,
    completedTasks: 0,
    pendingTasks: 0,
    totalCases: 0,
  });
  const [loading, setLoading] = useState(true);
  const [typeFilter, setTypeFilter] = useState('ALL');
  const [search, setSearch] = useState('');

  // Add Task Modal
  const [modalOpen, setModalOpen] = useState(false);
  const [selectedEmpId, setSelectedEmpId] = useState<string | undefined>(undefined);

  const fetchCases = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (typeFilter !== 'ALL') params.set('type', typeFilter);

      const res = await fetch(`/api/onboarding?${params.toString()}`);
      const data = await res.json();
      if (res.ok && data.data) {
        setCases(data.data.cases || []);
        if (data.data.metrics) setMetrics(data.data.metrics);
      }
    } catch {
      toast.error('Failed to load onboarding cases');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCases();
  }, [typeFilter]);

  const handleToggleTask = async (task: OnboardingTask) => {
    const nextStatus = task.status === 'COMPLETED' ? 'PENDING' : 'COMPLETED';

    // Optimistic UI update
    setCases((prev) =>
      prev.map((c) => {
        if (c.employeeId !== task.employeeId) return c;
        const updatedTasks = c.tasks.map((t) => (t.id === task.id ? { ...t, status: nextStatus } : t));
        const completed = updatedTasks.filter((t) => t.status === 'COMPLETED').length;
        return {
          ...c,
          tasks: updatedTasks,
          completedTasks: completed,
          completionPercent: Math.round((completed / updatedTasks.length) * 100),
        };
      })
    );

    try {
      const res = await fetch(`/api/onboarding/${task.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: nextStatus }),
      });
      if (!res.ok) throw new Error('Failed to update task');
      toast.success(nextStatus === 'COMPLETED' ? 'Milestone achieved! ✓' : 'Task marked as pending');
    } catch (err: any) {
      toast.error(err.message || 'Error updating task');
      fetchCases(); // revert
    }
  };

  const handleDeleteTask = async (taskId: string) => {
    try {
      const res = await fetch(`/api/onboarding/${taskId}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('Failed to delete task');
      toast.success('Task removed from checklist');
      fetchCases();
    } catch (err: any) {
      toast.error(err.message || 'Error deleting task');
    }
  };

  const filteredCases = cases.filter((c) => {
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      c.fullName.toLowerCase().includes(q) ||
      c.employeeCode.toLowerCase().includes(q) ||
      (c.departmentName && c.departmentName.toLowerCase().includes(q))
    );
  });

  const completionRate =
    metrics.totalTasks > 0 ? Math.round((metrics.completedTasks / metrics.totalTasks) * 100) : 0;

  const kpis = [
    { label: 'Active cases', value: metrics.totalCases, unit: 'employees tracked', meta: 'New hire & exit workflows' },
    {
      label: 'Completed tasks',
      value: metrics.completedTasks,
      unit: `of ${metrics.totalTasks} milestones`,
      meta: `${completionRate}% compliance achieved`,
    },
    { label: 'Pending actions', value: metrics.pendingTasks, unit: 'awaiting completion', meta: 'IT, NDA, & verification' },
    { label: 'Hardware alignment', value: 'Active', unit: 'linked to /assets', meta: 'Direct inventory dispatch' },
  ];

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-semibold text-foreground tracking-tight">
            Onboarding & Offboarding Pipelines
          </h1>
          <p className="text-muted-foreground text-sm mt-1">
            Automate new hire IT provisioning, compliance verification, and offboarding handover checklists.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button variant="outline" onClick={fetchCases}>
            <RefreshCw className={`size-4 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
          <Button
            onClick={() => {
              setSelectedEmpId(undefined);
              setModalOpen(true);
            }}
          >
            <Plus className="size-4" />
            Add Lifecycle Task
          </Button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {kpis.map((kpi) => (
          <div key={kpi.label} className="p-4 sm:p-5 rounded-md bg-card border border-border shadow-xs">
            <span className="text-xs font-medium text-muted-foreground">{kpi.label}</span>
            <div className="mt-2 flex items-baseline gap-2">
              <span className="text-2xl font-bold text-foreground tabular-nums">{kpi.value}</span>
              <span className="text-xs text-muted-foreground">{kpi.unit}</span>
            </div>
            <div className="mt-1 text-xs text-muted-foreground">{kpi.meta}</div>
          </div>
        ))}
      </div>

      {/* Filter Tabs (underline) & Search */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-end justify-between gap-3 border-b border-border">
        <div className="flex items-center gap-5 overflow-x-auto scrollbar-none -mb-px" role="tablist">
          {[
            { id: 'ALL', label: 'All Lifecycle Cases' },
            { id: 'ONBOARDING', label: 'New Hire Onboarding' },
            { id: 'OFFBOARDING', label: 'Exit Clearance' },
          ].map((tab) => {
            const active = typeFilter === tab.id;
            return (
              <button
                key={tab.id}
                role="tab"
                aria-selected={active}
                onClick={() => setTypeFilter(tab.id)}
                className={`h-10 border-b-2 text-sm font-medium whitespace-nowrap transition-colors cursor-pointer ${
                  active
                    ? 'border-indigo-800 text-foreground dark:border-indigo-400'
                    : 'border-transparent text-muted-foreground hover:text-foreground'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <div className="w-full sm:w-64 pb-2">
          <div className="relative">
            <Search className="size-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none" />
            <Input
              placeholder="Search employee or department..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9 h-9"
            />
          </div>
        </div>
      </div>

      {/* Lifecycle Cases Grid */}
      {loading ? (
        <div className="p-12 text-center text-muted-foreground flex flex-col items-center gap-2">
          <RefreshCw className="size-5 animate-spin" />
          <p className="text-sm">Loading employee lifecycle checklists...</p>
        </div>
      ) : filteredCases.length === 0 ? (
        <div className="p-12 text-center rounded-md border border-dashed border-border bg-card">
          <ClipboardCheck className="size-8 mx-auto text-muted-foreground mb-3" />
          <p className="font-medium text-foreground text-sm">No lifecycle cases found</p>
          <p className="text-sm text-muted-foreground mt-1">Add tasks for employees joining or leaving the company.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-5">
          {filteredCases.map((c) => (
            <div
              key={c.employeeId}
              className="rounded-md border border-border bg-card p-4 sm:p-5 shadow-xs space-y-4 flex flex-col justify-between"
            >
              {/* Employee Top Profile & Progress */}
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <Avatar className="size-10">
                    {c.photoUrl && <AvatarImage src={c.photoUrl} alt={c.fullName} />}
                    <AvatarFallback className="text-xs">
                      {c.firstName[0]}
                      {c.lastName[0]}
                    </AvatarFallback>
                  </Avatar>
                  <div className="min-w-0">
                    <h3 className="font-semibold text-sm text-foreground flex flex-wrap items-center gap-1.5">
                      <span>{c.fullName}</span>
                      <span className="font-mono text-xs font-normal text-muted-foreground bg-muted border border-border px-1.5 rounded-sm">
                        {c.employeeCode}
                      </span>
                    </h3>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      {c.positionTitle || 'Associate'} • {c.departmentName || 'General'}
                    </p>
                  </div>
                </div>

                <div className="text-right shrink-0">
                  <span
                    className={`inline-block text-xs font-medium px-2 py-0.5 rounded-sm ring-1 ring-inset tabular-nums ${
                      c.completionPercent === 100
                        ? 'bg-emerald-50 text-emerald-700 ring-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-300 dark:ring-emerald-400/25'
                        : 'bg-muted text-foreground ring-border'
                    }`}
                  >
                    {c.completionPercent}% Ready
                  </span>
                  <p className="text-xs text-muted-foreground mt-1">
                    {c.completedTasks} of {c.totalTasks} done
                  </p>
                </div>
              </div>

              {/* Progress Bar */}
              <div className="h-1.5 w-full rounded-full bg-muted overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-500 ${
                    c.completionPercent === 100 ? 'bg-emerald-500' : 'bg-indigo-800 dark:bg-indigo-400'
                  }`}
                  style={{ width: `${Math.max(5, c.completionPercent)}%` }}
                />
              </div>

              {/* Checklist Items */}
              <div className="flex-1 rounded-sm border border-border divide-y divide-border overflow-hidden">
                {c.tasks.map((task) => {
                  const isDone = task.status === 'COMPLETED';
                  return (
                    <div
                      key={task.id}
                      className={`flex items-start justify-between gap-2.5 px-3 py-2.5 text-sm transition-colors ${
                        isDone ? 'bg-muted/40' : 'bg-card hover:bg-muted/40'
                      }`}
                    >
                      <div className="flex items-start gap-2.5 min-w-0">
                        <button
                          type="button"
                          onClick={() => handleToggleTask(task)}
                          aria-label={isDone ? 'Mark as pending' : 'Mark as completed'}
                          className="mt-0.5 rounded-full text-muted-foreground hover:text-foreground transition-colors cursor-pointer shrink-0"
                        >
                          {isDone ? (
                            <CheckCircle2 className="size-4 text-emerald-600 dark:text-emerald-400" />
                          ) : (
                            <Circle className="size-4" />
                          )}
                        </button>
                        <div className="min-w-0">
                          <p
                            className={`font-medium ${
                              isDone ? 'line-through text-muted-foreground' : 'text-foreground'
                            }`}
                          >
                            {task.title}
                          </p>
                          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 mt-1 text-xs text-muted-foreground">
                            <span className="px-1.5 rounded-sm font-medium bg-muted text-foreground border border-border">
                              {task.category}
                            </span>
                            <span aria-hidden="true">•</span>
                            <span>{task.assignedTo}</span>
                            {task.notes && (
                              <>
                                <span aria-hidden="true">•</span>
                                <span className="truncate max-w-[160px]">{task.notes}</span>
                              </>
                            )}
                          </div>
                        </div>
                      </div>

                      <button
                        onClick={() => handleDeleteTask(task.id)}
                        className="text-muted-foreground hover:text-rose-700 hover:bg-rose-50 dark:hover:text-rose-400 dark:hover:bg-rose-500/10 p-1.5 rounded-md transition-colors shrink-0"
                        title="Delete task"
                        aria-label="Delete task"
                      >
                        <Trash2 className="size-3.5" />
                      </button>
                    </div>
                  );
                })}
              </div>

              {/* Bottom Card Actions */}
              <div className="pt-3 border-t border-border flex items-center justify-between">
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => {
                    setSelectedEmpId(c.employeeId);
                    setModalOpen(true);
                  }}
                  className="-ml-2 px-2"
                >
                  <Plus className="size-3.5" />
                  Add Milestone
                </Button>

                <Link
                  href={`/employees/${c.employeeId}`}
                  className="text-xs text-muted-foreground hover:text-foreground flex items-center gap-1 font-medium transition-colors"
                >
                  <span>Employee Record</span>
                  <ExternalLink className="size-3.5" />
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add Task Modal */}
      <AddTaskModal
        open={modalOpen}
        onOpenChange={setModalOpen}
        employees={employees}
        defaultEmployeeId={selectedEmpId}
        onSuccess={fetchCases}
      />
    </div>
  );
}
