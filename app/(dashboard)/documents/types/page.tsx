import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { prisma } from '@/lib/prisma';
import { ArrowLeft, Lock, Check } from 'lucide-react';

export const metadata: Metadata = {
  title: 'Document Types & Compliance - SeloraX EMS',
  description: 'Manage valid document classifications, sensitive privacy restrictions, and expiration alerts.',
};

export default async function DocumentTypesPage() {
  const types = await prisma.documentType.findMany({
    where: { deletedAt: null },
    include: {
      _count: {
        select: { documents: true },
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
              href="/employees"
              className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
            >
              <ArrowLeft className="size-4" />
              <span>Back to Employees</span>
            </Link>
          </nav>
          <h1 className="text-xl font-semibold tracking-tight text-foreground sm:text-2xl">
            Document Classifications & Policies
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Configure compliance documents, privacy flags (hidden from general managers), and expiration tracking.
          </p>
        </div>
      </div>

      {/* Document Types Table */}
      <div className="overflow-hidden rounded-md border bg-card shadow-xs">
        <div className="flex items-center justify-between border-b px-4 py-3 sm:px-6">
          <h2 className="text-sm font-semibold text-foreground">Active Document Categories</h2>
          <span className="text-xs tabular-nums text-muted-foreground">{types.length} types</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b bg-muted/60 text-xs font-medium uppercase tracking-wide text-muted-foreground">
              <tr>
                <th className="py-2.5 pl-4 pr-4 font-medium sm:pl-6">Type Name</th>
                <th className="px-4 py-2.5 font-medium">Code</th>
                <th className="px-4 py-2.5 font-medium">Confidentiality</th>
                <th className="px-4 py-2.5 font-medium">Expiration Tracking</th>
                <th className="py-2.5 pl-4 pr-4 text-right font-medium sm:pr-6">Documents Uploaded</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {types.map((type) => (
                <tr key={type.id} className="transition-colors hover:bg-muted/50">
                  <td className="py-3 pl-4 pr-4 sm:pl-6">
                    <p className="font-medium text-foreground">{type.name}</p>
                  </td>
                  <td className="px-4 py-3 font-mono text-xs text-muted-foreground">{type.code}</td>
                  <td className="px-4 py-3">
                    {type.isSensitive ? (
                      <span className="inline-flex items-center gap-1.5 rounded-sm border border-rose-200 bg-rose-50 px-2 py-0.5 text-xs font-medium text-rose-700 dark:border-rose-900 dark:bg-rose-950/50 dark:text-rose-300">
                        <Lock className="size-3.5" />
                        <span>Confidential (HR Only)</span>
                      </span>
                    ) : (
                      <span className="text-muted-foreground">Standard (Team Visible)</span>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    {type.hasExpiry ? (
                      <span className="inline-flex items-center gap-1 font-medium text-emerald-700 dark:text-emerald-400">
                        <Check className="size-3.5" /> Tracked with 30-day alerts
                      </span>
                    ) : (
                      <span className="text-muted-foreground">No Expiration Date</span>
                    )}
                  </td>
                  <td className="py-3 pl-4 pr-4 text-right font-semibold tabular-nums text-foreground sm:pr-6">
                    {type._count.documents}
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
