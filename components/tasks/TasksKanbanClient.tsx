'use client';

import React, { useState, useMemo } from 'react';
import {
  ListTodo,
  Clock,
  CheckCircle2,
  AlertTriangle,
  Plus,
  Search,
  Calendar,
  CheckSquare,
  Circle,
  LayoutList,
  Kanban,
  X,
  ChevronDown,
  ChevronUp,
  Users,
  ExternalLink,
  Trash2,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { LinearTaskModal } from './LinearTaskModal';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import { toast } from 'sonner';

export interface TaskItem {
  id: string;
  title: string;
  description?: string | null;
  priority: 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT' | string;
  status: 'TODO' | 'IN_PROGRESS' | 'IN_REVIEW' | 'DONE' | string;
  dueDate?: string | null;
  category?: string | null;
  employeeId: string;
  createdAt: string;
  updatedAt: string;
  assignedTo: {
    id: string;
    employeeCode: string;
    firstName: string;
    lastName: string;
    photoUrl?: string | null;
    department?: { name: string } | null;
    position?: { title: string } | null;
  };
}

export interface EmployeeOption {
  id: string;
  employeeCode: string;
  firstName: string;
  lastName: string;
  photoUrl?: string | null;
  departmentName?: string;
  positionTitle?: string;
}

const STATUS_CONFIG: Record<
  string,
  { label: string; badge: string; dot: string; icon: React.ElementType }
> = {
  TODO: {
    label: 'To Do',
    badge: 'bg-muted text-foreground ring-1 ring-inset ring-border',
    dot: 'bg-slate-400',
    icon: ListTodo,
  },
  IN_PROGRESS: {
    label: 'In Progress',
    badge: 'bg-blue-50 text-blue-700 ring-1 ring-inset ring-blue-200 dark:bg-blue-500/15 dark:text-blue-300 dark:ring-blue-400/25',
    dot: 'bg-blue-500',
    icon: Clock,
  },
  IN_REVIEW: {
    label: 'In Review',
    badge: 'bg-indigo-50 text-indigo-800 ring-1 ring-inset ring-indigo-200 dark:bg-indigo-500/15 dark:text-indigo-200 dark:ring-indigo-400/25',
    dot: 'bg-indigo-500 dark:bg-indigo-400',
    icon: Clock,
  },
  DONE: {
    label: 'Completed',
    badge: 'bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-300 dark:ring-emerald-400/25',
    dot: 'bg-emerald-500',
    icon: CheckCircle2,
  },
};

// Priority is shown as a small colored dot + neutral label — never a colored card.
const PRIORITY_CONFIG: Record<string, { label: string; dot: string; color: string }> = {
  URGENT: {
    label: 'Urgent',
    dot: 'bg-rose-500',
    color: 'text-rose-700 dark:text-rose-400',
  },
  HIGH: {
    label: 'High',
    dot: 'bg-amber-500',
    color: 'text-amber-700 dark:text-amber-400',
  },
  MEDIUM: {
    label: 'Medium',
    dot: 'bg-blue-500',
    color: 'text-blue-700 dark:text-blue-400',
  },
  LOW: {
    label: 'Low',
    dot: 'bg-slate-400',
    color: 'text-muted-foreground',
  },
};

const SELECT_CLASS =
  'h-9 rounded-md border border-input bg-card text-foreground px-2.5 text-sm shadow-xs transition-colors focus-visible:outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/20 cursor-pointer truncate';

function PriorityTag({ priority }: { priority: string }) {
  const p = PRIORITY_CONFIG[priority] || PRIORITY_CONFIG.MEDIUM;
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-foreground shrink-0">
      <span className={`size-2 rounded-full ${p.dot}`} aria-hidden="true" />
      {p.label}
    </span>
  );
}

