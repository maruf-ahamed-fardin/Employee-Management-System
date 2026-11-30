'use client';

import Link from 'next/link';
import { Table, TableHeader, TableBody, TableHead, TableRow, TableCell } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Avatar } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { formatDate } from '@/lib/utils/date';
import { Eye, Edit3, Trash2, Plus, CheckSquare } from 'lucide-react';
import { toast } from 'sonner';
import { confirmDialog } from '@/components/ui/confirm';

export interface EmployeeTableProps {
  employees: any[];
  onDelete?: (id: string) => void;
  onAssignTask?: (employee: any) => void;
}

export function EmployeeTable({ employees = [], onDelete, onAssignTask }: EmployeeTableProps) {
  const handleDelete = async (id: string, name: string) => {
    const confirmed = await confirmDialog({
      title: 'Delete this employee?',
      description: `${name} will be removed from the employee directory.`,
      confirmLabel: 'Delete Employee',
      tone: 'danger',
    });
    if (!confirmed) return;
    try {
      const res = await fetch(`/api/employees/${id}`, { method: 'DELETE' });
      const data = await res.json();
      if (data.success) {
        toast.success(`Employee ${name} deleted`);
        if (onDelete) onDelete(id);
      } else {
        toast.error(data.error || 'Failed to delete employee');
      }
    } catch {
      toast.error('Error deleting employee');
    }
  };

  return (
    <div className="rounded-md border bg-card overflow-hidden shadow-xs">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Employee</TableHead>
            <TableHead>Code</TableHead>
            <TableHead>Department</TableHead>
            <TableHead>Assigned Tasks</TableHead>
            <TableHead>Workload</TableHead>
            <TableHead>Status</TableHead>
            <TableHead className="text-right">Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {employees.length === 0 ? (
            <TableRow>
              <TableCell colSpan={7} className="h-32 text-center text-muted-foreground">
                No employees found matching criteria.
              </TableCell>
            </TableRow>
          ) : (
            employees.map((emp) => {
              const fullName = `${emp.firstName} ${emp.lastName}`;
              const initials = `${emp.firstName[0] || ''}${emp.lastName[0] || ''}`.toUpperCase();
              const tasks = emp.tasks || [];
              const activeTasks = tasks.filter((t: any) => t.status !== 'DONE');
              const topTask = activeTasks[0] || tasks[0];

              return (
                <TableRow key={emp.id} className="hover:bg-muted/60">
                  <TableCell>
                    <div className="flex items-center gap-3">
                      <Avatar initials={initials} src={emp.photoUrl} size="sm" />
                      <div className="min-w-0">
                        <Link
                          href={`/employees/${emp.id}`}
                          className="font-medium text-foreground hover:text-brand-blue hover:underline transition-colors block truncate"
                        >
                          {fullName}
                        </Link>
                        <p className="text-xs text-muted-foreground truncate">{emp.position?.title || emp.email}</p>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell className="font-mono text-xs text-foreground">
                    {emp.employeeCode}
                  </TableCell>
                  <TableCell className="text-sm text-foreground">
                    {emp.department?.name || 'General'}
                  </TableCell>
                  <TableCell>
                    {topTask ? (
                      <div className="max-w-[200px]">
                        <p className="text-xs font-medium text-foreground truncate" title={topTask.title}>
                          {topTask.title}
                        </p>
                        <span className="text-xs text-muted-foreground">
                          {activeTasks.length} active {activeTasks.length === 1 ? 'task' : 'tasks'}
                        </span>
                      </div>
                    ) : (
                      <span className="text-xs text-muted-foreground">No active tasks</span>
                    )}
                  </TableCell>
                  <TableCell>
                    <div className="w-28 space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span
                          className={`font-medium ${
                            activeTasks.length === 0
                              ? 'text-emerald-700 dark:text-emerald-400'
                              : activeTasks.length <= 2
                              ? 'text-blue-700 dark:text-blue-400'
                              : 'text-amber-700 dark:text-amber-400'
                          }`}
                        >
                          {activeTasks.length === 0
                            ? 'Available'
                            : `${activeTasks.length} active`}
                        </span>
                        <span className="tabular-nums text-muted-foreground">
                          {Math.min(100, Math.round((activeTasks.length / 5) * 100))}%
                        </span>
                      </div>
                      <div className="h-1.5 w-full rounded-full bg-muted overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-[width] duration-300 ${
                            activeTasks.length === 0
                              ? 'bg-emerald-500'
                              : activeTasks.length <= 2
                              ? 'bg-blue-500'
                              : 'bg-amber-500'
                          }`}
                          style={{
                            width: `${Math.max(8, Math.min(100, Math.round((activeTasks.length / 5) * 100)))}%`,
                          }}
                        />
                      </div>
                    </div>
                  </TableCell>
                  <TableCell>
                    <Badge variant={emp.status === 'ACTIVE' ? 'success' : 'secondary'}>
                      {emp.status}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex items-center justify-end gap-1">
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => onAssignTask?.(emp)}
                        title="Assign Task"
                        aria-label="Assign Task"
                        className="h-8 gap-1 px-2 text-xs font-medium text-foreground"
                      >
                        <Plus className="size-3.5" />
                        <span className="hidden sm:inline">Assign</span>
                      </Button>

                      <Link
                        href={`/employees/${emp.id}`}
                        title="View Profile"
                        aria-label="View Profile"
                        className="rounded-md p-2 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                      >
                        <Eye className="size-4" />
                      </Link>

                      <Link
                        href={`/employees/${emp.id}/edit`}
                        title="Edit Record"
                        aria-label="Edit Record"
                        className="rounded-md p-2 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                      >
                        <Edit3 className="size-4" />
                      </Link>

                      <button
                        type="button"
                        onClick={() => handleDelete(emp.id, fullName)}
                        title="Delete Employee"
                        aria-label="Delete Employee"
                        className="rounded-md p-2 text-muted-foreground transition-colors hover:bg-rose-50 hover:text-rose-700 dark:hover:bg-rose-500/15 dark:hover:text-rose-300 cursor-pointer"
                      >
                        <Trash2 className="size-4" />
                      </button>
                    </div>
                  </TableCell>
                </TableRow>
              );
            })
          )}
        </TableBody>
      </Table>
    </div>
  );
}
