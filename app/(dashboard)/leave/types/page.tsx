import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { prisma } from '@/lib/prisma';
import { ArrowLeft, Check } from 'lucide-react';
import { Button } from '@/components/ui/button';

export const metadata: Metadata = {
  title: 'Leave Policies & Types - SeloraX EMS',
  description: 'Configure organization-wide leave policies, annual allowances, and carryover rules.',
};

export default async function LeaveTypesPage() {
  const types = await prisma.leaveType.findMany({
    where: { deletedAt: null },
    include: {
      _count: {
        select: { requests: true, balances: true },
      },
    },
    orderBy: { name: 'asc' },
  });

  return (
    <div className="space-y-6 pb-12">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <nav aria-label="Breadcrumb" className="mb-2">
            <Link
              href="/leave"
              className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground transition-colors"
            >
              <ArrowLeft className="size-4" />
              <span>Back to Leave Dashboard</span>
            </Link>
          </nav>
          <h1 className="text-xl font-semibold tracking-tight text-foreground sm:text-2xl">
            Leave Policies & Entitlements
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Configure available leave categories, annual day allocations, document requirements, and carryover caps.
          </p>
        </div>

        <Button asChild>
          <Link href="/leave/requests">Go to Approval Queue</Link>
        </Button>
      </div>

      {/* Leave types */}
      <div className="overflow-hidden rounded-md border bg-card shadow-xs">
        <div className="border-b px-4 sm:px-5 py-3.5 flex items-center justify-between gap-3">
          <h2 className="font-semibold text-base text-foreground">Standard Company Leave Quotas</h2>
          <span className="text-xs text-muted-foreground tabular-nums">{types.length} active policies</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b bg-muted/50">
              <tr className="text-xs font-medium text-muted-foreground">
                <th className="h-10 pl-5 pr-4 font-medium">Leave category</th>
                <th className="h-10 px-4 font-medium">Code</th>
                <th className="h-10 px-4 font-medium">Per year quota</th>
                <th className="h-10 px-4 font-medium">Compensation</th>
                <th className="h-10 px-4 font-medium">Max carryover</th>
                <th className="h-10 px-4 font-medium">Documentation</th>
                <th className="h-10 pr-5 pl-4 text-right font-medium">Total requests</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {types.map((type) => (
                <tr key={type.id} className="hover:bg-muted/40 transition-colors">
                  <td className="py-3 pl-5 pr-4">
                    <p className="font-medium text-sm text-foreground">{type.name}</p>
                    <p className="text-xs text-muted-foreground">Default allocation for all full-time staff</p>
                  </td>
                  <td className="py-3 px-4">
                    <span className="rounded-sm bg-muted px-1.5 py-0.5 text-xs font-medium tabular-nums text-foreground">
                      {type.code}
                    </span>
                  </td>
                  <td className="py-3 px-4 font-medium text-foreground tabular-nums">
                    {type.defaultDaysPerYear || type.defaultDays} days
                  </td>
                  <td className="py-3 px-4">
                    <span
                      className={`inline-flex items-center rounded-sm px-2 py-0.5 text-xs font-medium ring-1 ring-inset ${
                        type.isPaid
                          ? 'bg-emerald-50 text-emerald-700 ring-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-300 dark:ring-emerald-400/25'
                          : 'bg-muted text-muted-foreground ring-border'
                      }`}
                    >
                      {type.isPaid ? 'Paid' : 'Unpaid'}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-muted-foreground tabular-nums">
                    {type.carryForwardMax > 0 ? `Up to ${type.carryForwardMax} days` : 'None'}
                  </td>
                  <td className="py-3 px-4">
                    {type.requiresDocument ? (
                      <span className="inline-flex items-center gap-1 font-medium text-amber-700 dark:text-amber-300">
                        <Check className="size-3.5" /> Required
                      </span>
                    ) : (
                      <span className="text-muted-foreground">Not required</span>
                    )}
                  </td>
                  <td className="py-3 pr-5 pl-4 text-right font-medium tabular-nums text-foreground">
                    {type._count.requests}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