export function TasksKanbanClient({
  initialTasks,
  employees,
}: {
  initialTasks: TaskItem[];
  employees: EmployeeOption[];
}) {
  const [tasks, setTasks] = useState<TaskItem[]>(initialTasks);
  const [viewMode, setViewMode] = useState<'list' | 'board' | 'team'>('list');
  const [statusTab, setStatusTab] = useState<string>('ALL');
  const [selectedEmployeeId, setSelectedEmployeeId] = useState<string>('ALL');
  const [search, setSearch] = useState<string>('');
  const [priorityFilter, setPriorityFilter] = useState<string>('ALL');

  // Modals
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [selectedTask, setSelectedTask] = useState<TaskItem | null>(null);
  const [newStatus, setNewStatus] = useState<'TODO' | 'IN_PROGRESS' | 'DONE'>('TODO');
  const [assigneeForNewTask, setAssigneeForNewTask] = useState<string | undefined>(undefined);

  // Team Workload View States
  const [teamSearch, setTeamSearch] = useState<string>('');
  const [teamDeptFilter, setTeamDeptFilter] = useState<string>('ALL');
  const [teamWorkloadFilter, setTeamWorkloadFilter] = useState<'ALL' | 'ACTIVE' | 'OVERDUE' | 'COMPLETED' | 'AVAILABLE'>('ALL');
  const [teamSortBy, setTeamSortBy] = useState<'assigned' | 'completion' | 'overdue' | 'name'>('assigned');
  const [expandedEmpId, setExpandedEmpId] = useState<string | null>(null);

  // Unique departments for filtering
  const uniqueDepartments = useMemo(() => {
    const set = new Set<string>();
    employees.forEach((emp) => {
      if (emp.departmentName) set.add(emp.departmentName);
    });
    return Array.from(set).sort();
  }, [employees]);

  // Per-Employee Workload Aggregations
  const employeeWorkloadStats = useMemo(() => {
    return employees.map((emp) => {
      const empTasks = tasks.filter((t) => t.employeeId === emp.id);
      const totalAssigned = empTasks.length;
      const completed = empTasks.filter((t) => t.status === 'DONE').length;
      const inProgress = empTasks.filter((t) => t.status === 'IN_PROGRESS' || t.status === 'IN_REVIEW').length;
      const todo = empTasks.filter((t) => t.status === 'TODO').length;
      const overdue = empTasks.filter((t) => {
        if (t.status === 'DONE' || !t.dueDate) return false;
        return new Date(t.dueDate).getTime() < Date.now();
      }).length;
      const completionRate = totalAssigned > 0 ? Math.round((completed / totalAssigned) * 100) : 0;

      let loadStatus: { label: string; badge: string; dot: string; type: string } = {
        label: 'Optimal',
        badge: 'bg-emerald-50 text-emerald-700 ring-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-300 dark:ring-emerald-400/25',
        dot: 'bg-emerald-500',
        type: 'OPTIMAL',
      };

      if (overdue > 0) {
        loadStatus = {
          label: `${overdue} Overdue`,
          badge: 'bg-rose-50 text-rose-700 ring-rose-200 dark:bg-rose-500/15 dark:text-rose-300 dark:ring-rose-400/25',
          dot: 'bg-rose-500',
          type: 'OVERDUE',
        };
      } else if (totalAssigned >= 4) {
        loadStatus = {
          label: 'Heavy Load',
          badge: 'bg-amber-50 text-amber-700 ring-amber-200 dark:bg-amber-500/15 dark:text-amber-300 dark:ring-amber-400/25',
          dot: 'bg-amber-500',
          type: 'HEAVY',
        };
      } else if (totalAssigned === 0) {
        loadStatus = {
          label: 'Available',
          badge: 'bg-muted text-muted-foreground ring-border',
          dot: 'bg-slate-400',
          type: 'AVAILABLE',
        };
      } else if (completed === totalAssigned && totalAssigned > 0) {
        loadStatus = {
          label: '100% Done',
          badge: 'bg-blue-50 text-blue-700 ring-blue-200 dark:bg-blue-500/15 dark:text-blue-300 dark:ring-blue-400/25',
          dot: 'bg-blue-500',
          type: 'DONE',
        };
      }

      return {
        ...emp,
        tasks: empTasks,
        totalAssigned,
        completed,
        inProgress,
        todo,
        overdue,
        completionRate,
        loadStatus,
      };
    });
  }, [employees, tasks]);

  // Filtered & Sorted Employees for Team Workload View
  const filteredEmployeeStats = useMemo(() => {
    return employeeWorkloadStats
      .filter((emp) => {
        if (teamDeptFilter !== 'ALL' && emp.departmentName !== teamDeptFilter) return false;
        if (teamWorkloadFilter === 'ACTIVE' && emp.totalAssigned - emp.completed === 0) return false;
        if (teamWorkloadFilter === 'OVERDUE' && emp.overdue === 0) return false;
        if (teamWorkloadFilter === 'COMPLETED' && (emp.totalAssigned === 0 || emp.completed !== emp.totalAssigned)) return false;
        if (teamWorkloadFilter === 'AVAILABLE' && emp.totalAssigned > 0) return false;

        if (teamSearch.trim()) {
          const q = teamSearch.toLowerCase();
          const fullName = `${emp.firstName} ${emp.lastName}`.toLowerCase();
          const code = emp.employeeCode.toLowerCase();
          const dept = (emp.departmentName || '').toLowerCase();
          const title = (emp.positionTitle || '').toLowerCase();
          if (!fullName.includes(q) && !code.includes(q) && !dept.includes(q) && !title.includes(q)) {
            return false;
          }
        }
        return true;
      })
      .sort((a, b) => {
        if (teamSortBy === 'assigned') return b.totalAssigned - a.totalAssigned;
        if (teamSortBy === 'completion') return b.completionRate - a.completionRate;
        if (teamSortBy === 'overdue') return b.overdue - a.overdue;
        return a.firstName.localeCompare(b.firstName);
      });
  }, [employeeWorkloadStats, teamDeptFilter, teamWorkloadFilter, teamSearch, teamSortBy]);

  // Team Workload KPIs Summary
  const teamSummary = useMemo(() => {
    const totalStaff = employees.length;
    const staffWithTasks = employeeWorkloadStats.filter((e) => e.totalAssigned > 0).length;
    const totalAssignedTasks = tasks.length;
    const totalDoneTasks = tasks.filter((t) => t.status === 'DONE').length;
    const totalOverdueTasks = tasks.filter((t) => {
      if (t.status === 'DONE' || !t.dueDate) return false;
      return new Date(t.dueDate).getTime() < Date.now();
    }).length;
    const teamVelocity = totalAssignedTasks > 0 ? Math.round((totalDoneTasks / totalAssignedTasks) * 100) : 0;

    return { totalStaff, staffWithTasks, totalAssignedTasks, totalDoneTasks, totalOverdueTasks, teamVelocity };
  }, [employees, employeeWorkloadStats, tasks]);

  // Metrics
  const counts = useMemo(() => {
    const total = tasks.length;
    const todo = tasks.filter((t) => t.status === 'TODO').length;
    const inProgress = tasks.filter((t) => t.status === 'IN_PROGRESS' || t.status === 'IN_REVIEW').length;
    const done = tasks.filter((t) => t.status === 'DONE').length;
    const overdue = tasks.filter((t) => {
      if (t.status === 'DONE' || !t.dueDate) return false;
      return new Date(t.dueDate).getTime() < Date.now();
    }).length;

    return { total, todo, inProgress, done, overdue };
  }, [tasks]);

  // Filtered Tasks
  const filteredTasks = useMemo(() => {
    return tasks.filter((t) => {
      // Status Tab filter
      if (statusTab === 'TODO' && t.status !== 'TODO') return false;
      if (statusTab === 'IN_PROGRESS' && t.status !== 'IN_PROGRESS' && t.status !== 'IN_REVIEW') return false;
      if (statusTab === 'DONE' && t.status !== 'DONE') return false;
      if (statusTab === 'OVERDUE') {
        if (t.status === 'DONE' || !t.dueDate) return false;
        if (new Date(t.dueDate).getTime() >= Date.now()) return false;
      }

      // Employee Filter
      if (selectedEmployeeId !== 'ALL' && t.employeeId !== selectedEmployeeId) {
        return false;
      }

      // Priority Filter
      if (priorityFilter !== 'ALL' && t.priority !== priorityFilter) {
        return false;
      }

      // Search keyword filter
      if (search.trim()) {
        const q = search.toLowerCase();
        const matchTitle = t.title.toLowerCase().includes(q);
        const matchDesc = t.description?.toLowerCase().includes(q);
        const matchCat = t.category?.toLowerCase().includes(q);
        const matchEmp = `${t.assignedTo.firstName} ${t.assignedTo.lastName}`.toLowerCase().includes(q);
        if (!matchTitle && !matchDesc && !matchCat && !matchEmp) return false;
      }

      return true;
    });
  }, [tasks, statusTab, selectedEmployeeId, priorityFilter, search]);

  // Quick Status Updater
  const handleUpdateStatus = async (taskId: string, newStatusValue: string) => {
    const original = tasks.find((t) => t.id === taskId);
    if (!original) return;

    // Optimistic UI
    setTasks((prev) =>
      prev.map((t) => (t.id === taskId ? { ...t, status: newStatusValue } : t))
    );

    try {
      const res = await fetch(`/api/tasks/${taskId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatusValue }),
      });
      const data = await res.json();
      if (!data.success) {
        setTasks((prev) =>
          prev.map((t) => (t.id === taskId ? { ...t, status: original.status } : t))
        );
        toast.error(data.error || 'Failed to update task status');
      } else {
        toast.success(
          newStatusValue === 'DONE'
            ? `Task marked as completed!`
            : `Status updated to ${STATUS_CONFIG[newStatusValue]?.label || newStatusValue}`
        );
      }
    } catch {
      setTasks((prev) =>
        prev.map((t) => (t.id === taskId ? { ...t, status: original.status } : t))
      );
      toast.error('Network error updating task status');
    }
  };

  // Delete Task
  const handleDeleteTask = async (taskId: string, taskTitle: string) => {
    const original = tasks.find((t) => t.id === taskId);
    setTasks((prev) => prev.filter((t) => t.id !== taskId));
    if (selectedTask?.id === taskId) setSelectedTask(null);

    try {
      const res = await fetch(`/api/tasks/${taskId}`, { method: 'DELETE' });
      const data = await res.json();
      if (data.success) {
        toast.success(`Task "${taskTitle}" deleted`);
      } else {
        if (original) setTasks((prev) => [...prev, original]);
        toast.error(data.error || 'Failed to delete task');
      }
    } catch {
      if (original) setTasks((prev) => [...prev, original]);
      toast.error('Network error deleting task');
    }
  };

  const getInitials = (firstName: string, lastName: string) => {
    return `${firstName?.[0] || ''}${lastName?.[0] || ''}`.toUpperCase();
  };

  const renderDueDate = (dueDateStr?: string | null, isDone?: boolean) => {
    if (!dueDateStr) return <span className="text-muted-foreground text-xs">—</span>;
    const due = new Date(dueDateStr);
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const dueDay = new Date(due.getFullYear(), due.getMonth(), due.getDate());
    const diffDays = Math.round((dueDay.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));

    if (isDone) {
      return (
        <span className="text-xs text-muted-foreground inline-flex items-center gap-1">
          <Calendar className="size-3.5" />
          {due.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
        </span>
      );
    }

    if (diffDays < 0) {
      return (
        <span className="inline-flex items-center gap-1 text-xs font-medium text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-500/15 px-1.5 py-0.5 rounded-sm ring-1 ring-inset ring-rose-200 dark:ring-rose-400/25">
          <AlertTriangle className="size-3.5" />
          Overdue ({Math.abs(diffDays)}d)
        </span>
      );
    }
    if (diffDays === 0) {
      return (
        <span className="inline-flex items-center gap-1 text-xs font-medium text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-500/15 px-1.5 py-0.5 rounded-sm ring-1 ring-inset ring-amber-200 dark:ring-amber-400/25">
          <Clock className="size-3.5" />
          Today
        </span>
      );
    }
    return (
      <span className="text-xs text-muted-foreground inline-flex items-center gap-1">
        <Calendar className="size-3.5" />
        {due.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
      </span>
    );
  };

  const viewToggleClass = (active: boolean) =>
    `flex-1 sm:flex-initial flex items-center justify-center gap-1.5 h-8 px-3 rounded-sm text-sm font-medium transition-colors cursor-pointer ${
      active
        ? 'bg-card text-foreground shadow-xs ring-1 ring-border'
        : 'text-muted-foreground hover:text-foreground'
    }`;

  return (
    <div className="space-y-5 pb-12">
      {/* ─── Page Title Header ────────────────────────────────────────────── */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-foreground sm:text-2xl">
            Tasks & Workload
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Manage team assignments, deliverables, and track completion progress.
          </p>
        </div>

        {/* Action Header: View Toggle + Create Task */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
          {/* List vs Board vs Team Workload Toggle (segmented) */}
          <div
            className="flex items-center gap-0.5 rounded-md border border-border bg-muted p-0.5 w-full sm:w-auto"
            role="tablist"
            aria-label="View mode"
          >
            <button
              role="tab"
              aria-selected={viewMode === 'list'}
              onClick={() => setViewMode('list')}
              className={viewToggleClass(viewMode === 'list')}
            >
              <LayoutList className="size-4" />
              <span>List</span>
            </button>
            <button
              role="tab"
              aria-selected={viewMode === 'board'}
              onClick={() => setViewMode('board')}
              className={viewToggleClass(viewMode === 'board')}
            >
              <Kanban className="size-4" />
              <span>Board</span>
            </button>
            <button
              role="tab"
              aria-selected={viewMode === 'team'}
              onClick={() => setViewMode('team')}
              className={viewToggleClass(viewMode === 'team')}
            >
              <Users className="size-4" />
              <span>Team</span>
              <span className="rounded-sm px-1.5 text-xs tabular-nums bg-muted text-muted-foreground">
                {employees.length}
              </span>
            </button>
          </div>

          <Button
            onClick={() => {
              setAssigneeForNewTask(undefined);
              setCreateModalOpen(true);
            }}
            className="w-full sm:w-auto"
          >
            <Plus className="size-4" />
            <span>New Task</span>
          </Button>
        </div>
      </div>

      {/* ─── List & Board View Controls: Status Tabs & Filter Bar ─────────── */}
      {viewMode !== 'team' && (
        <>
          {/* Active Employee Filter Banner */}
          {selectedEmployeeId !== 'ALL' && (
            <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2.5 rounded-md bg-accent border border-indigo-200 dark:border-indigo-400/25 text-sm">
              <span className="text-foreground">
                Filtered by assignee:{' '}
                <strong className="font-semibold">
                  {employees.find((e) => e.id === selectedEmployeeId)?.firstName}{' '}
                  {employees.find((e) => e.id === selectedEmployeeId)?.lastName}
                </strong>{' '}
                <span className="text-muted-foreground">({filteredTasks.length} tasks)</span>
              </span>
              <div className="flex items-center gap-1">
                <Button type="button" variant="ghost" size="sm" onClick={() => setSelectedEmployeeId('ALL')}>
                  Show All Staff
                </Button>
                <Button type="button" variant="outline" size="sm" onClick={() => setViewMode('team')}>
                  View Workload Matrix →
                </Button>
              </div>
            </div>
          )}

          {/* Status Tabs (underline) */}
          <div
            className="flex items-center gap-5 border-b border-border overflow-x-auto scrollbar-none scroll-smooth"
            role="tablist"
            aria-label="Filter by status"
          >
            {[
              { key: 'ALL', label: 'All Tasks', count: counts.total },
              { key: 'TODO', label: 'To Do', count: counts.todo },
              { key: 'IN_PROGRESS', label: 'In Progress', count: counts.inProgress },
              { key: 'DONE', label: 'Completed', count: counts.done },
              ...(counts.overdue > 0
                ? [{ key: 'OVERDUE', label: 'Overdue', count: counts.overdue, isAlert: true }]
                : []),
            ].map((tab) => {
              const active = statusTab === tab.key;
              return (
                <button
                  key={tab.key}
                  role="tab"
                  aria-selected={active}
                  onClick={() => setStatusTab(tab.key)}
                  className={`-mb-px flex items-center gap-2 h-10 border-b-2 text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? tab.isAlert
                        ? 'border-rose-600 text-rose-700 dark:border-rose-400 dark:text-rose-300'
                        : 'border-indigo-800 text-foreground dark:border-indigo-400'
                      : 'border-transparent text-muted-foreground hover:text-foreground'
                  }`}
                >
                  <span>{tab.label}</span>
                  <span
                    className={`rounded-sm px-1.5 text-xs tabular-nums ${
                      tab.isAlert
                        ? 'bg-rose-50 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300'
                        : active
                        ? 'bg-accent text-accent-foreground'
                        : 'bg-muted text-muted-foreground'
                    }`}
                  >
                    {tab.count}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Search & Filters Bar */}
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            {/* Search */}
            <div className="relative flex-1 w-full sm:max-w-md">
              <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground pointer-events-none" />
              <Input
                type="text"
                placeholder="Search by task title, category, or employee..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-9 pr-9 h-9 w-full"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch('')}
                  aria-label="Clear search"
                  className="absolute right-1.5 top-1/2 -translate-y-1/2 p-1.5 rounded-md text-muted-foreground hover:text-foreground hover:bg-muted cursor-pointer"
                >
                  <X className="size-3.5" />
                </button>
              )}
            </div>

            {/* Filter Dropdowns: Employee & Priority */}
            <div className="grid grid-cols-2 sm:flex sm:items-center gap-2 w-full sm:w-auto">
              <select
                value={selectedEmployeeId}
                onChange={(e) => setSelectedEmployeeId(e.target.value)}
                aria-label="Filter by team member"
                className={SELECT_CLASS}
              >
                <option value="ALL">All Team Members</option>
                {employees.map((emp) => (
                  <option key={emp.id} value={emp.id}>
                    {emp.firstName} {emp.lastName} ({emp.employeeCode})
                  </option>
                ))}
              </select>

              <select
                value={priorityFilter}
                onChange={(e) => setPriorityFilter(e.target.value)}
                aria-label="Filter by priority"
                className={SELECT_CLASS}
              >
                <option value="ALL">All Priorities</option>
                <option value="URGENT">Urgent</option>
                <option value="HIGH">High</option>
                <option value="MEDIUM">Medium</option>
                <option value="LOW">Low</option>
              </select>
            </div>
          </div>
        </>
      )}

      {/* ─── View 1: LIST VIEW ────────────────────────────────────────────── */}
      {viewMode === 'list' && (
        <div className="rounded-md border border-border bg-card shadow-xs overflow-hidden">
          {filteredTasks.length === 0 ? (
            <div className="py-16 px-4 text-center">
              <CheckSquare className="size-8 mx-auto text-muted-foreground mb-3" />
              <p className="font-medium text-sm text-foreground">No tasks found matching your filters</p>
              <p className="text-sm text-muted-foreground mt-1">
                Try selecting a different status tab or employee filter.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-border">
              {filteredTasks.map((task) => {
                const isDone = task.status === 'DONE';

                return (
                  <div
                    key={task.id}
                    className={`flex flex-col sm:flex-row sm:items-center justify-between px-4 py-3 gap-3 transition-colors hover:bg-muted/50 ${
                      isDone ? 'bg-muted/30' : ''
                    }`}
                  >
                    {/* Left: Complete toggle + Title + Category */}
                    <div className="flex items-start sm:items-center gap-3 flex-1 min-w-0">
                      <button
                        onClick={() =>
                          handleUpdateStatus(task.id, isDone ? 'IN_PROGRESS' : 'DONE')
                        }
                        className="mt-0.5 sm:mt-0 rounded-full text-muted-foreground hover:text-foreground transition-colors shrink-0"
                        title={isDone ? 'Reopen task' : 'Mark as Completed'}
                        aria-label={isDone ? 'Reopen task' : 'Mark as Completed'}
                      >
                        {isDone ? (
                          <CheckCircle2 className="size-5 text-emerald-600 dark:text-emerald-400" />
                        ) : (
                          <Circle className="size-5" />
                        )}
                      </button>

                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h3
                            onClick={() => setSelectedTask(task)}
                            className={`text-sm font-medium cursor-pointer transition-colors hover:underline underline-offset-2 ${
                              isDone ? 'line-through text-muted-foreground' : 'text-foreground'
                            }`}
                          >
                            {task.title}
                          </h3>
                          {task.category && (
                            <span className="rounded-sm bg-muted border border-border px-1.5 text-xs text-muted-foreground">
                              #{task.category}
                            </span>
                          )}
                        </div>

                        {task.description && (
                          <p className="text-xs text-muted-foreground line-clamp-1 mt-0.5">
                            {task.description}
                          </p>
                        )}
                      </div>
                    </div>

                    {/* Right Meta: Assignee + Priority + Due Date + Status Dropdown */}
                    <div className="flex items-center gap-3 sm:gap-4 pl-8 sm:pl-0 flex-wrap shrink-0">
                      <div className="flex items-center gap-2 min-w-[130px]">
                        <Avatar className="size-6">
                          {task.assignedTo.photoUrl && (
                            <AvatarImage
                              src={task.assignedTo.photoUrl}
                              alt={task.assignedTo.firstName}
                            />
                          )}
                          <AvatarFallback className="text-[0.625rem]">
                            {getInitials(task.assignedTo.firstName, task.assignedTo.lastName)}
                          </AvatarFallback>
                        </Avatar>
                        <p className="text-xs font-medium text-foreground truncate">
                          {task.assignedTo.firstName} {task.assignedTo.lastName}
                        </p>
                      </div>

                      <div className="min-w-[64px]">
                        <PriorityTag priority={task.priority} />
                      </div>

                      <div className="min-w-[90px]">{renderDueDate(task.dueDate, isDone)}</div>

                      <select
                        value={task.status}
                        onChange={(e) => handleUpdateStatus(task.id, e.target.value)}
                        aria-label="Change status"
                        className="h-8 rounded-sm px-2 text-xs font-medium border border-input bg-card text-foreground cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/20"
                      >
                        <option value="TODO">To Do</option>
                        <option value="IN_PROGRESS">In Progress</option>
                        <option value="IN_REVIEW">In Review</option>
                        <option value="DONE">Completed</option>
                      </select>

                      <button
                        onClick={() => handleDeleteTask(task.id, task.title)}
                        className="text-muted-foreground hover:text-rose-700 hover:bg-rose-50 dark:hover:text-rose-400 dark:hover:bg-rose-500/10 p-2 rounded-md transition-colors"
                        title="Delete task"
                        aria-label="Delete task"
                      >
                        <Trash2 className="size-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ─── View 2: BOARD VIEW ───────────────────────────────────────────── */}
      {viewMode === 'board' && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-start">
          {[
            { id: 'TODO', label: 'To Do', dot: STATUS_CONFIG.TODO.dot },
            { id: 'IN_PROGRESS', label: 'In Progress', dot: STATUS_CONFIG.IN_PROGRESS.dot },
            { id: 'DONE', label: 'Completed', dot: STATUS_CONFIG.DONE.dot },
          ].map((col) => {
            const colTasks = filteredTasks.filter((t) => {
              if (col.id === 'IN_PROGRESS') {
                return t.status === 'IN_PROGRESS' || t.status === 'IN_REVIEW';
              }
              return t.status === col.id;
            });

            return (
              <div
                key={col.id}
                className="flex flex-col rounded-md border border-border bg-muted/40 p-3 min-h-[420px]"
              >
                {/* Column Header */}
                <div className="flex items-center justify-between px-1 pb-3">
                  <div className="flex items-center gap-2">
                    <span className={`size-2 rounded-full ${col.dot}`} aria-hidden="true" />
                    <h3 className="font-semibold text-sm text-foreground">{col.label}</h3>
                    <span className="rounded-sm bg-card border border-border px-1.5 text-xs font-medium tabular-nums text-muted-foreground">
                      {colTasks.length}
                    </span>
                  </div>

                  <button
                    onClick={() => {
                      setNewStatus(col.id as any);
                      setCreateModalOpen(true);
                    }}
                    className="p-1.5 rounded-md hover:bg-card text-muted-foreground hover:text-foreground transition-colors"
                    title={`Add task to ${col.label}`}
                    aria-label={`Add task to ${col.label}`}
                  >
                    <Plus className="size-4" />
                  </button>
                </div>

                {/* Cards */}
                <div className="space-y-2 flex-1">
                  {colTasks.length === 0 ? (
                    <div className="flex flex-col items-center justify-center py-10 text-center border border-dashed border-border rounded-md">
                      <p className="text-xs font-medium text-muted-foreground">No tasks in {col.label}</p>
                    </div>
                  ) : (
                    colTasks.map((task) => {
                      const isDone = task.status === 'DONE';

                      return (
                        <div
                          key={task.id}
                          className="rounded-md border border-border bg-card p-3 shadow-xs transition-colors hover:border-input"
                        >
                          <div className="flex items-center justify-between gap-2 mb-2">
                            <PriorityTag priority={task.priority} />
                            {task.category && (
                              <span className="text-xs text-muted-foreground truncate">
                                #{task.category}
                              </span>
                            )}
                          </div>

                          <h4
                            onClick={() => setSelectedTask(task)}
                            className={`text-sm font-medium cursor-pointer hover:underline underline-offset-2 leading-snug ${
                              isDone ? 'line-through text-muted-foreground' : 'text-foreground'
                            }`}
                          >
                            {task.title}
                          </h4>

                          {task.description && (
                            <p className="text-xs text-muted-foreground mt-1 line-clamp-2 leading-relaxed">
                              {task.description}
                            </p>
                          )}

                          <div className="mt-2.5">{renderDueDate(task.dueDate, isDone)}</div>

                          {/* Footer */}
                          <div className="mt-3 pt-2.5 border-t border-border flex items-center justify-between gap-2">
                            <div className="flex items-center gap-1.5 min-w-0">
                              <Avatar className="size-5 shrink-0">
                                {task.assignedTo.photoUrl && (
                                  <AvatarImage
                                    src={task.assignedTo.photoUrl}
                                    alt={task.assignedTo.firstName}
                                  />
                                )}
                                <AvatarFallback className="text-[0.5625rem]">
                                  {getInitials(
                                    task.assignedTo.firstName,
                                    task.assignedTo.lastName
                                  )}
                                </AvatarFallback>
                              </Avatar>
                              <span className="text-xs font-medium text-foreground truncate">
                                {task.assignedTo.firstName} {task.assignedTo.lastName}
                              </span>
                            </div>

                            <select
                              value={task.status}
                              onChange={(e) => handleUpdateStatus(task.id, e.target.value)}
                              aria-label="Change status"
                              className="h-7 text-xs font-medium bg-card rounded-sm px-1.5 border border-input text-foreground cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/20"
                            >
                              <option value="TODO">To Do</option>
                              <option value="IN_PROGRESS">In Progress</option>
                              <option value="DONE">Completed</option>
                            </select>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* ─── View 3: TEAM WORKLOAD MATRIX ─────────────────────────────────── */}
      {viewMode === 'team' && (
        <div className="space-y-5">
          {/* Top KPI Metrics Strip */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
            {[
              {
                label: 'Total Workforce',
                value: teamSummary.totalStaff,
                meta: `${teamSummary.staffWithTasks} assigned tasks`,
                tone: 'text-foreground',
              },
              {
                label: 'Completion Rate',
                value: `${teamSummary.teamVelocity}%`,
                meta: `${teamSummary.totalDoneTasks}/${teamSummary.totalAssignedTasks} tasks done`,
                tone: 'text-foreground',
              },
              {
                label: 'In-Flight Tasks',
                value: teamSummary.totalAssignedTasks - teamSummary.totalDoneTasks,
                meta: 'Active in-progress & todo',
                tone: 'text-foreground',
              },
              {
                label: 'Overdue / Blocked',
                value: teamSummary.totalOverdueTasks,
                meta: teamSummary.totalOverdueTasks > 0 ? 'Action required' : 'Deadlines on track',
                tone:
                  teamSummary.totalOverdueTasks > 0
                    ? 'text-rose-700 dark:text-rose-400'
                    : 'text-foreground',
              },
            ].map((kpi) => (
              <div key={kpi.label} className="p-4 rounded-md border border-border bg-card shadow-xs min-w-0">
                <p className="text-xs text-muted-foreground font-medium truncate">{kpi.label}</p>
                <p className={`text-xl sm:text-2xl font-bold tabular-nums mt-1 ${kpi.tone}`}>{kpi.value}</p>
                <p className="text-xs text-muted-foreground mt-0.5 truncate">{kpi.meta}</p>
              </div>
            ))}
          </div>

          {/* Team Workload Controls Toolbar */}
          <div className="flex flex-col md:flex-row md:items-center gap-2">
            <div className="relative w-full md:flex-1">
              <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground pointer-events-none" />
              <Input
                type="text"
                placeholder="Search staff by name, code (e.g. SX-001), or department..."
                value={teamSearch}
                onChange={(e) => setTeamSearch(e.target.value)}
                className="pl-9 pr-9 h-9 w-full"
              />
              {teamSearch && (
                <button
                  type="button"
                  onClick={() => setTeamSearch('')}
                  aria-label="Clear search"
                  className="absolute right-1.5 top-1/2 -translate-y-1/2 p-1.5 rounded-md text-muted-foreground hover:text-foreground hover:bg-muted cursor-pointer"
                >
                  <X className="size-3.5" />
                </button>
              )}
            </div>

            <div className="grid grid-cols-2 sm:flex sm:items-center gap-2 w-full md:w-auto">
              <select
                value={teamDeptFilter}
                onChange={(e) => setTeamDeptFilter(e.target.value)}
                aria-label="Filter by department"
                className={SELECT_CLASS}
              >
                <option value="ALL">All Depts</option>
                {uniqueDepartments.map((dept) => (
                  <option key={dept} value={dept}>{dept}</option>
                ))}
              </select>

              <select
                value={teamWorkloadFilter}
                onChange={(e) => setTeamWorkloadFilter(e.target.value as any)}
                aria-label="Filter by workload"
                className={SELECT_CLASS}
              >
                <option value="ALL">All Workloads</option>
                <option value="ACTIVE">With Active Tasks</option>
                <option value="OVERDUE">Overdue</option>
                <option value="COMPLETED">100% Done</option>
                <option value="AVAILABLE">Available (0)</option>
              </select>

              <select
                value={teamSortBy}
                onChange={(e) => setTeamSortBy(e.target.value as any)}
                aria-label="Sort team members"
                className={`col-span-2 sm:col-span-1 ${SELECT_CLASS}`}
              >
                <option value="assigned">Sort: Most Tasks</option>
                <option value="completion">Sort: Highest %</option>
                <option value="overdue">Sort: Most Overdue</option>
                <option value="name">Sort: Name (A-Z)</option>
              </select>
            </div>
          </div>

          {/* Employee Workload Cards Grid */}
          {filteredEmployeeStats.length === 0 ? (
            <div className="py-16 px-4 text-center rounded-md border border-border bg-card">
              <Users className="size-8 mx-auto text-muted-foreground mb-3" />
              <p className="font-medium text-sm text-foreground">No team members match your filters</p>
              <p className="text-sm text-muted-foreground mt-1">
                Try clearing the search query or changing department filters.
              </p>
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setTeamSearch('');
                  setTeamDeptFilter('ALL');
                  setTeamWorkloadFilter('ALL');
                }}
                className="mt-4"
              >
                Reset Filters
              </Button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {filteredEmployeeStats.map((emp) => {
                const isExpanded = expandedEmpId === emp.id;

                return (
                  <div
                    key={emp.id}
                    className="flex flex-col rounded-md border border-border bg-card p-4 sm:p-5 shadow-xs"
                  >
                    {/* Top Identity Row */}
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <Avatar className="size-10 shrink-0">
                          {emp.photoUrl && (
                            <AvatarImage src={emp.photoUrl} alt={emp.firstName} />
                          )}
                          <AvatarFallback className="text-sm">
                            {getInitials(emp.firstName, emp.lastName)}
                          </AvatarFallback>
                        </Avatar>
                        <div className="min-w-0">
                          <h4 className="font-semibold text-sm text-foreground truncate">
                            {emp.firstName} {emp.lastName}
                          </h4>
                          <p className="text-xs text-muted-foreground truncate">
                            {emp.positionTitle || 'Staff Member'}
                          </p>
                          <div className="flex items-center gap-1.5 mt-1 flex-wrap">
                            <span className="font-mono text-xs px-1.5 rounded-sm bg-muted border border-border text-muted-foreground">
                              {emp.employeeCode}
                            </span>
                            <span className="text-xs px-1.5 rounded-sm bg-muted border border-border text-foreground truncate max-w-[120px]">
                              {emp.departmentName || 'General'}
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Workload Status Badge */}
                      <span className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-sm text-xs font-medium ring-1 ring-inset shrink-0 ${emp.loadStatus.badge}`}>
                        <span className={`size-1.5 rounded-full ${emp.loadStatus.dot}`} />
                        {emp.loadStatus.label}
                      </span>
                    </div>

                    {/* Progress Bar & Rate */}
                    <div className="mt-4 pt-4 border-t border-border">
                      <div className="flex items-center justify-between text-xs mb-1.5">
                        <span className="font-medium text-muted-foreground">Completion Velocity</span>
                        <span className="font-medium tabular-nums text-foreground">
                          {emp.completed} / {emp.totalAssigned} done ({emp.completionRate}%)
                        </span>
                      </div>
                      <div className="h-1.5 w-full rounded-full bg-muted overflow-hidden">
                        <div
                          className="h-full rounded-full bg-indigo-800 dark:bg-indigo-400 transition-all duration-500"
                          style={{ width: `${emp.completionRate}%` }}
                        />
                      </div>
                    </div>

                    {/* 4-Item Telemetry Matrix */}
                    <div className="grid grid-cols-4 mt-4 rounded-sm border border-border divide-x divide-border text-center">
                      {[
                        { label: 'Assigned', value: emp.totalAssigned, tone: 'text-foreground' },
                        { label: 'Done', value: emp.completed, tone: 'text-foreground' },
                        { label: 'Pending', value: emp.inProgress + emp.todo, tone: 'text-foreground' },
                        {
                          label: 'Overdue',
                          value: emp.overdue,
                          tone: emp.overdue > 0 ? 'text-rose-700 dark:text-rose-400' : 'text-muted-foreground',
                        },
                      ].map((stat) => (
                        <div key={stat.label} className="py-2 px-1">
                          <span className="text-xs text-muted-foreground block truncate">{stat.label}</span>
                          <span className={`text-base font-semibold tabular-nums ${stat.tone}`}>{stat.value}</span>
                        </div>
                      ))}
                    </div>

                    {/* Action Bar */}
                    <div className="flex flex-wrap items-center justify-between gap-2 mt-4 pt-3 border-t border-border">
                      <div className="flex items-center gap-1 flex-wrap">
                        {emp.totalAssigned > 0 && (
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() => setExpandedEmpId(isExpanded ? null : emp.id)}
                            aria-expanded={isExpanded}
                            className="-ml-2"
                          >
                            <span>Tasks ({emp.totalAssigned})</span>
                            {isExpanded ? <ChevronUp className="size-3.5" /> : <ChevronDown className="size-3.5" />}
                          </Button>
                        )}
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => {
                            setSelectedEmployeeId(emp.id);
                            setViewMode('list');
                          }}
                          title="Open detailed list view filtered for this staff"
                          className="text-muted-foreground hover:text-foreground"
                        >
                          <span>Inspect in List</span>
                          <ExternalLink className="size-3.5" />
                        </Button>
                      </div>

                      <Button
                        type="button"
                        size="sm"
                        onClick={() => {
                          setAssigneeForNewTask(emp.id);
                          setCreateModalOpen(true);
                        }}
                        className="ml-auto sm:ml-0"
                      >
                        <Plus className="size-3.5" />
                        <span>Assign</span>
                      </Button>
                    </div>

                    {/* Expanded Task Roster within Card */}
                    {isExpanded && emp.tasks.length > 0 && (
                      <div className="mt-4 pt-3 border-t border-border space-y-2">
                        <div className="flex items-center justify-between text-xs font-medium text-muted-foreground">
                          <span>Assigned tasks</span>
                          <span>Status</span>
                        </div>
                        <div className="max-h-56 overflow-y-auto rounded-sm border border-border divide-y divide-border">
                          {emp.tasks.map((task) => {
                            const isDone = task.status === 'DONE';

                            return (
                              <div
                                key={task.id}
                                className={`flex items-center justify-between px-2.5 py-2 text-xs transition-colors hover:bg-muted/50 ${
                                  isDone ? 'bg-muted/30' : ''
                                }`}
                              >
                                <div className="flex items-center gap-2 min-w-0 flex-1">
                                  <button
                                    onClick={() => handleUpdateStatus(task.id, isDone ? 'IN_PROGRESS' : 'DONE')}
                                    aria-label={isDone ? 'Reopen task' : 'Mark as Completed'}
                                    className="shrink-0 rounded-full text-muted-foreground hover:text-foreground transition-colors"
                                  >
                                    {isDone ? (
                                      <CheckCircle2 className="size-4 text-emerald-600 dark:text-emerald-400" />
                                    ) : (
                                      <Circle className="size-4" />
                                    )}
                                  </button>
                                  <span
                                    onClick={() => setSelectedTask(task)}
                                    className={`truncate cursor-pointer hover:underline font-medium ${
                                      isDone ? 'line-through text-muted-foreground' : 'text-foreground'
                                    }`}
                                  >
                                    {task.title}
                                  </span>
                                </div>

                                <div className="flex items-center gap-2 shrink-0 ml-2">
                                  <span
                                    className={`size-2 rounded-full ${(PRIORITY_CONFIG[task.priority] || PRIORITY_CONFIG.MEDIUM).dot}`}
                                    title={`${(PRIORITY_CONFIG[task.priority] || PRIORITY_CONFIG.MEDIUM).label} priority`}
                                  />
                                  <select
                                    value={task.status}
                                    onChange={(e) => handleUpdateStatus(task.id, e.target.value)}
                                    aria-label="Change status"
                                    className="h-7 rounded-sm px-1 text-xs font-medium border border-input bg-card text-foreground cursor-pointer focus-visible:outline-none"
                                  >
                                    <option value="TODO">To Do</option>
                                    <option value="IN_PROGRESS">In Progress</option>
                                    <option value="IN_REVIEW">In Review</option>
                                    <option value="DONE">Done</option>
                                  </select>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ─── Task Details Modal ───────────────────────────────────────────── */}
      {selectedTask && (
        <Dialog open={!!selectedTask} onOpenChange={() => setSelectedTask(null)}>
          <DialogContent className="sm:max-w-lg p-4 sm:p-6">
            <DialogHeader>
              <span className="text-xs font-medium text-muted-foreground">Task specification</span>
              <DialogTitle className="text-lg">{selectedTask.title}</DialogTitle>
              <DialogDescription>
                Assigned to {selectedTask.assignedTo.firstName}{' '}
                {selectedTask.assignedTo.lastName} ({selectedTask.assignedTo.employeeCode})
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4 text-sm">
              {/* Assignee Card */}
              <div className="flex items-center gap-3 p-3 rounded-sm border border-border bg-muted/50">
                <Avatar className="size-10">
                  {selectedTask.assignedTo.photoUrl && (
                    <AvatarImage
                      src={selectedTask.assignedTo.photoUrl}
                      alt={selectedTask.assignedTo.firstName}
                    />
                  )}
                  <AvatarFallback className="text-xs">
                    {getInitials(
                      selectedTask.assignedTo.firstName,
                      selectedTask.assignedTo.lastName
                    )}
                  </AvatarFallback>
                </Avatar>
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-foreground">
                    {selectedTask.assignedTo.firstName} {selectedTask.assignedTo.lastName}
                  </p>
                  <p className="text-muted-foreground text-xs truncate">
                    {selectedTask.assignedTo.position?.title || 'Staff'} ·{' '}
                    {selectedTask.assignedTo.department?.name || 'Department'}
                  </p>
                </div>
                <span className="rounded-sm bg-card border border-border px-1.5 py-0.5 font-mono text-xs text-foreground">
                  {selectedTask.assignedTo.employeeCode}
                </span>
              </div>

              {/* Status and Priority */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-foreground mb-1.5">Status</label>
                  <select
                    value={selectedTask.status}
                    onChange={(e) => {
                      const next = e.target.value;
                      handleUpdateStatus(selectedTask.id, next);
                      setSelectedTask({ ...selectedTask, status: next });
                    }}
                    className={`w-full ${SELECT_CLASS}`}
                  >
                    <option value="TODO">To Do</option>
                    <option value="IN_PROGRESS">In Progress</option>
                    <option value="IN_REVIEW">In Review</option>
                    <option value="DONE">Completed</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-foreground mb-1.5">Priority</label>
                  <div className="flex h-9 items-center">
                    <PriorityTag priority={selectedTask.priority} />
                  </div>
                </div>
              </div>

              {/* Description */}
              <div>
                <label className="block text-xs font-medium text-foreground mb-1.5">
                  Description / Instructions
                </label>
                <div
                  className={`p-3 rounded-sm border border-border bg-muted/40 leading-relaxed min-h-[60px] ${
                    selectedTask.description ? 'text-foreground' : 'text-muted-foreground'
                  }`}
                >
                  {selectedTask.description || 'No detailed instructions provided.'}
                </div>
              </div>

              {/* Meta */}
              <dl className="grid grid-cols-2 gap-3 text-xs">
                <div>
                  <dt className="text-muted-foreground">Category</dt>
                  <dd className="text-foreground font-medium mt-0.5">#{selectedTask.category || 'General'}</dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">Due Date</dt>
                  <dd className="text-foreground font-medium mt-0.5">
                    {selectedTask.dueDate
                      ? new Date(selectedTask.dueDate).toLocaleDateString()
                      : 'No deadline set'}
                  </dd>
                </div>
              </dl>
            </div>

            <DialogFooter className="mt-4 gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => handleDeleteTask(selectedTask.id, selectedTask.title)}
                className="text-rose-700 hover:text-rose-800 hover:bg-rose-50 dark:text-rose-400 dark:hover:text-rose-300 dark:hover:bg-rose-500/10"
              >
                <Trash2 className="size-3.5" />
                Delete Task
              </Button>
              <Button variant="outline" size="sm" onClick={() => setSelectedTask(null)}>
                Close
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}

      {/* ─── Linear Task Modal ────────────────────────────────────────── */}
      <LinearTaskModal
        open={createModalOpen}
        onOpenChange={(open) => {
          setCreateModalOpen(open);
          if (!open) setAssigneeForNewTask(undefined);
        }}
        employees={employees}
        defaultEmployeeId={assigneeForNewTask || (selectedEmployeeId !== 'ALL' ? selectedEmployeeId : undefined)}
        defaultStatus={newStatus}
        onTaskCreated={(createdTask) => {
          setTasks((prev) => [createdTask, ...prev]);
        }}
      />
    </div>
  );
}
