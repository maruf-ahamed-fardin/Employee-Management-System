'use client';

import React, { useState } from 'react';
import {
  LifeBuoy,
  Plus,
  Search,
  CheckCircle2,
  FileText,
  Laptop,
  CalendarDays,
  DollarSign,
  MessageSquare,
  ChevronRight,
  Trash2,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { toast } from 'sonner';
import { cn } from '@/lib/utils/format';
import { confirmDialog } from '@/components/ui/confirm';

export interface TicketItem {
  id: string;
  ticketNumber: string;
  title: string;
  category: string;
  priority: string;
  status: string;
  description: string;
  employeeId: string;
  assignedToId?: string | null;
  resolution?: string | null;
  resolvedAt?: string | null;
  createdAt: string;
  updatedAt: string;
  employee: {
    id: string;
    employeeCode: string;
    firstName: string;
    lastName: string;
    email: string;
    photoUrl?: string | null;
    department?: { name: string } | null;
    position?: { title: string } | null;
  };
  assignedTo?: {
    id: string;
    employeeCode: string;
    firstName: string;
    lastName: string;
    email: string;
  } | null;
}

export interface EmployeeOption {
  id: string;
  name: string;
  code: string;
}

const CATEGORY_MAP: Record<string, { label: string; icon: any; color: string }> = {
  SALARY_CERTIFICATE: {
    label: 'Salary Certificate',
    icon: DollarSign,
    color: 'bg-muted text-muted-foreground border-border',
  },
  LEAVE_QUERY: {
    label: 'Leave & Attendance',
    icon: CalendarDays,
    color: 'bg-muted text-muted-foreground border-border',
  },
  IT_HARDWARE: {
    label: 'IT & Hardware',
    icon: Laptop,
    color: 'bg-muted text-muted-foreground border-border',
  },
  EXPENSE_ISSUE: {
    label: 'Expense Claim',
    icon: FileText,
    color: 'bg-muted text-muted-foreground border-border',
  },
  WORKPLACE_GENERAL: {
    label: 'Workplace & Facility',
    icon: LifeBuoy,
    color: 'bg-muted text-muted-foreground border-border',
  },
  OTHER: {
    label: 'General Inquiry',
    icon: MessageSquare,
    color: 'bg-muted text-muted-foreground border-border',
  },
};

// Only High/Urgent carry color; routine priorities stay neutral
const PRIORITY_MAP: Record<string, { label: string; badge: string }> = {
  LOW: { label: 'Low', badge: 'bg-card text-muted-foreground border-border' },
  MEDIUM: { label: 'Medium', badge: 'bg-muted text-muted-foreground border-border' },
  HIGH: { label: 'High', badge: 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-400/25' },
  URGENT: { label: 'Urgent', badge: 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-500/15 dark:text-rose-300 dark:border-rose-400/25' },
};

const STATUS_MAP: Record<string, { label: string; badge: string; dot: string }> = {
  OPEN: { label: 'Open', badge: 'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-500/15 dark:text-blue-300 dark:border-blue-400/25', dot: 'bg-blue-500' },
  IN_PROGRESS: { label: 'In Progress', badge: 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-400/25', dot: 'bg-amber-500' },
  RESOLVED: { label: 'Resolved', badge: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-400/25', dot: 'bg-emerald-500' },
  CLOSED: { label: 'Closed', badge: 'bg-muted text-muted-foreground border-border', dot: 'bg-slate-400' },
};

export function HelpdeskClient({
  initialTickets,
  employees,
}: {
  initialTickets: TicketItem[];
  employees: EmployeeOption[];
}) {
  const [tickets, setTickets] = useState<TicketItem[]>(initialTickets);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [categoryFilter, setCategoryFilter] = useState('ALL');

  // Modals state
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [selectedTicket, setSelectedTicket] = useState<TicketItem | null>(null);

  // Form State
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('SALARY_CERTIFICATE');
  const [priority, setPriority] = useState('MEDIUM');
  const [description, setDescription] = useState('');
  const [employeeId, setEmployeeId] = useState(employees[0]?.id || '');
  const [submitting, setSubmitting] = useState(false);

  // Resolution state inside details modal
  const [resolutionNote, setResolutionNote] = useState('');
  const [updating, setUpdating] = useState(false);

  // Filtered tickets
  const filteredTickets = tickets.filter((t) => {
    const matchesSearch =
      search.trim() === '' ||
      t.title.toLowerCase().includes(search.toLowerCase()) ||
      t.ticketNumber.toLowerCase().includes(search.toLowerCase()) ||
      `${t.employee.firstName} ${t.employee.lastName}`.toLowerCase().includes(search.toLowerCase());

    const matchesStatus = statusFilter === 'ALL' || t.status === statusFilter;
    const matchesCategory = categoryFilter === 'ALL' || t.category === categoryFilter;

    return matchesSearch && matchesStatus && matchesCategory;
  });

  // Stats
  const totalCount = tickets.length;
  const openCount = tickets.filter((t) => t.status === 'OPEN').length;
  const inProgressCount = tickets.filter((t) => t.status === 'IN_PROGRESS').length;
  const resolvedCount = tickets.filter((t) => t.status === 'RESOLVED' || t.status === 'CLOSED').length;

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !description.trim() || !employeeId) {
      toast.error('Please fill in all required fields');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/tickets', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title, category, priority, description, employeeId }),
      });
      const data = await res.json();
      if (!data.success) throw new Error(data.error);

      // Refresh list locally
      setTickets((prev) => [data.data, ...prev]);
      toast.success('Helpdesk ticket submitted successfully!');
      setCreateModalOpen(false);
      setTitle('');
      setDescription('');
    } catch (err: any) {
      toast.error(err.message || 'Failed to submit ticket');
    } finally {
      setSubmitting(false);
    }
  };

  const handleStatusChange = async (ticketId: string, newStatus: string) => {
    setUpdating(true);
    try {
      const res = await fetch(`/api/tickets/${ticketId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          status: newStatus,
          resolution: resolutionNote.trim() ? resolutionNote : undefined,
        }),
      });
      const data = await res.json();
      if (!data.success) throw new Error(data.error);

      setTickets((prev) =>
        prev.map((t) => (t.id === ticketId ? { ...t, ...data.data } : t))
      );
      if (selectedTicket?.id === ticketId) {
        setSelectedTicket((prev) => (prev ? { ...prev, ...data.data } : null));
      }
      toast.success(`Ticket marked as ${newStatus}`);
    } catch (err: any) {
      toast.error(err.message || 'Failed to update ticket');
    } finally {
      setUpdating(false);
    }
  };

  const handleDelete = async (ticketId: string) => {
    const confirmed = await confirmDialog({
      title: 'Delete this ticket?',
      description: 'The ticket and its history will be permanently removed.',
      confirmLabel: 'Delete Ticket',
      tone: 'danger',
    });
    if (!confirmed) return;
    try {
      const res = await fetch(`/api/tickets/${ticketId}`, { method: 'DELETE' });
      const data = await res.json();
      if (!data.success) throw new Error(data.error);

      setTickets((prev) => prev.filter((t) => t.id !== ticketId));
      setSelectedTicket(null);
      toast.success('Ticket deleted');
    } catch (err: any) {
      toast.error(err.message || 'Failed to delete ticket');
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-xl font-semibold tracking-tight text-foreground sm:text-2xl">
              HR Helpdesk & Requests
            </h1>
            <span className="inline-flex items-center rounded-sm border bg-muted px-2 py-0.5 text-xs font-medium tabular-nums text-muted-foreground">
              {totalCount} Total
            </span>
          </div>
          <p className="text-sm text-muted-foreground mt-1">
            Submit, track, and manage employee service requests, certificate letters, and inquiries.
          </p>
        </div>

        <Button
          type="button"
          onClick={() => setCreateModalOpen(true)}
          className="gap-2"
        >
          <Plus className="size-4" />
          <span>New Ticket</span>
        </Button>
      </div>

      {/* 4 Metric Summary Cards */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
        {[
          { label: 'Total Tickets', value: totalCount, dot: '' },
          { label: 'Open Tickets', value: openCount, dot: 'bg-blue-500' },
          { label: 'In Progress', value: inProgressCount, dot: 'bg-amber-500' },
          { label: 'Resolved', value: resolvedCount, dot: 'bg-emerald-500' },
        ].map((stat) => (
          <div key={stat.label} className="rounded-md border bg-card p-4 shadow-xs sm:p-5">
            <p className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
              {stat.dot && <span aria-hidden className={cn('size-1.5 shrink-0 rounded-full', stat.dot)} />}
              {stat.label}
            </p>
            <p className="mt-2 text-2xl font-semibold tabular-nums text-foreground">{stat.value}</p>
          </div>
        ))}
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="relative max-w-md flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <input
            type="text"
            placeholder="Search tickets, number, or employee..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="h-9 w-full rounded-md border border-input bg-card px-3 text-sm text-foreground shadow-xs transition-colors placeholder:text-muted-foreground focus-visible:outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/20 pl-9"
          />
        </div>

        <div className="grid grid-cols-2 gap-2 sm:flex sm:items-center">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="h-9 rounded-md border border-input bg-card px-3 text-sm text-foreground shadow-xs transition-colors focus-visible:outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/20 cursor-pointer"
          >
            <option value="ALL">All Status</option>
            <option value="OPEN">Open</option>
            <option value="IN_PROGRESS">In Progress</option>
            <option value="RESOLVED">Resolved</option>
            <option value="CLOSED">Closed</option>
          </select>

          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="h-9 rounded-md border border-input bg-card px-3 text-sm text-foreground shadow-xs transition-colors focus-visible:outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/20 cursor-pointer"
          >
            <option value="ALL">All Categories</option>
            <option value="SALARY_CERTIFICATE">Salary Certificate</option>
            <option value="LEAVE_QUERY">Leave & Attendance</option>
            <option value="IT_HARDWARE">IT & Hardware</option>
            <option value="EXPENSE_ISSUE">Expense Claim</option>
            <option value="WORKPLACE_GENERAL">Workplace & Facility</option>
          </select>
        </div>
      </div>

      {/* Tickets List Card */}
      <div className="overflow-hidden rounded-md border bg-card shadow-xs">
        <div className="divide-y">
          {filteredTickets.map((ticket) => {
            const cat = CATEGORY_MAP[ticket.category] || CATEGORY_MAP.OTHER;
            const pri = PRIORITY_MAP[ticket.priority] || PRIORITY_MAP.MEDIUM;
            const sta = STATUS_MAP[ticket.status] || STATUS_MAP.OPEN;
            const CatIcon = cat.icon;

            return (
              <div
                key={ticket.id}
                onClick={() => setSelectedTicket(ticket)}
                className="flex cursor-pointer flex-col items-start justify-between gap-3 px-4 py-3.5 transition-colors hover:bg-muted/50 sm:px-5 md:flex-row md:items-center md:gap-4"
              >
                <div className="flex min-w-0 items-start gap-3">
                  <div
                    className={cn(
                      'mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-sm border',
                      cat.color
                    )}
                    title={cat.label}
                  >
                    <CatIcon className="size-4" />
                  </div>

                  <div className="space-y-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="rounded-sm bg-muted px-1.5 py-0.5 font-mono text-xs text-muted-foreground">
                        {ticket.ticketNumber}
                      </span>
                      <h3 className="truncate text-sm font-semibold text-foreground">
                        {ticket.title}
                      </h3>
                    </div>

                    <p className="line-clamp-1 text-sm text-muted-foreground">
                      {ticket.description}
                    </p>

                    <div className="flex items-center gap-3 text-xs text-muted-foreground pt-0.5">
                      <span className="font-medium text-foreground">
                        {ticket.employee.firstName} {ticket.employee.lastName}
                      </span>
                      <span aria-hidden>·</span>
                      <span className="tabular-nums">{new Date(ticket.createdAt).toLocaleDateString()}</span>
                    </div>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-2 self-end md:self-center">
                  <span
                    className={cn(
                      'inline-flex items-center gap-1.5 rounded-sm border px-2 py-0.5 text-xs font-medium',
                      sta.badge
                    )}
                  >
                    <span className={cn('size-1.5 rounded-full', sta.dot)} />
                    {sta.label}
                  </span>

                  <span
                    className={cn(
                      'rounded-sm border px-2 py-0.5 text-xs font-medium',
                      pri.badge
                    )}
                  >
                    {pri.label}
                  </span>

                  <ChevronRight className="size-4 text-muted-foreground" aria-hidden />
                </div>
              </div>
            );
          })}

          {filteredTickets.length === 0 && (
            <div className="py-16 text-center">
              <LifeBuoy className="mx-auto mb-3 size-6 text-muted-foreground" />
              <p className="text-sm font-semibold text-foreground">No tickets match your filter</p>
              <p className="mt-1 text-sm text-muted-foreground">
                Try changing your search keywords or create a new request.
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Create Ticket Modal */}
      <Dialog open={createModalOpen} onOpenChange={setCreateModalOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle className="text-lg font-semibold text-foreground">New Helpdesk Request</DialogTitle>
            <DialogDescription className="text-sm text-muted-foreground">
              Submit an official request to the HR, Administration, or Operations team.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleCreate} className="space-y-4 pt-2">
            <div>
              <label className="mb-1.5 block text-sm font-medium text-foreground">
                Requester Employee *
              </label>
              <select
                value={employeeId}
                onChange={(e) => setEmployeeId(e.target.value)}
                className="h-9 w-full rounded-md border border-input bg-card px-3 text-sm text-foreground shadow-xs transition-colors placeholder:text-muted-foreground focus-visible:outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/20"
              >
                {employees.map((emp) => (
                  <option key={emp.id} value={emp.id}>
                    {emp.name} ({emp.code})
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1.5 block text-sm font-medium text-foreground">
                  Category *
                </label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="h-9 w-full rounded-md border border-input bg-card px-3 text-sm text-foreground shadow-xs transition-colors placeholder:text-muted-foreground focus-visible:outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/20"
                >
                  <option value="SALARY_CERTIFICATE">Salary Certificate</option>
                  <option value="LEAVE_QUERY">Leave & Attendance</option>
                  <option value="IT_HARDWARE">IT & Hardware</option>
                  <option value="EXPENSE_ISSUE">Expense Claim</option>
                  <option value="WORKPLACE_GENERAL">Workplace & Facility</option>
                  <option value="OTHER">Other / General</option>
                </select>
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-medium text-foreground">
                  Priority *
                </label>
                <select
                  value={priority}
                  onChange={(e) => setPriority(e.target.value)}
                  className="h-9 w-full rounded-md border border-input bg-card px-3 text-sm text-foreground shadow-xs transition-colors placeholder:text-muted-foreground focus-visible:outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/20"
                >
                  <option value="LOW">Low</option>
                  <option value="MEDIUM">Medium</option>
                  <option value="HIGH">High</option>
                  <option value="URGENT">Urgent</option>
                </select>
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium text-foreground">
                Subject / Title *
              </label>
              <input
                type="text"
                required
                placeholder="e.g. Request for Salary Certificate for Embassy"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="h-9 w-full rounded-md border border-input bg-card px-3 text-sm text-foreground shadow-xs transition-colors placeholder:text-muted-foreground focus-visible:outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/20"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium text-foreground">
                Detailed Description *
              </label>
              <textarea
                required
                rows={4}
                placeholder="Provide details of your request, purpose, and any specific deadlines..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full resize-none rounded-md border border-input bg-card px-3 py-2 text-sm text-foreground shadow-xs transition-colors placeholder:text-muted-foreground focus-visible:outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/20"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setCreateModalOpen(false)}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={submitting}
                size="sm"
              >
                {submitting ? 'Submitting...' : 'Submit Ticket'}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Ticket Details & Resolution Modal */}
      {selectedTicket && (
        <Dialog open={!!selectedTicket} onOpenChange={() => setSelectedTicket(null)}>
          <DialogContent className="max-w-xl">
            <DialogHeader className="space-y-1">
              <div className="flex items-center justify-between gap-2">
                <span className="rounded-sm bg-muted px-1.5 py-0.5 font-mono text-xs text-muted-foreground">
                  {selectedTicket.ticketNumber}
                </span>
                <span
                  className={cn(
                    'rounded-sm border px-2 py-0.5 text-xs font-medium',
                    (PRIORITY_MAP[selectedTicket.priority] || PRIORITY_MAP.MEDIUM).badge
                  )}
                >
                  {(PRIORITY_MAP[selectedTicket.priority] || PRIORITY_MAP.MEDIUM).label} Priority
                </span>
              </div>
              <DialogTitle className="pt-1 text-lg font-semibold text-foreground">
                {selectedTicket.title}
              </DialogTitle>
            </DialogHeader>

            <div className="space-y-4 pt-2 text-sm">
              {/* Employee Info Box */}
              <div className="flex items-center justify-between gap-3 rounded-sm border bg-muted/50 p-3">
                <div className="flex items-center gap-3">
                  <Avatar className="size-10 ring-1 ring-border bg-card">
                    {selectedTicket.employee.photoUrl && (
                      <AvatarImage src={selectedTicket.employee.photoUrl} />
                    )}
                    <AvatarFallback className="bg-accent text-xs font-semibold text-accent-foreground">
                      {selectedTicket.employee.firstName.charAt(0)}
                    </AvatarFallback>
                  </Avatar>
                  <div>
                    <p className="font-semibold text-foreground">
                      {selectedTicket.employee.firstName} {selectedTicket.employee.lastName}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {selectedTicket.employee.department?.name} · {selectedTicket.employee.employeeCode}
                    </p>
                  </div>
                </div>
                <div className="shrink-0 text-right">
                  <span className="block text-xs text-muted-foreground">Submitted On</span>
                  <span className="font-medium tabular-nums text-foreground">
                    {new Date(selectedTicket.createdAt).toLocaleDateString()}
                  </span>
                </div>
              </div>

              {/* Description */}
              <div className="space-y-1">
                <span className="block text-xs font-medium text-muted-foreground">Request Details</span>
                <p className="whitespace-pre-line rounded-sm border bg-card p-3 leading-relaxed text-foreground">
                  {selectedTicket.description}
                </p>
              </div>

              {/* Resolution Note if any */}
              {selectedTicket.resolution && (
                <div className="space-y-1">
                  <span className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                    <CheckCircle2 className="size-3.5 text-emerald-700 dark:text-emerald-400" />
                    Resolution Note
                  </span>
                  <p className="rounded-sm border border-emerald-200 bg-emerald-50/70 p-3 leading-relaxed text-foreground dark:border-emerald-900 dark:bg-emerald-950/30">
                    {selectedTicket.resolution}
                  </p>
                </div>
              )}

              {/* Status Update Actions for HR Admin */}
              <div className="space-y-3 border-t pt-4">
                <span className="block text-sm font-semibold text-foreground">Update Status & Resolution</span>

                <div className="flex flex-wrap gap-2">
                  <Button
                    type="button"
                    variant={selectedTicket.status === 'OPEN' ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => handleStatusChange(selectedTicket.id, 'OPEN')}
                    disabled={updating}
                    className="h-8 text-xs rounded-sm"
                  >
                    Open
                  </Button>
                  <Button
                    type="button"
                    variant={selectedTicket.status === 'IN_PROGRESS' ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => handleStatusChange(selectedTicket.id, 'IN_PROGRESS')}
                    disabled={updating}
                    className="h-8 text-xs rounded-sm"
                  >
                    In Progress
                  </Button>
                  <Button
                    type="button"
                    variant={selectedTicket.status === 'RESOLVED' ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => handleStatusChange(selectedTicket.id, 'RESOLVED')}
                    disabled={updating}
                    className="h-8 rounded-sm border-transparent bg-emerald-700 text-xs text-white hover:bg-emerald-800 dark:bg-emerald-600 dark:hover:bg-emerald-500"
                  >
                    Resolve Ticket
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => handleDelete(selectedTicket.id)}
                    className="ml-auto h-8 rounded-sm text-xs text-rose-700 hover:bg-rose-50 hover:text-rose-800 dark:text-rose-400 dark:hover:bg-rose-950/40 dark:hover:text-rose-300"
                  >
                    <Trash2 className="size-3.5 mr-1" />
                    Delete
                  </Button>
                </div>

                <div className="space-y-1">
                  <label className="block text-sm font-medium text-foreground">
                    Add/Edit Resolution Note (Visible to requester):
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      placeholder="e.g. Document signed and emailed to employee."
                      value={resolutionNote}
                      onChange={(e) => setResolutionNote(e.target.value)}
                      className="h-9 min-w-0 flex-1 rounded-md border border-input bg-card px-3 text-sm text-foreground shadow-xs transition-colors placeholder:text-muted-foreground focus-visible:outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/20"
                    />
                    <Button
                      type="button"
                      size="sm"
                      onClick={() => handleStatusChange(selectedTicket.id, selectedTicket.status)}
                      disabled={updating || !resolutionNote.trim()}
                      className="h-9 rounded-md"
                    >
                      Save Note
                    </Button>
                  </div>
                </div>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}
