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
import { Laptop, Monitor, Smartphone, Headphones, Armchair, Box } from 'lucide-react';
import { toast } from 'sonner';

const CATEGORIES = [
  { value: 'LAPTOP', label: 'Laptop / Workstation', icon: Laptop },
  { value: 'MONITOR', label: 'Display / Monitor', icon: Monitor },
  { value: 'MOBILE', label: 'Mobile / Testing Device', icon: Smartphone },
  { value: 'PERIPHERAL', label: 'Keyboard / Peripheral', icon: Headphones },
  { value: 'FURNITURE', label: 'Office Furniture', icon: Armchair },
  { value: 'OTHER', label: 'Other Equipment', icon: Box },
];

const LABEL_CLASS = 'block text-xs font-medium text-foreground mb-1.5';
const SELECT_CLASS =
  'w-full h-9 px-3 rounded-md bg-card border border-input text-foreground text-sm shadow-xs transition-colors focus-visible:outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/20';

const CONDITIONS = [
  { value: 'NEW', label: 'Brand New (Mint)' },
  { value: 'GOOD', label: 'Good (Minor wear)' },
  { value: 'FAIR', label: 'Fair (Functional)' },
  { value: 'DAMAGED', label: 'Damaged / Needs Repair' },
];

export function AddAssetModal({
  open,
  onOpenChange,
  employees = [],
  onSuccess,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  employees: any[];
  onSuccess?: () => void;
}) {
  const [name, setName] = useState('');
  const [category, setCategory] = useState('LAPTOP');
  const [assetTag, setAssetTag] = useState('');
  const [model, setModel] = useState('');
  const [serialNumber, setSerialNumber] = useState('');
  const [purchaseCost, setPurchaseCost] = useState('');
  const [purchaseDate, setPurchaseDate] = useState(new Date().toISOString().split('T')[0]);
  const [condition, setCondition] = useState('GOOD');
  const [assignedToId, setAssignedToId] = useState('');
  const [location, setLocation] = useState('HQ - Dhaka Office');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const resetForm = () => {
    setName('');
    setCategory('LAPTOP');
    setAssetTag('');
    setModel('');
    setSerialNumber('');
    setPurchaseCost('');
    setPurchaseDate(new Date().toISOString().split('T')[0]);
    setCondition('GOOD');
    setAssignedToId('');
    setLocation('HQ - Dhaka Office');
    setNotes('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      toast.error('Asset name is required');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/assets', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: name.trim(),
          category,
          assetTag: assetTag.trim() || undefined,
          model: model.trim() || undefined,
          serialNumber: serialNumber.trim() || undefined,
          purchaseCost: purchaseCost ? Number(purchaseCost) : 0,
          purchaseDate,
          condition,
          assignedToId: assignedToId || null,
          status: assignedToId ? 'ASSIGNED' : 'AVAILABLE',
          location: location.trim(),
          notes: notes.trim() || undefined,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error?.message || data.error || 'Failed to register asset');
      }

      toast.success('Asset successfully registered to inventory');
      resetForm();
      onOpenChange(false);
      onSuccess?.();
    } catch (err: any) {
      toast.error(err.message || 'Error creating asset');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto p-4 sm:p-6">
        <DialogHeader>
          <DialogTitle>Register Hardware Asset</DialogTitle>
          <DialogDescription>
            Add corporate devices, workstations, and equipment to the company inventory.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 pt-2">
          {/* Category Selector */}
          <div>
            <label className={LABEL_CLASS}>Asset category</label>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {CATEGORIES.map((cat) => {
                const Icon = cat.icon;
                const isSelected = category === cat.value;
                return (
                  <button
                    key={cat.value}
                    type="button"
                    onClick={() => setCategory(cat.value)}
                    aria-pressed={isSelected}
                    className={`flex h-10 items-center gap-2 px-2.5 rounded-md border text-xs font-medium transition-colors text-left ${
                      isSelected
                        ? 'bg-accent border-indigo-800 text-accent-foreground ring-1 ring-inset ring-indigo-800 dark:border-indigo-400 dark:ring-indigo-400'
                        : 'bg-card border-input text-foreground hover:bg-muted'
                    }`}
                  >
                    <Icon className={`size-4 shrink-0 ${isSelected ? '' : 'text-muted-foreground'}`} />
                    <span className="truncate">{cat.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Asset Name & Tag */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className={LABEL_CLASS}>
                Asset Name <span className="text-rose-600 dark:text-rose-400">*</span>
              </label>
              <Input
                placeholder="e.g. MacBook Pro 16'' M3 Max"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </div>

            <div>
              <label className={LABEL_CLASS}>
                Asset Tag / Code (Optional)
              </label>
              <Input
                placeholder="Auto-generated if blank (e.g. AST-LPT-009)"
                value={assetTag}
                onChange={(e) => setAssetTag(e.target.value)}
                className="font-mono"
              />
            </div>
          </div>

          {/* Model Specification & Serial Number */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className={LABEL_CLASS}>
                Model / Specification
              </label>
              <Input
                placeholder="e.g. Apple Silicon 36GB / 1TB SSD"
                value={model}
                onChange={(e) => setModel(e.target.value)}
              />
            </div>

            <div>
              <label className={LABEL_CLASS}>
                Serial Number
              </label>
              <Input
                placeholder="e.g. C02G9988MD6T"
                value={serialNumber}
                onChange={(e) => setSerialNumber(e.target.value)}
                className="font-mono"
              />
            </div>
          </div>

          {/* Purchase Cost & Purchase Date */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className={LABEL_CLASS}>
                Purchase Cost (BDT)
              </label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground text-sm pointer-events-none">
                  ৳
                </span>
                <Input
                  type="number"
                  min="0"
                  step="100"
                  placeholder="e.g. 275000"
                  value={purchaseCost}
                  onChange={(e) => setPurchaseCost(e.target.value)}
                  className="pl-8"
                />
              </div>
            </div>

            <div>
              <label className={LABEL_CLASS}>
                Purchase Date
              </label>
              <Input
                type="date"
                value={purchaseDate}
                onChange={(e) => setPurchaseDate(e.target.value)}
              />
            </div>
          </div>

          {/* Condition & Storage Location */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className={LABEL_CLASS}>
                Physical Condition
              </label>
              <select
                value={condition}
                onChange={(e) => setCondition(e.target.value)}
                className={SELECT_CLASS}
              >
                {CONDITIONS.map((c) => (
                  <option key={c.value} value={c.value}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className={LABEL_CLASS}>
                Storage / Office Location
              </label>
              <Input
                placeholder="e.g. Dhaka HQ - IT Storage"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
              />
            </div>
          </div>

          {/* Assignment Dropdown */}
          <div className="p-3.5 rounded-sm bg-muted/60 border border-border">
            <label className={LABEL_CLASS}>
              Assign to Employee (Optional)
            </label>
            <p className="text-xs text-muted-foreground mb-2">
              Leave unassigned if this hardware is kept in storage/inventory for future deployment.
            </p>
            <div>
              <select
                value={assignedToId}
                onChange={(e) => setAssignedToId(e.target.value)}
                className={SELECT_CLASS}
              >
                <option value="">Keep in IT Stock (Available)</option>
                {employees.map((emp) => (
                  <option key={emp.id} value={emp.id}>
                    {emp.firstName} {emp.lastName} ({emp.employeeCode}) — {emp.department?.name || 'Staff'}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Notes */}
          <div>
            <label className={LABEL_CLASS}>
              Handover Remarks / Accessories Included
            </label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g. Includes original 140W charger, USB-C cable, and laptop case."
              className="w-full px-3 py-2 rounded-md bg-card border border-input text-foreground placeholder:text-muted-foreground text-sm shadow-xs transition-colors focus-visible:outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/20 resize-none"
            />
          </div>

          <DialogFooter className="pt-2">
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
              {submitting ? 'Registering...' : 'Register Asset'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
