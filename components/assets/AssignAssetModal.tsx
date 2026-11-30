'use client';

import React, { useState, useEffect } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Info } from 'lucide-react';
import { toast } from 'sonner';

export function AssignAssetModal({
  open,
  onOpenChange,
  asset,
  employees = [],
  onSuccess,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  asset: any | null;
  employees: any[];
  onSuccess?: () => void;
}) {
  const [employeeId, setEmployeeId] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (asset?.assignedToId) {
      setEmployeeId(asset.assignedToId);
    } else if (employees.length > 0) {
      setEmployeeId(employees[0].id);
    }
  }, [asset, employees]);

  if (!asset) return null;

  const handleAssign = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!employeeId) {
      toast.error('Please select an employee');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch(`/api/assets/${asset.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'ASSIGN',
          employeeId,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error?.message || data.error || 'Failed to assign asset');
      }

      toast.success(`Asset assigned successfully to employee`);
      onOpenChange(false);
      onSuccess?.();
    } catch (err: any) {
      toast.error(err.message || 'Error assigning asset');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md p-4 sm:p-6">
        <DialogHeader>
          <DialogTitle>Assign Asset</DialogTitle>
          <DialogDescription>
            Issue hardware device to a verified employee.
          </DialogDescription>
        </DialogHeader>

        {/* Asset Brief */}
        <div className="p-3 rounded-sm bg-muted/60 border border-border text-sm space-y-1">
          <div className="flex items-center justify-between gap-3">
            <span className="font-medium text-foreground">{asset.name}</span>
            <span className="font-mono bg-card text-foreground border border-border px-1.5 py-0.5 rounded-sm text-xs">
              {asset.assetTag}
            </span>
          </div>
          {asset.model && <p className="text-xs text-muted-foreground">{asset.model}</p>}
          {asset.serialNumber && (
            <p className="text-muted-foreground font-mono text-xs">SN: {asset.serialNumber}</p>
          )}
        </div>

        <form onSubmit={handleAssign} className="space-y-4 pt-4">
          <div>
            <label className="block text-xs font-medium text-foreground mb-1.5">
              Select Assignee (Employee) <span className="text-rose-600 dark:text-rose-400">*</span>
            </label>
            <div>
              <select
                value={employeeId}
                onChange={(e) => setEmployeeId(e.target.value)}
                required
                className="w-full h-9 px-3 rounded-md bg-card border border-input text-foreground text-sm shadow-xs transition-colors focus-visible:outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/20"
              >
                {employees.map((emp) => (
                  <option key={emp.id} value={emp.id}>
                    {emp.firstName} {emp.lastName} ({emp.employeeCode}) — {emp.department?.name || 'Staff'}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex items-start gap-2 text-muted-foreground text-xs">
            <Info className="size-3.5 shrink-0 mt-0.5" />
            <p>
              Once assigned, this asset will automatically reflect in the employee's personal profile and audit log.
            </p>
          </div>

          <DialogFooter className="pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={submitting}
            >
              {submitting ? 'Assigning...' : 'Confirm Handover'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
