'use client';

import React, { useState, useEffect, useRef } from 'react';
import {
  Dialog,
  DialogContent,
} from '@/components/ui/dialog';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import {
  X,
  Calendar,
  Tag,
  User,
  Circle,
  Clock,
  CheckCircle2,
  ChevronDown,
  Search,
  Check,
} from 'lucide-react';
import { toast } from 'sonner';

export interface EmployeeSelectOption {
  id: string;
  employeeCode: string;
  firstName: string;
  lastName: string;
  photoUrl?: string | null;
  departmentName?: string;
  positionTitle?: string;
}

interface LinearTaskModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  employees: EmployeeSelectOption[];
  defaultEmployeeId?: string;
  defaultStatus?: 'TODO' | 'IN_PROGRESS' | 'DONE';
  onTaskCreated?: (task: any) => void;
}

const STATUS_OPTIONS = [
  { id: 'TODO', label: 'To Do', color: 'text-muted-foreground', icon: Circle, bg: 'bg-muted' },
  { id: 'IN_PROGRESS', label: 'In Progress', color: 'text-blue-600 dark:text-blue-400', icon: Clock, bg: 'bg-blue-50 dark:bg-blue-500/15' },
  { id: 'DONE', label: 'Completed', color: 'text-emerald-600 dark:text-emerald-400', icon: CheckCircle2, bg: 'bg-emerald-50 dark:bg-emerald-500/15' },
];

const PRIORITY_OPTIONS = [
  { id: 'URGENT', label: 'Urgent', color: 'text-rose-700 dark:text-rose-400', dot: 'bg-rose-500', barCount: 3 },
  { id: 'HIGH', label: 'High', color: 'text-amber-700 dark:text-amber-400', dot: 'bg-amber-500', barCount: 3 },
  { id: 'MEDIUM', label: 'Medium', color: 'text-blue-700 dark:text-blue-400', dot: 'bg-blue-500', barCount: 2 },
  { id: 'LOW', label: 'Low', color: 'text-muted-foreground', dot: 'bg-slate-400', barCount: 1 },
];

const QUICK_CATEGORIES = ['Engineering', 'Design', 'Product', 'HR & Ops', 'Finance', 'Policy'];

