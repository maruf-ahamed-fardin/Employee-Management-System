'use client';

import { useState } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Table, TableHeader, TableBody, TableHead, TableRow, TableCell } from '@/components/ui/table';
import { Avatar } from '@/components/ui/avatar';
import { PayslipDialog } from '@/components/payroll/PayslipDialog';
import { formatCurrency } from '@/lib/utils/date';
import { Play, Eye } from 'lucide-react';
import { toast } from 'sonner';

export function PayrollClient({
  initialData,
  currentMonth,
  currentYear,
}: {
  initialData: any;
  currentMonth: number;
  currentYear: number;
}) {
  const [records, setRecords] = useState<any[]>(initialData?.records || []);
  const [summary, setSummary] = useState(initialData?.summary || {});
  const [month, setMonth] = useState(currentMonth);
  const [year, setYear] = useState(currentYear);
  const [generating, setGenerating] = useState(false);
  const [selectedRecord, setSelectedRecord] = useState<any | null>(null);

  const fetchPayroll = async (m: number, y: number) => {
    try {
      const res = await fetch(`/api/payroll?month=${m}&year=${y}`);
      const data = await res.json();
      if (data.success) {
        setRecords(data.data.records || []);
        setSummary(data.data.summary || {});
      }
    } catch {}
  };

  const handleGenerate = async () => {
    setGenerating(true);
    try {
      const res = await fetch('/api/payroll', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ month, year }),
      });
      const data = await res.json();
      if (data.success) {
        toast.success(`Payroll generated for ${month}/${year}`);
        fetchPayroll(month, year);
      } else {
        toast.error(data.error || 'Failed to generate payroll');
      }
    } catch {
      toast.error('Network error generating payroll');
    } finally {
      setGenerating(false);
    }
  };

  const handleMarkPaid = async (payrollId: string) => {
    try {
      const res = await fetch('/api/payroll', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'mark_paid', payrollId }),
      });
      const data = await res.json();
      if (data.success) {
        toast.success('Salary disbursement marked as paid');
        fetchPayroll(month, year);
      }
    } catch {}
  };

  const selectClass =
    'h-9 rounded-md border border-input bg-card px-3 text-sm text-foreground shadow-xs cursor-pointer transition-colors focus-visible:outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/20';

  const stats = [
    { label: 'Total payroll', value: formatCurrency(summary.totalPayroll || 0), dot: null },
    { label: 'Paid out', value: formatCurrency(summary.paidAmount || 0), dot: 'bg-emerald-500' },
    { label: 'Pending approval', value: formatCurrency(summary.pendingAmount || 0), dot: 'bg-amber-500' },
    { label: 'Headcount', value: `${summary.employeeCount || 0} Staff`, dot: null },
  ];

  return (
    <div className="space-y-6">
      {/* Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map((s) => (
          <Card key={s.label}>
            <CardContent className="p-4 sm:p-5">
              <div className="flex items-center gap-2">
                {s.dot && <span aria-hidden className={`size-2 rounded-full shrink-0 ${s.dot}`} />}
                <span className="text-xs font-medium text-muted-foreground">{s.label}</span>
              </div>
              <p className="text-2xl font-bold tabular-nums tracking-tight text-foreground mt-1.5">
                {s.value}
              </p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Controls */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-card p-3 rounded-md border shadow-xs">
        <div className="flex items-center gap-2">
          <select
            value={month}
            onChange={(e) => {
              const m = Number(e.target.value);
              setMonth(m);
              fetchPayroll(m, year);
            }}
            aria-label="Month"
            className={`${selectClass} flex-1 sm:flex-none`}
          >
            {[
              'January', 'February', 'March', 'April', 'May', 'June',
              'July', 'August', 'September', 'October', 'November', 'December'
            ].map((name, i) => (
              <option key={name} value={i + 1}>
                {name}
              </option>
            ))}
          </select>

          <select
            value={year}
            onChange={(e) => {
              const y = Number(e.target.value);
              setYear(y);
              fetchPayroll(month, y);
            }}
            aria-label="Year"
            className={selectClass}
          >
            {[2025, 2026, 2027].map((y) => (
              <option key={y} value={y}>
                {y}
              </option>
            ))}
          </select>
        </div>

        <Button onClick={handleGenerate} disabled={generating}>
          <Play className="size-4" />
          {generating ? 'Processing...' : 'Run Monthly Payroll'}
        </Button>
      </div>

      {/* Records */}
      <div className="rounded-md border bg-card overflow-hidden shadow-xs">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="pl-5">Employee</TableHead>
              <TableHead>Department</TableHead>
              <TableHead className="text-right">Basic salary</TableHead>
              <TableHead className="text-right">Allowances</TableHead>
              <TableHead className="text-right">Deductions</TableHead>
              <TableHead className="text-right">Net salary</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="pr-5 text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {records.length === 0 ? (
              <TableRow className="hover:bg-transparent">
                <TableCell colSpan={8} className="h-32 text-center text-sm text-muted-foreground">
                  No payroll generated for {month}/{year}. Click &quot;Run Monthly Payroll&quot; above.
                </TableCell>
              </TableRow>
            ) : (
              records.map((r) => {
                const fullName = `${r.employee?.firstName || ''} ${r.employee?.lastName || ''}`;
                const initials = `${r.employee?.firstName?.[0] || ''}${r.employee?.lastName?.[0] || ''}`;

                return (
                  <TableRow key={r.id}>
                    <TableCell className="pl-5">
                      <div className="flex items-center gap-3">
                        <Avatar initials={initials || 'EM'} size="sm" />
                        <div className="min-w-0">
                          <p className="font-medium text-sm text-foreground whitespace-nowrap">
                            {fullName || 'Staff Member'}
                          </p>
                          <p className="text-xs tabular-nums text-muted-foreground">
                            {r.employee?.employeeCode}
                          </p>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="text-sm text-foreground whitespace-nowrap">
                      {r.employee?.department?.name || 'Engineering'}
                    </TableCell>
                    <TableCell className="text-sm text-right tabular-nums text-foreground">
                      {formatCurrency(r.basicSalary)}
                    </TableCell>
                    <TableCell className="text-sm text-right tabular-nums text-emerald-700 dark:text-emerald-400">
                      +{formatCurrency(r.allowances)}
                    </TableCell>
                    <TableCell className="text-sm text-right tabular-nums text-rose-700 dark:text-rose-400">
                      -{formatCurrency(r.deductions)}
                    </TableCell>
                    <TableCell className="text-sm text-right tabular-nums font-semibold text-foreground">
                      {formatCurrency(r.netSalary)}
                    </TableCell>
                    <TableCell>
                      <Badge variant={r.status === 'PAID' ? 'success' : 'warning'}>
                        {r.status === 'PAID' ? 'Paid' : r.status === 'PENDING' ? 'Pending' : r.status}
                      </Badge>
                    </TableCell>
                    <TableCell className="pr-5 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <Button variant="outline" size="sm" onClick={() => setSelectedRecord(r)}>
                          <Eye className="size-3.5" />
                          <span>Payslip</span>
                        </Button>
                        {r.status !== 'PAID' && (
                          <Button size="sm" onClick={() => handleMarkPaid(r.id)}>
                            Mark Paid
                          </Button>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
      </div>

      {/* Payslip modal */}
      <PayslipDialog
        open={Boolean(selectedRecord)}
        onOpenChange={(open) => !open && setSelectedRecord(null)}
        record={selectedRecord}
      />
    </div>
  );
}
