'use client';

import React, { useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { toast } from 'sonner';

export function AddTaskModal({
  open,
  onOpenChange,
  employees = [],
  defaultEmployeeId,
  onSuccess,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  employees: any[];
  defaultEmployeeId?: string;
  onSuccess?: () => void;
}) {
  const [employeeId, setEmployeeId] = useState(defaultEmployeeId || employees[0]?.id || '');
  const [type, setType] = useState('ONBOARDING');
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('HR');
  const [assignedTo, setAssignedTo] = useState('HR Operations');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);

  React.useEffect(() => {
    if (defaultEmployeeId) {
      setEmployeeId(defaultEmployeeId);
    } else if (employees.length > 0 && !employeeId) {
      setEmployeeId(employees[0].id);
    }
  }, [defaultEmployeeId, employees, employeeId]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!employeeId || !title.trim()) {
      toast.error('Employee and task title are required');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/onboarding', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          employeeId,
          type,
          title: title.trim(),
          category,
          assignedTo: assignedTo.trim(),
          notes: notes.trim() || undefined,
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error?.message || 'Failed to add task');

      toast.success('Task added to employee checklist');
      setTitle('');
      setNotes('');
      onOpenChange(false);
      onSuccess?.();
    } catch (err: any) {
      toast.error(err.message || 'Error adding task');
    } finally {
      setSubmitting(false);
    }
  };

  const labelClass = 'block text-xs font-medium text-foreground mb-1.5';
  const selectClass =
    'w-full h-9 px-3 rounded-md bg-card border border-input text-foreground text-sm shadow-xs transition-colors focus-visible:outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/20';

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md p-4 sm:p-6">
        <DialogHeader>
          <DialogTitle>Add Lifecycle Task</DialogTitle>
          <DialogDescription>
            Create a checklist milestone for new hire onboarding or exit clearance.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Type Selector (segmented) */}
          <div>
            <label className={labelClass}>Lifecycle Stage</label>
            <div className="grid grid-cols-2 gap-1 p-1 rounded-md bg-muted border border-border">
              {[
                { id: 'ONBOARDING', label: 'New Hire Onboarding' },
                { id: 'OFFBOARDING', label: 'Exit / Offboarding' },
              ].map((item) => (
                <button
                  key={item.id}
                  type="button"
                  aria-pressed={type === item.id}
                  onClick={() => setType(item.id)}
                  className={`h-8 px-2 rounded-sm text-xs font-medium transition-colors ${
                    type === item.id
                      ? 'bg-card text-foreground shadow-xs ring-1 ring-border'
                      : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          {/* Employee */}
          <div>
            <label className={labelClass}>Employee</label>
            <select
              value={employeeId}
              onChange={(e) => setEmployeeId(e.target.value)}
              className={selectClass}
            >
              {employees.map((emp) => (
                <option key={emp.id} value={emp.id}>
                  {emp.firstName} {emp.lastName} ({emp.employeeCode})
                </option>
              ))}
            </select>
          </div>

          {/* Task Title */}
          <div>
            <label className={labelClass}>
              Task Milestone <span className="text-rose-600 dark:text-rose-400">*</span>
            </label>
            <Input
              required
              placeholder="e.g. Issue Workstation & M2 Mac, Collect Signed NDA"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
          </div>

          {/* Category & Assignee */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className={labelClass}>Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className={selectClass}
              >
                <option value="HR">HR / Compliance</option>
                <option value="IT">IT / Equipment</option>
                <option value="FINANCE">Finance / Payroll</option>
                <option value="ADMIN">Admin / Facility</option>
              </select>
            </div>

            <div>
              <label className={labelClass}>Assigned Department</label>
              <Input
                placeholder="e.g. IT Operations"
                value={assignedTo}
                onChange={(e) => setAssignedTo(e.target.value)}
              />
            </div>
          </div>

          {/* Notes */}
          <div>
            <label className={labelClass}>Notes / Instructions</label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g. Requires serial number logging in Assets registry."
              className="w-full px-3 py-2 rounded-md bg-card border border-input text-foreground text-sm placeholder:text-muted-foreground shadow-xs transition-colors focus-visible:outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/20 resize-none"
            />
          </div>

          <DialogFooter className="pt-4">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={submitting}>
              {submitting ? 'Adding...' : 'Add Task'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
