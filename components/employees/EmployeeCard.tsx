'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  Plus,
  ArrowRight,
  CheckCircle2,
  Circle,
} from 'lucide-react';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';

export interface TaskItem {
  id: string;
  title: string;
  description?: string | null;
  priority: string;
  status: string;
  dueDate?: string | Date | null;
  category?: string | null;
}

export interface EmployeeCardProps {
  employee: {
    id: string;
    employeeCode: string;
    firstName: string;
    lastName: string;
    email: string;
    phone: string;
    department?: { name: string };
    position?: { title: string };
    manager?: { firstName: string; lastName: string } | null;
    workLocation?: string;
    joiningDate?: string;
    headline?: string | null;
    businessPhone?: string | null;
    photoUrl?: string | null;
    tasks?: TaskItem[];
  };
  onAssignTask?: (employee: any) => void;
  onTaskStatusChange?: (taskId: string, newStatus: string) => void;
}

export function EmployeeCard({ employee, onAssignTask, onTaskStatusChange }: EmployeeCardProps) {
  const [localTasks, setLocalTasks] = useState<TaskItem[]>(employee.tasks || []);
  const [updatingTaskId, setUpdatingTaskId] = useState<string | null>(null);

  // Sync if prop changes
  React.useEffect(() => {
    setLocalTasks(employee.tasks || []);
  }, [employee.tasks]);

  const fullName = `${employee.firstName} ${employee.lastName}`;
  const initials = `${employee.firstName[0] || ''}${employee.lastName[0] || ''}`.toUpperCase();

  const activeTasks = localTasks.filter((t) => t.status !== 'DONE');
  const completedCount = localTasks.filter((t) => t.status === 'DONE').length;

  // Workload badge styling based on active task count
  const getWorkloadStatus = () => {
    const count = activeTasks.length;
    if (count === 0) {
      return {
        label: 'Available',
        className: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-400/25',
        dot: 'bg-emerald-500',
      };
    }
    if (count <= 2) {
      return {
        label: `${count} Active ${count === 1 ? 'Task' : 'Tasks'}`,
        className: 'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-500/15 dark:text-blue-300 dark:border-blue-400/25',
        dot: 'bg-blue-500',
      };
    }
    if (count <= 4) {
      return {
        label: `${count} Tasks (Moderate)`,
        className: 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-400/25',
        dot: 'bg-amber-500',
      };
    }
    return {
      label: `${count} Tasks (High Load)`,
      className: 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-500/15 dark:text-rose-300 dark:border-rose-400/25',
      dot: 'bg-rose-500',
    };
  };

  const workload = getWorkloadStatus();
  const capacityPercent = Math.min(100, Math.round((activeTasks.length / 5) * 100));
  const capacityColor =
    capacityPercent === 0
      ? 'bg-emerald-500'
      : capacityPercent <= 40
      ? 'bg-blue-500'
      : capacityPercent <= 80
      ? 'bg-amber-500'
      : 'bg-rose-500';

  // Toggle task status
  const handleToggleTaskStatus = async (task: TaskItem) => {
    const nextStatus = task.status === 'DONE' ? 'IN_PROGRESS' : 'DONE';
    setUpdatingTaskId(task.id);

    // Optimistic UI update
    setLocalTasks((prev) =>
      prev.map((t) => (t.id === task.id ? { ...t, status: nextStatus } : t))
    );

    try {
      const res = await fetch(`/api/tasks/${task.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: nextStatus }),
      });

      const data = await res.json();
      if (data.success) {
        toast.success(
          nextStatus === 'DONE'
            ? `Marked "${task.title}" as completed`
            : `Reopened "${task.title}"`
        );
        if (onTaskStatusChange) {
          onTaskStatusChange(task.id, nextStatus);
        }
      } else {
        // Revert on error
        setLocalTasks((prev) =>
          prev.map((t) => (t.id === task.id ? { ...t, status: task.status } : t))
        );
        toast.error('Failed to update task status');
      }
    } catch {
      setLocalTasks((prev) =>
        prev.map((t) => (t.id === task.id ? { ...t, status: task.status } : t))
      );
      toast.error('Network error updating task');
    } finally {
      setUpdatingTaskId(null);
    }
  };

  const getPriorityBadge = (p: string) => {
    switch (p.toUpperCase()) {
      case 'URGENT':
        return 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-500/15 dark:text-rose-300 dark:border-rose-400/25';
      case 'HIGH':
        return 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-400/25';
      case 'MEDIUM':
        return 'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-500/15 dark:text-blue-300 dark:border-blue-400/25';
      default:
        return 'bg-muted text-foreground border-border';
    }
  };

  const formatDueDate = (d?: string | Date | null) => {
    if (!d) return null;
    const date = new Date(d);
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  };

  return (
    <article className="relative flex h-full flex-col overflow-hidden rounded-md border bg-card p-4 shadow-xs transition-colors hover:border-input sm:p-5">
      {/* Header Bar with Code & Workload Badge */}
      <div className="flex items-center justify-between gap-2 border-b pb-3.5">
        <span className="font-mono text-xs font-medium text-foreground bg-muted px-2 py-0.5 rounded-sm">
          {employee.employeeCode}
        </span>

        {/* Workload Status Pill */}
        <span
          className={`inline-flex items-center gap-1.5 rounded-sm border px-2 py-0.5 text-xs font-medium ${workload.className}`}
        >
          <span className={`size-1.5 rounded-full ${workload.dot}`} />
          {workload.label}
        </span>
      </div>

      {/* Employee Profile Identity */}
      <div className="mt-4 flex items-center gap-3.5">
        <div className="relative">
          <Avatar className="size-12">
            {employee.photoUrl && <AvatarImage src={employee.photoUrl} alt={fullName} />}
            <AvatarFallback className="text-sm">
              {initials}
            </AvatarFallback>
          </Avatar>
          <span className="absolute bottom-0 right-0 size-3 rounded-full bg-emerald-500 ring-2 ring-card" title="Active on duty" />
        </div>

        <div className="min-w-0 flex-1">
          <h3 className="truncate text-base font-semibold tracking-tight text-foreground">
            <Link href={`/employees/${employee.id}`} className="hover:underline">
              {fullName}
            </Link>
          </h3>
          <p className="truncate text-sm text-muted-foreground">
            {employee.position?.title || 'Staff Position'}
          </p>
          <p className="mt-0.5 truncate text-xs text-muted-foreground">
            {employee.department?.name || 'Department'}
          </p>
        </div>
      </div>

      {/* Visual Workload Capacity Gauge */}
      <div className="mt-3.5 pt-3 border-t">
        <div className="flex items-center justify-between text-xs mb-1.5">
          <span className="text-muted-foreground font-medium">Workload</span>
          <span className="font-medium tabular-nums text-foreground">{capacityPercent}% capacity</span>
        </div>
        <div className="h-1.5 w-full rounded-full bg-muted overflow-hidden">
          <div
            className={`h-full rounded-full ${capacityColor} transition-[width] duration-500`}
            style={{ width: `${Math.max(5, capacityPercent)}%` }}
          />
        </div>
      </div>

      {/* Assigned Tasks Section */}
      <div className="mt-3.5 flex-1 rounded-sm border bg-muted/40 p-3 flex flex-col">
        <div className="flex items-center justify-between gap-2 mb-2">
          <div className="text-xs font-semibold text-foreground">
            Assigned Tasks ({localTasks.length})
          </div>
          {completedCount > 0 && (
            <span className="text-xs text-emerald-700 dark:text-emerald-400 font-medium">
              {completedCount} completed
            </span>
          )}
        </div>

        {/* Task List or Empty State */}
        {localTasks.length === 0 ? (
          <div className="my-auto py-5 text-center">
            <p className="text-xs text-muted-foreground">No tasks currently assigned</p>
            <p className="text-xs text-emerald-700 dark:text-emerald-400 font-medium mt-0.5">
              Ready for new assignments
            </p>
          </div>
        ) : (
          <div className="space-y-2 flex-1">
            {localTasks.slice(0, 3).map((task) => {
              const isDone = task.status === 'DONE';
              const isUpdating = updatingTaskId === task.id;

              return (
                <div
                  key={task.id}
                  className={`flex items-start gap-2 rounded-sm border p-2 text-xs transition-colors ${
                    isDone
                      ? 'bg-muted/60'
                      : 'bg-card hover:border-input'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => handleToggleTaskStatus(task)}
                    disabled={isUpdating}
                    className="mt-0.5 text-muted-foreground hover:text-foreground transition-colors cursor-pointer shrink-0"
                    title={isDone ? 'Mark as In Progress' : 'Mark as Done'}
                    aria-label={isDone ? 'Mark as In Progress' : 'Mark as Done'}
                  >
                    {isDone ? (
                      <CheckCircle2 className="size-3.5 text-emerald-700 dark:text-emerald-400" />
                    ) : (
                      <Circle className="size-3.5" />
                    )}
                  </button>

                  <div className="min-w-0 flex-1">
                    <p
                      className={`truncate font-medium leading-tight ${
                        isDone ? 'line-through text-muted-foreground' : 'text-foreground'
                      }`}
                      title={task.title}
                    >
                      {task.title}
                    </p>

                    <div className="mt-1 flex flex-wrap items-center gap-1.5 text-xs">
                      <span
                        className={`rounded-sm px-1.5 py-px font-medium border ${getPriorityBadge(
                          task.priority
                        )}`}
                      >
                        {task.priority}
                      </span>

                      {task.category && (
                        <span className="text-muted-foreground font-mono">
                          #{task.category}
                        </span>
                      )}

                      {task.dueDate && (
                        <span className="ml-auto text-muted-foreground">
                          Due {formatDueDate(task.dueDate)}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}

            {localTasks.length > 3 && (
              <p className="text-xs text-center font-medium text-muted-foreground pt-1">
                + {localTasks.length - 3} more assigned tasks
              </p>
            )}
          </div>
        )}
      </div>

      {/* Card Action Footer */}
      <div className="mt-4 pt-3 border-t flex items-center gap-2">
        <Button
          type="button"
          size="sm"
          onClick={() => onAssignTask?.(employee)}
          className="flex-1 h-9 gap-1.5"
        >
          <Plus className="size-4" />
          <span>Assign Task</span>
        </Button>

        <Link href={`/employees/${employee.id}`} className="shrink-0">
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="h-9 px-3"
          >
            <span>Profile</span>
            <ArrowRight className="size-4" />
          </Button>
        </Link>
      </div>
    </article>
  );
}