export function LinearTaskModal({
  open,
  onOpenChange,
  employees,
  defaultEmployeeId,
  defaultStatus = 'TODO',
  onTaskCreated,
}: LinearTaskModalProps) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [employeeId, setEmployeeId] = useState(defaultEmployeeId || employees[0]?.id || '');
  const [status, setStatus] = useState<'TODO' | 'IN_PROGRESS' | 'DONE'>(defaultStatus);
  const [priority, setPriority] = useState<'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT'>('MEDIUM');
  const [category, setCategory] = useState('General');
  const [dueDate, setDueDate] = useState('');
  const [createMore, setCreateMore] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Active popup state for Linear pills
  const [activeDropdown, setActiveDropdown] = useState<'assignee' | 'status' | 'priority' | 'date' | 'category' | null>(null);
  const [assigneeSearch, setAssigneeSearch] = useState('');

  const titleInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      if (defaultEmployeeId) setEmployeeId(defaultEmployeeId);
      if (defaultStatus) setStatus(defaultStatus);
      setTimeout(() => {
        titleInputRef.current?.focus();
      }, 100);
    } else {
      setActiveDropdown(null);
    }
  }, [open, defaultEmployeeId, defaultStatus]);

  const selectedEmployee = employees.find((e) => e.id === employeeId) || employees[0];
  const selectedStatus = STATUS_OPTIONS.find((s) => s.id === status) || STATUS_OPTIONS[0];
  const selectedPriority = PRIORITY_OPTIONS.find((p) => p.id === priority) || PRIORITY_OPTIONS[2];

  const filteredEmployees = employees.filter((e) => {
    if (!assigneeSearch.trim()) return true;
    const q = assigneeSearch.toLowerCase();
    return (
      e.firstName.toLowerCase().includes(q) ||
      e.lastName.toLowerCase().includes(q) ||
      e.employeeCode.toLowerCase().includes(q) ||
      e.departmentName?.toLowerCase().includes(q)
    );
  });

  const getInitials = (firstName: string, lastName: string) => {
    return `${firstName?.[0] || ''}${lastName?.[0] || ''}`.toUpperCase();
  };

  const resetForm = () => {
    setTitle('');
    setDescription('');
    setCategory('General');
    setDueDate('');
    setPriority('MEDIUM');
    setActiveDropdown(null);
  };

  const handleSubmit = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!title.trim()) {
      toast.error('Task title is required');
      titleInputRef.current?.focus();
      return;
    }
    if (!employeeId) {
      toast.error('Please assign to a team member');
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await fetch('/api/tasks', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          employeeId,
          title: title.trim(),
          description: description.trim() || null,
          priority,
          status,
          category: category.trim() || 'General',
          dueDate: dueDate || null,
        }),
      });

      const data = await res.json();
      if (data.success && data.data) {
        toast.success(`Task assigned to ${selectedEmployee?.firstName || 'employee'}`);
        if (onTaskCreated) onTaskCreated(data.data);

        if (createMore) {
          resetForm();
          setTimeout(() => titleInputRef.current?.focus(), 50);
        } else {
          resetForm();
          onOpenChange(false);
        }
      } else {
        toast.error(data.error || 'Failed to create task');
      }
    } catch {
      toast.error('Network error creating task');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Global keydown: Ctrl + Enter to submit
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      e.preventDefault();
      handleSubmit();
    }
  };

  const pillClass = (active: boolean) =>
    `flex h-8 items-center gap-1.5 px-2.5 rounded-sm text-xs font-medium transition-colors border ${
      active
        ? 'border-ring bg-accent text-accent-foreground'
        : 'border-border bg-card text-foreground hover:bg-muted'
    }`;

  const menuClass =
    'absolute left-0 top-full mt-1.5 rounded-md border border-border bg-popover text-popover-foreground shadow-lg z-50 animate-in fade-in zoom-in-95 duration-100';

  const menuLabelClass = 'px-2.5 py-1 text-xs font-medium text-muted-foreground';

  const fieldClass =
    'w-full bg-card border border-input rounded-sm px-2.5 py-1.5 text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-ring';

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        hideCloseButton
        className="sm:max-w-2xl p-0 overflow-visible bg-popover text-popover-foreground border border-border shadow-lg rounded-md"
      >
        <div onKeyDown={handleKeyDown} className="focus:outline-none">
        {/* Header Bar */}
        <div className="flex items-center justify-between px-5 py-3 border-b border-border text-xs">
          <div className="flex items-center gap-2">
            <span className="flex size-5 items-center justify-center rounded-sm bg-indigo-800 text-white text-[0.625rem] font-semibold">
              SX
            </span>
            <span className="text-muted-foreground font-medium">SeloraX</span>
            <span className="text-muted-foreground">/</span>
            <span className="text-foreground font-semibold">New task</span>
          </div>

          <div className="flex items-center gap-2">
            <span className="hidden sm:inline-block text-xs font-mono text-muted-foreground bg-muted px-1.5 py-0.5 rounded-sm border border-border">
              ⌘ + ↵ to create
            </span>
            <button
              type="button"
              onClick={() => onOpenChange(false)}
              aria-label="Close"
              className="p-1.5 rounded-md text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
            >
              <X className="size-4" />
            </button>
          </div>
        </div>

        {/* Title & Description Inputs (borderless) */}
        <div className="px-4 sm:px-6 pt-5 pb-3 space-y-2">
          <input
            ref={titleInputRef}
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Task title"
            className="w-full bg-transparent text-lg font-semibold text-foreground placeholder:text-muted-foreground/70 focus:outline-none tracking-tight border-none p-0"
          />

          <textarea
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Add description, deliverables, or acceptance criteria..."
            className="w-full bg-transparent text-sm text-foreground placeholder:text-muted-foreground/70 focus:outline-none resize-none leading-relaxed border-none p-0 scrollbar-none"
          />
        </div>

        {/* Property Pills (Status, Priority, Assignee, Due Date, Tag) */}
        <div className="px-4 sm:px-6 py-3 border-t border-border relative">
          <div className="flex flex-wrap items-center gap-2">
            {/* 1. Status Pill */}
            <div className="relative">
              <button
                type="button"
                onClick={() =>
                  setActiveDropdown(activeDropdown === 'status' ? null : 'status')
                }
                className={pillClass(activeDropdown === 'status')}
              >
                <selectedStatus.icon className={`size-3.5 ${selectedStatus.color}`} />
                <span>{selectedStatus.label}</span>
                <ChevronDown className="size-3.5 text-muted-foreground" />
              </button>

              {activeDropdown === 'status' && (
                <div className={`${menuClass} w-44 p-1 space-y-0.5`}>
                  <div className={menuLabelClass}>Status</div>
                  {STATUS_OPTIONS.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => {
                        setStatus(opt.id as any);
                        setActiveDropdown(null);
                      }}
                      className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-sm text-xs text-foreground hover:bg-muted transition-colors text-left"
                    >
                      <div className="flex items-center gap-2">
                        <opt.icon className={`size-3.5 ${opt.color}`} />
                        <span>{opt.label}</span>
                      </div>
                      {status === opt.id && <Check className="size-3.5 text-foreground" />}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* 2. Priority Pill (signal bars) */}
            <div className="relative">
              <button
                type="button"
                onClick={() =>
                  setActiveDropdown(activeDropdown === 'priority' ? null : 'priority')
                }
                className={pillClass(activeDropdown === 'priority')}
              >
                <span className="flex items-end gap-0.5 h-3" aria-hidden="true">
                  <span
                    className={`w-0.5 rounded-sm ${
                      selectedPriority.barCount >= 1 ? selectedPriority.dot : 'bg-slate-300 dark:bg-slate-600'
                    }`}
                    style={{ height: '35%' }}
                  />
                  <span
                    className={`w-0.5 rounded-sm ${
                      selectedPriority.barCount >= 2 ? selectedPriority.dot : 'bg-slate-300 dark:bg-slate-600'
                    }`}
                    style={{ height: '70%' }}
                  />
                  <span
                    className={`w-0.5 rounded-sm ${
                      selectedPriority.barCount >= 3 ? selectedPriority.dot : 'bg-slate-300 dark:bg-slate-600'
                    }`}
                    style={{ height: '100%' }}
                  />
                </span>
                <span>{selectedPriority.label}</span>
                <ChevronDown className="size-3.5 text-muted-foreground" />
              </button>

              {activeDropdown === 'priority' && (
                <div className={`${menuClass} w-44 p-1 space-y-0.5`}>
                  <div className={menuLabelClass}>Priority</div>
                  {PRIORITY_OPTIONS.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => {
                        setPriority(opt.id as any);
                        setActiveDropdown(null);
                      }}
                      className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-sm text-xs text-foreground hover:bg-muted transition-colors text-left"
                    >
                      <div className="flex items-center gap-2">
                        <span className={`size-2 rounded-full ${opt.dot}`} />
                        <span>{opt.label}</span>
                      </div>
                      {priority === opt.id && <Check className="size-3.5 text-foreground" />}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* 3. Assignee Pill (Avatar + Name) */}
            <div className="relative">
              <button
                type="button"
                onClick={() =>
                  setActiveDropdown(activeDropdown === 'assignee' ? null : 'assignee')
                }
                className={pillClass(activeDropdown === 'assignee')}
              >
                {selectedEmployee ? (
                  <>
                    <Avatar className="size-4.5">
                      {selectedEmployee.photoUrl && (
                        <AvatarImage src={selectedEmployee.photoUrl} alt={selectedEmployee.firstName} />
                      )}
                      <AvatarFallback className="text-[0.5625rem]">
                        {getInitials(selectedEmployee.firstName, selectedEmployee.lastName)}
                      </AvatarFallback>
                    </Avatar>
                    <span>
                      {selectedEmployee.firstName} {selectedEmployee.lastName}
                    </span>
                  </>
                ) : (
                  <>
                    <User className="size-3.5 text-muted-foreground" />
                    <span>Assignee</span>
                  </>
                )}
                <ChevronDown className="size-3.5 text-muted-foreground" />
              </button>

              {activeDropdown === 'assignee' && (
                <div className={`${menuClass} w-64 max-w-[calc(100vw-3.5rem)] p-2 space-y-1.5`}>
                  <div className="relative">
                    <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 size-3.5 text-muted-foreground" />
                    <input
                      type="text"
                      placeholder="Search member or department..."
                      value={assigneeSearch}
                      onChange={(e) => setAssigneeSearch(e.target.value)}
                      className={`${fieldClass} pl-8`}
                    />
                  </div>

                  <div className="max-h-48 overflow-y-auto space-y-0.5 pr-0.5 scrollbar-none">
                    {filteredEmployees.map((emp) => (
                      <button
                        key={emp.id}
                        type="button"
                        onClick={() => {
                          setEmployeeId(emp.id);
                          setActiveDropdown(null);
                        }}
                        className={`w-full flex items-center justify-between p-2 rounded-sm text-xs transition-colors ${
                          employeeId === emp.id
                            ? 'bg-accent text-accent-foreground'
                            : 'text-foreground hover:bg-muted'
                        }`}
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <Avatar className="size-6 shrink-0">
                            {emp.photoUrl && <AvatarImage src={emp.photoUrl} alt={emp.firstName} />}
                            <AvatarFallback className="text-[0.625rem]">
                              {getInitials(emp.firstName, emp.lastName)}
                            </AvatarFallback>
                          </Avatar>
                          <div className="text-left truncate">
                            <p className="font-medium truncate">
                              {emp.firstName} {emp.lastName}
                            </p>
                            <p className="text-xs text-muted-foreground truncate">
                              {emp.departmentName || 'Staff'} · {emp.employeeCode}
                            </p>
                          </div>
                        </div>
                        {employeeId === emp.id && <Check className="size-3.5 shrink-0" />}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* 4. Due Date Pill */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setActiveDropdown(activeDropdown === 'date' ? null : 'date')}
                className={pillClass(activeDropdown === 'date')}
              >
                <Calendar className="size-3.5 text-muted-foreground" />
                <span>
                  {dueDate ? new Date(dueDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) : 'Due date'}
                </span>
                <ChevronDown className="size-3.5 text-muted-foreground" />
              </button>

              {activeDropdown === 'date' && (
                <div className={`${menuClass} w-52 max-w-[calc(100vw-3.5rem)] p-2.5 space-y-2`}>
                  <div className="text-xs font-medium text-muted-foreground">Set due date</div>
                  <input
                    type="date"
                    value={dueDate}
                    onChange={(e) => {
                      setDueDate(e.target.value);
                      setActiveDropdown(null);
                    }}
                    className={fieldClass}
                  />
                  {dueDate && (
                    <button
                      type="button"
                      onClick={() => {
                        setDueDate('');
                        setActiveDropdown(null);
                      }}
                      className="w-full text-center text-xs font-medium text-rose-700 dark:text-rose-400 hover:underline pt-1"
                    >
                      Clear deadline
                    </button>
                  )}
                </div>
              )}
            </div>

            {/* 5. Project / Category Pill */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setActiveDropdown(activeDropdown === 'category' ? null : 'category')}
                className={pillClass(activeDropdown === 'category')}
              >
                <Tag className="size-3.5 text-muted-foreground" />
                <span>#{category}</span>
                <ChevronDown className="size-3.5 text-muted-foreground" />
              </button>

              {activeDropdown === 'category' && (
                <div className={`${menuClass} w-48 max-w-[calc(100vw-3.5rem)] p-2 space-y-1.5`}>
                  <div className="text-xs font-medium text-muted-foreground">Category tag</div>
                  <input
                    type="text"
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    placeholder="Custom category..."
                    className={fieldClass}
                  />
                  <div className="flex flex-wrap gap-1 pt-1">
                    {QUICK_CATEGORIES.map((cat) => (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => {
                          setCategory(cat);
                          setActiveDropdown(null);
                        }}
                        className={`text-xs px-2 py-0.5 rounded-sm transition-colors ${
                          category === cat
                            ? 'bg-primary text-primary-foreground'
                            : 'bg-muted text-foreground hover:bg-secondary/70'
                        }`}
                      >
                        #{cat}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Footer Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 sm:px-6 py-3.5 border-t border-border bg-muted/50 rounded-b-md">
          <label className="flex items-center gap-2 cursor-pointer select-none text-xs font-medium text-muted-foreground hover:text-foreground transition-colors">
            <input
              type="checkbox"
              checked={createMore}
              onChange={(e) => setCreateMore(e.target.checked)}
              className="rounded-sm border-input accent-indigo-800 dark:accent-indigo-400 focus:ring-0 focus:ring-offset-0 size-3.5"
            />
            <span>Create more</span>
          </label>

          <div className="flex items-center gap-2">
            <Button type="button" variant="ghost" size="sm" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>

            <Button
              type="button"
              size="sm"
              disabled={isSubmitting || !title.trim()}
              onClick={() => handleSubmit()}
            >
              <span>{isSubmitting ? 'Creating...' : 'Create task'}</span>
              <kbd className="hidden sm:inline-block rounded-sm bg-white/20 px-1.5 text-xs font-mono text-white">
                ↵
              </kbd>
            </Button>
          </div>
        </div>
      </div>
      </DialogContent>
    </Dialog>
  );
}
