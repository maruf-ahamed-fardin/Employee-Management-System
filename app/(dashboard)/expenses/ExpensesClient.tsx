'use client';

import React, { useState } from 'react';
import { Plus, Search, FileText } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Table, TableHeader, TableBody, TableHead, TableRow, TableCell } from '@/components/ui/table';
import { Avatar } from '@/components/ui/avatar';
import { formatCurrency, formatDate } from '@/lib/utils/date';
import { SubmitExpenseModal } from '@/components/expenses/SubmitExpenseModal';
import { toast } from 'sonner';

interface ExpenseItem {
  id: string;
  employeeId: string;
  category: string;
  title: string;
  amount: number;
  currency: string;
  receiptName?: string | null;
  notes?: string | null;
  status: string;
  createdAt: string;
  employeeCode: string;
  firstName: string;
  lastName: string;
  email: string;
  departmentName?: string | null;
}

interface SummaryData {
  total: number;
  pending: number;
  approved: number;
  paid: number;
}

export function ExpensesClient({
  initialItems = [],
  initialSummary = { total: 0, pending: 0, approved: 0, paid: 0 },
  employees = [],
  userRole = 'employee',
}: {
  initialItems: ExpenseItem[];
  initialSummary: SummaryData;
  employees: any[];
  userRole: string;
}) {
  const [items, setItems] = useState<ExpenseItem[]>(initialItems);
  const [summary, setSummary] = useState<SummaryData>(initialSummary);
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [actionLoadingId, setActionLoadingId] = useState<string | null>(null);

  const canApprove = userRole === 'superadmin' || userRole === 'admin' || userRole === 'manager';

  const fetchExpenses = async () => {
    try {
      const res = await fetch('/api/expenses');
      const data = await res.json();
      if (data.success) {
        setItems(data.data.items || []);
        setSummary(data.data.summary || { total: 0, pending: 0, approved: 0, paid: 0 });
      }
    } catch {}
  };

  const handleUpdateStatus = async (id: string, status: 'APPROVED' | 'REJECTED' | 'PAID') => {
    setActionLoadingId(id);
    try {
      const res = await fetch(`/api/expenses/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status }),
      });

      const data = await res.json();
      if (data.success) {
        toast.success(data.message || `Expense claim ${status.toLowerCase()}`);
        fetchExpenses();
      } else {
        toast.error(data.error || 'Failed to update claim');
      }
    } catch {
      toast.error('Network error');
    } finally {
      setActionLoadingId(null);
    }
  };

  const filteredItems = items.filter((item) => {
    if (statusFilter !== 'ALL' && item.status !== statusFilter) {
      return false;
    }
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const name = `${item.firstName} ${item.lastName}`.toLowerCase();
      const title = (item.title || '').toLowerCase();
      const code = (item.employeeCode || '').toLowerCase();
      if (!name.includes(q) && !title.includes(q) && !code.includes(q)) {
        return false;
      }
    }
    return true;
  });

  const formatCategory = (cat: string) =>
    ({
      TRAVEL: 'Travel',
      MEALS: 'Meals',
      TRAINING: 'Training',
      EQUIPMENT: 'Equipment',
      MEDICAL: 'Medical',
      OTHER: 'Other',
    } as Record<string, string>)[cat.toUpperCase()] || cat;

  // Expense status → semantic color: pending = warning, approved = info,
  // paid = success, rejected = danger.
  const getStatusBadge = (st: string) => {
    switch (st.toUpperCase()) {
      case 'PENDING':
        return 'bg-amber-50 text-amber-700 ring-amber-200 dark:bg-amber-500/15 dark:text-amber-300 dark:ring-amber-400/25';
      case 'APPROVED':
        return 'bg-blue-50 text-blue-700 ring-blue-200 dark:bg-blue-500/15 dark:text-blue-300 dark:ring-blue-400/25';
      case 'PAID':
        return 'bg-emerald-50 text-emerald-700 ring-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-300 dark:ring-emerald-400/25';
      case 'REJECTED':
        return 'bg-rose-50 text-rose-700 ring-rose-200 dark:bg-rose-500/15 dark:text-rose-300 dark:ring-rose-400/25';
      default:
        return 'bg-muted text-muted-foreground ring-border';
    }
  };

  const statusLabel = (st: string) => st.charAt(0).toUpperCase() + st.slice(1).toLowerCase();

  const stats = [
    { label: 'Total claimed', value: formatCurrency(summary.total), hint: `${items.length} total claims submitted`, dot: null },
    { label: 'Pending review', value: formatCurrency(summary.pending), hint: 'Awaiting manager / HR audit', dot: 'bg-amber-500' },
    { label: 'Approved for payout', value: formatCurrency(summary.approved), hint: 'Ready for monthly payroll disbursement', dot: 'bg-blue-500' },
    { label: 'Settled / paid out', value: formatCurrency(summary.paid), hint: 'Disbursed into employee accounts', dot: 'bg-emerald-500' },
  ];

  return (
    <div className="space-y-6">
      {/* Summary */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((s) => (
          <div key={s.label} className="rounded-md border bg-card p-4 sm:p-5 shadow-xs">
            <div className="flex items-center gap-2">
              {s.dot && <span aria-hidden className={`size-2 rounded-full shrink-0 ${s.dot}`} />}
              <span className="text-xs font-medium text-muted-foreground">{s.label}</span>
            </div>
            <p className="mt-1.5 text-2xl font-bold tabular-nums tracking-tight text-foreground">{s.value}</p>
            <p className="mt-1 text-xs text-muted-foreground">{s.hint}</p>
          </div>
        ))}
      </div>

      {/* Filters & search */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div
          role="group"
          aria-label="Filter by status"
          className="flex items-center gap-0.5 p-0.5 rounded-md bg-muted border overflow-x-auto scrollbar-none max-w-full self-start"
        >
          {['ALL', 'PENDING', 'APPROVED', 'PAID', 'REJECTED'].map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              aria-pressed={statusFilter === st}
              className={`h-8 rounded-sm px-3 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                statusFilter === st
                  ? 'bg-card text-foreground shadow-xs ring-1 ring-border'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              {statusLabel(st)}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <div className="relative flex-1 sm:w-64">
            <Search className="size-4 text-muted-foreground absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <Input
              type="text"
              placeholder="Search by title, employee..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              aria-label="Search expense claims"
              className="pl-8"
            />
          </div>

          <Button type="button" onClick={() => setModalOpen(true)} className="shrink-0">
            <Plus className="size-4" />
            <span>Claim Expense</span>
          </Button>
        </div>
      </div>

      {/* Claims */}
      <div className="rounded-md border bg-card overflow-hidden shadow-xs">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="pl-5">Employee</TableHead>
              <TableHead>Expense</TableHead>
              <TableHead className="text-right">Amount</TableHead>
              <TableHead>Receipt</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Date</TableHead>
              {canApprove && <TableHead className="pr-5 text-right">Actions</TableHead>}
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredItems.length === 0 ? (
              <TableRow className="hover:bg-transparent">
                <TableCell colSpan={7} className="h-32 text-center text-sm text-muted-foreground">
                  No expense claims found matching criteria.
                </TableCell>
              </TableRow>
            ) : (
              filteredItems.map((item) => {
                const initials = `${item.firstName?.[0] || ''}${item.lastName?.[0] || ''}`.toUpperCase();
                const isLoading = actionLoadingId === item.id;

                return (
                  <TableRow key={item.id}>
                    <TableCell className="pl-5">
                      <div className="flex items-center gap-3">
                        <Avatar initials={initials || 'EM'} size="sm" />
                        <div className="min-w-0">
                          <p className="font-medium text-sm text-foreground whitespace-nowrap">
                            {item.firstName} {item.lastName}
                          </p>
                          <span className="text-xs text-muted-foreground whitespace-nowrap">
                            <span className="tabular-nums">{item.employeeCode}</span> · {item.departmentName || 'General'}
                          </span>
                        </div>
                      </div>
                    </TableCell>

                    <TableCell>
                      <div className="max-w-xs">
                        <p className="font-medium text-sm text-foreground truncate" title={item.title}>
                          {item.title}
                        </p>
                        <div className="mt-0.5 flex items-center gap-1.5 text-xs text-muted-foreground min-w-0">
                          <span className="shrink-0">{formatCategory(item.category)}</span>
                          {item.notes && <span className="truncate">· {item.notes}</span>}
                        </div>
                      </div>
                    </TableCell>

                    <TableCell className="text-right tabular-nums font-semibold text-sm text-foreground whitespace-nowrap">
                      {formatCurrency(item.amount)}
                    </TableCell>

                    <TableCell>
                      <span className="inline-flex items-center gap-1.5 text-xs text-foreground bg-muted px-2 py-1 rounded-sm">
                        <FileText className="size-3.5 text-muted-foreground" />
                        <span className="max-w-[120px] truncate">{item.receiptName || 'receipt.pdf'}</span>
                      </span>
                    </TableCell>

                    <TableCell>
                      <span
                        className={`inline-flex items-center rounded-sm px-2 py-0.5 text-xs font-medium ring-1 ring-inset ${getStatusBadge(
                          item.status
                        )}`}
                      >
                        {statusLabel(item.status)}
                      </span>
                    </TableCell>

                    <TableCell className="text-sm text-muted-foreground whitespace-nowrap">
                      {formatDate(item.createdAt)}
                    </TableCell>

                    {canApprove && (
                      <TableCell className="pr-5 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          {item.status === 'PENDING' && (
                            <>
                              <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                disabled={isLoading}
                                onClick={() => handleUpdateStatus(item.id, 'APPROVED')}
                              >
                                Approve
                              </Button>
                              <Button
                                type="button"
                                size="sm"
                                variant="ghost"
                                disabled={isLoading}
                                onClick={() => handleUpdateStatus(item.id, 'REJECTED')}
                                className="text-rose-700 dark:text-rose-300 hover:bg-rose-50 dark:hover:bg-rose-500/10"
                              >
                                Reject
                              </Button>
                            </>
                          )}

                          {item.status === 'APPROVED' && (
                            <Button
                              type="button"
                              size="sm"
                              disabled={isLoading}
                              onClick={() => handleUpdateStatus(item.id, 'PAID')}
                            >
                              Mark Paid
                            </Button>
                          )}

                          {item.status === 'PAID' && (
                            <span className="text-xs font-medium text-emerald-700 dark:text-emerald-400">
                              Disbursed
                            </span>
                          )}

                          {item.status === 'REJECTED' && (
                            <span className="text-xs font-medium text-rose-700 dark:text-rose-400">Rejected</span>
                          )}
                        </div>
                      </TableCell>
                    )}
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
      </div>

      <SubmitExpenseModal
        open={modalOpen}
        onOpenChange={setModalOpen}
        employees={employees}
        onSuccess={fetchExpenses}
      />
    </div>
  );
}
