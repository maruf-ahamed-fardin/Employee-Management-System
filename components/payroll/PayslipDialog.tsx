'use client';

import React, { useRef } from 'react';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { formatCurrency, formatDate } from '@/lib/utils/date';
import { Printer } from 'lucide-react';
import { QrCode } from '@/components/employee/QRCode';

export function PayslipDialog({
  open,
  onOpenChange,
  record,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  record?: any;
}) {
  const printableRef = useRef<HTMLDivElement>(null);

  if (!record) return null;

  const monthNames = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];
  const monthStr = monthNames[record.month - 1] || 'Current Month';
  const payRefNumber = `SX-PAY-${record.year}-${String(record.month).padStart(2, '0')}-${record.employee?.employeeCode || 'EMP'}`;

  // Breakdown helpers
  const basic = record.basicSalary || (record.netSalary * 0.65) || 50000;
  const houseRent = Math.round(basic * 0.25);
  const medical = Math.round(basic * 0.10);
  const conveyance = Math.round(basic * 0.05);
  const totalAllowances = record.allowances || (houseRent + medical + conveyance);
  const grossEarnings = basic + totalAllowances;
  const taxDeduction = Math.round(grossEarnings * 0.05);
  const pfDeduction = Math.round(basic * 0.05);
  const totalDeductions = record.deductions || (taxDeduction + pfDeduction);
  const netPay = grossEarnings - totalDeductions;

  const handlePrint = () => {
    window.print();
  };

  const summary: { label: string; value: React.ReactNode; className?: string }[] = [
    {
      label: 'Employee name',
      value: `${record.employee?.firstName ?? ''} ${record.employee?.lastName ?? ''}`,
      className: 'font-semibold',
    },
    { label: 'Employee ID', value: record.employee?.employeeCode, className: 'tabular-nums' },
    { label: 'Department', value: record.employee?.department?.name || 'Engineering' },
    { label: 'Designation', value: record.employee?.position?.title || 'Staff Specialist' },
    {
      label: 'Payment status',
      value: record.status || 'PAID',
      className: 'font-semibold text-emerald-700',
    },
    { label: 'Disbursement method', value: 'Direct Bank Transfer' },
    { label: 'Working days', value: '22 Days (Full Cycle)' },
    { label: 'Disbursement date', value: formatDate(record.createdAt || new Date()) },
  ];

  const earnings: [string, number][] = [
    ['Basic Salary', basic],
    ['House Rent Allowance (HRA)', houseRent],
    ['Medical Allowance', medical],
    ['Conveyance & Transport', conveyance],
  ];

  const deductions: [string, number | string][] = [
    ['Tax Deducted at Source (TDS)', taxDeduction],
    ['Provident Fund (PF Employee)', pfDeduction],
    ['Unpaid Leave / Absenteeism', '৳0'],
  ];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        hideCloseButton
        className="sm:max-w-3xl max-h-[92vh] overflow-y-auto p-0"
      >
        {/* Control bar (hidden during print) */}
        <div className="sticky top-0 z-10 flex items-center justify-between gap-3 border-b bg-popover px-4 sm:px-6 py-3 print:hidden">
          <div className="min-w-0">
            <h2 className="text-sm font-semibold text-foreground">Salary payslip</h2>
            <p className="text-xs text-muted-foreground truncate">
              {monthStr} {record.year} · {payRefNumber}
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <Button type="button" variant="outline" size="sm" onClick={handlePrint}>
              <Printer className="size-3.5" />
              <span>Print / Save PDF</span>
            </Button>
            <Button type="button" size="sm" onClick={() => onOpenChange(false)}>
              Close
            </Button>
          </div>
        </div>

        {/* Paper sheet: always white, in both themes, so it reads as the printed document */}
        <div className="bg-muted p-3 sm:p-6 print:p-0 print:bg-white">
          <div
            ref={printableRef}
            className="payslip-print-container mx-auto rounded-sm border border-slate-200 bg-white p-5 sm:p-8 text-slate-900 shadow-xs space-y-6"
          >
            {/* Letterhead */}
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 border-b-2 border-slate-900 pb-5">
              <div>
                <div className="flex items-center gap-2">
                  <span className="size-7 rounded-sm bg-indigo-800 text-white font-semibold text-xs flex items-center justify-center">
                    SX
                  </span>
                  <span className="text-lg font-semibold tracking-tight text-slate-900">
                    SeloraX Technologies Ltd.
                  </span>
                </div>
                <p className="text-xs text-slate-600 mt-1.5">
                  Dhaka HQ, Level 8, Gulshan Avenue, Dhaka-1212, Bangladesh
                </p>
                <p className="text-xs text-slate-600">
                  corporate@selorax.com · +880-2-9870000 · Tax Reg: 8472-9102-SX
                </p>
              </div>

              <div className="sm:text-right">
                <p className="text-base font-semibold text-slate-900">Salary Disbursement Slip</p>
                <p className="mt-0.5 text-xs font-medium tabular-nums text-slate-700">{payRefNumber}</p>
                <p className="text-xs text-slate-600">
                  Pay period:{' '}
                  <span className="font-semibold text-slate-900">
                    {monthStr} {record.year}
                  </span>
                </p>
              </div>
            </div>

            {/* Employee & payment details */}
            <dl className="grid grid-cols-2 sm:grid-cols-4 gap-x-4 gap-y-3">
              {summary.map((item) => (
                <div key={item.label} className="min-w-0">
                  <dt className="text-xs text-slate-600">{item.label}</dt>
                  <dd className={`mt-0.5 text-sm text-slate-900 break-words ${item.className ?? 'font-medium'}`}>
                    {item.value}
                  </dd>
                </div>
              ))}
            </dl>

            {/* Earnings & deductions */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6 text-sm">
              <table className="w-full border-collapse">
                <thead>
                  <tr className="border-b border-slate-300 text-left">
                    <th className="py-2 text-xs font-semibold uppercase tracking-wide text-slate-700">Earnings</th>
                    <th className="py-2 text-right text-xs font-semibold uppercase tracking-wide text-slate-700">
                      Amount (BDT)
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {earnings.map(([label, amount]) => (
                    <tr key={label}>
                      <td className="py-2 text-slate-700">{label}</td>
                      <td className="py-2 text-right tabular-nums font-medium text-slate-900">
                        {formatCurrency(amount)}
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr className="border-t border-slate-900">
                    <td className="py-2 font-semibold text-slate-900">Total Gross Earnings</td>
                    <td className="py-2 text-right tabular-nums font-semibold text-slate-900">
                      {formatCurrency(grossEarnings)}
                    </td>
                  </tr>
                </tfoot>
              </table>

              <table className="w-full border-collapse">
                <thead>
                  <tr className="border-b border-slate-300 text-left">
                    <th className="py-2 text-xs font-semibold uppercase tracking-wide text-slate-700">Deductions</th>
                    <th className="py-2 text-right text-xs font-semibold uppercase tracking-wide text-slate-700">
                      Amount (BDT)
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {deductions.map(([label, amount]) => (
                    <tr key={label}>
                      <td className="py-2 text-slate-700">{label}</td>
                      <td className="py-2 text-right tabular-nums font-medium text-slate-900">
                        {typeof amount === 'number' ? formatCurrency(amount) : amount}
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr className="border-t border-slate-900">
                    <td className="py-2 font-semibold text-slate-900">Total Deductions</td>
                    <td className="py-2 text-right tabular-nums font-semibold text-rose-700">
                      -{formatCurrency(totalDeductions)}
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>

            {/* Net pay */}
            <div className="rounded-sm border-2 border-slate-900 px-4 py-4 sm:px-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-700">
                  Net take-home salary
                </p>
                <p className="text-2xl sm:text-3xl font-bold tabular-nums tracking-tight text-slate-900 mt-0.5">
                  {formatCurrency(record.netSalary || netPay)}
                </p>
              </div>
              <div className="text-left sm:text-right text-xs text-slate-600">
                <p className="font-semibold text-slate-900">Direct credit to bank</p>
                <p className="tabular-nums">Reference: {payRefNumber}</p>
              </div>
            </div>

            {/* Verification & signature */}
            <div className="pt-4 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-6 text-xs text-slate-600">
              <div className="flex items-center gap-3">
                <div className="p-1 rounded-sm border border-slate-200 bg-white">
                  <QrCode
                    value={`https://selorax.com/verify-payslip?ref=${payRefNumber}`}
                    label="Verification QR"
                    className="size-16"
                    showLogo={false}
                  />
                </div>
                <div>
                  <p className="text-sm font-semibold text-slate-900">System verified payslip</p>
                  <p className="text-xs text-slate-600 mt-0.5 max-w-[220px]">
                    Scan the QR code to verify this document&apos;s authenticity on the SeloraX server.
                  </p>
                </div>
              </div>

              <div className="text-center sm:text-right">
                <div className="h-10 border-b border-slate-500 w-44 mx-auto sm:ml-auto mb-1 flex items-end justify-center font-serif italic text-slate-800">
                  Fardin Ahamed
                </div>
                <p className="font-semibold text-slate-900 text-xs">Authorized HR & Finance Officer</p>
                <p className="text-xs text-slate-600">SeloraX Technologies Ltd.</p>
              </div>
            </div>

            <p className="text-xs text-center text-slate-600 pt-3 border-t border-slate-200">
              Confidential: this electronic document is private and confidential between the recipient and SeloraX Technologies Ltd.
            </p>
          </div>
        </div>

        {/* Global Print Styling for Clean A4 Output */}
        <style jsx global>{`
          @media print {
            body * {
              visibility: hidden;
            }
            .payslip-print-container,
            .payslip-print-container * {
              visibility: visible;
            }
            .payslip-print-container {
              position: absolute;
              left: 0;
              top: 0;
              width: 100%;
              padding: 20mm !important;
              margin: 0 !important;
              background: white !important;
              color: black !important;
              box-shadow: none !important;
              border: none !important;
            }
          }
        `}</style>
      </DialogContent>
    </Dialog>
  );
}
