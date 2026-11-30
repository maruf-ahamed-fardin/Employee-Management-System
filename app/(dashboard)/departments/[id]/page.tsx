import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import {
  ArrowLeft,
  Users,
  ArrowRight,
} from 'lucide-react';
import { prisma } from '@/lib/prisma';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const dept = await prisma.department.findFirst({
    where: { OR: [{ id }, { code: id }], deletedAt: null },
  });
  if (!dept) return { title: 'Department Not Found - SeloraX' };
  return {
    title: `${dept.name} (${dept.code}) - Department Overview | SeloraX EMS`,
  };
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  return `${parts[0]?.charAt(0) ?? ''}${parts.length > 1 ? parts[parts.length - 1]?.charAt(0) ?? '' : ''}`.toUpperCase();
}

export default async function DepartmentDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  const dept = await prisma.department.findFirst({
    where: {
      OR: [{ id }, { code: id }],
      deletedAt: null,
    },
    include: {
      head: {
        include: { position: true },
      },
      positions: {
        where: { deletedAt: null },
        include: {
          _count: {
            select: { employees: true },
          },
        },
      },
      employees: {
        where: { deletedAt: null },
        include: {
          position: true,
        },
        orderBy: [{ firstName: 'asc' }, { lastName: 'asc' }],
      },
    },
  });

  if (!dept) {
    notFound();
  }

  const activeEmployees = dept.employees.filter((e) => e.status === 'ACTIVE');
  const inactiveEmployees = dept.employees.filter((e) => e.status !== 'ACTIVE');

  return (
    <div className="space-y-6 pb-12">
      {/* Breadcrumb */}
      <nav aria-label="Breadcrumb">
        <Link
          href="/departments"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground transition-colors"
        >
          <ArrowLeft className="size-4" />
          <span>Back to Departments</span>
        </Link>
      </nav>

      {/* Department Summary Header Card */}
      <div className="rounded-md border bg-card p-4 sm:p-6 shadow-xs space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-xl font-semibold tracking-tight text-foreground sm:text-2xl">
                {dept.name}
              </h1>
              <span className="rounded-sm border bg-muted px-2 py-0.5 font-mono text-xs font-medium text-foreground">
                {dept.code}
              </span>
              <span
                className={`rounded-sm border px-2 py-0.5 text-xs font-medium ${
                  dept.isActive
                    ? 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-400/25 dark:bg-emerald-500/15 dark:text-emerald-300'
                    : 'bg-muted text-foreground'
                }`}
              >
                {dept.isActive ? 'Active' : 'Inactive'}
              </span>
            </div>

            {dept.description && (
              <p className="mt-2 text-sm text-muted-foreground max-w-2xl">
                {dept.description}
              </p>
            )}
          </div>

          <Button asChild variant="outline" size="sm" className="shrink-0 self-start">
            <Link href={`/employees?departmentId=${dept.id}`}>
              <Users className="size-4" />
              <span>Filter All Staff</span>
            </Link>
          </Button>
        </div>

        {/* Stats & Department Head Grid */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 border-t pt-5">
          <div>
            <div>
              <p className="text-xs text-muted-foreground">Active Staff</p>
              <p className="mt-1 text-2xl font-bold text-foreground tabular-nums">{activeEmployees.length}</p>
            </div>
          </div>

          <div>
            <div>
              <p className="text-xs text-muted-foreground">Job Positions</p>
              <p className="mt-1 text-2xl font-bold text-foreground tabular-nums">{dept.positions.length}</p>
            </div>
          </div>

          <div>
            <div>
              <p className="text-xs text-muted-foreground">Inactive / On Leave</p>
              <p className="mt-1 text-2xl font-bold text-foreground tabular-nums">{inactiveEmployees.length}</p>
            </div>
          </div>

          {/* Department Head */}
          <div className="col-span-2 lg:col-span-1 flex items-center gap-3 p-3 rounded-sm bg-muted/50 border">
            {dept.head ? (
              <>
                <Avatar className="size-10 rounded-full shrink-0">
                  {dept.head.photoUrl && <AvatarImage src={dept.head.photoUrl} />}
                  <AvatarFallback className="rounded-full text-xs">
                    {getInitials(`${dept.head.firstName} ${dept.head.lastName}`)}
                  </AvatarFallback>
                </Avatar>
                <div className="min-w-0">
                  <p className="text-xs font-medium text-muted-foreground">
                    Department Head
                  </p>
                  <Link
                    href={`/team-profile/${dept.head.id}`}
                    className="block truncate text-sm font-semibold text-foreground hover:text-brand-blue hover:underline"
                  >
                    {dept.head.firstName} {dept.head.lastName}
                  </Link>
                </div>
              </>
            ) : (
              <div>
                <p className="text-xs font-medium text-muted-foreground">
                  Department Head
                </p>
                <p className="text-sm font-medium text-foreground">Not assigned</p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Positions in Department */}
      <section className="overflow-hidden rounded-md border bg-card shadow-xs">
        <div className="border-b px-4 py-3.5 sm:px-6 flex items-center justify-between gap-3">
          <h2 className="font-semibold text-base text-foreground">Positions & Job Titles</h2>
          <span className="text-xs text-muted-foreground tabular-nums">{dept.positions.length} titles</span>
        </div>

        {dept.positions.length === 0 ? (
          <p className="p-8 text-center text-sm text-muted-foreground">No positions assigned to this department yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b bg-muted/50 text-muted-foreground uppercase text-xs tracking-wide">
                <tr>
                  <th className="py-2.5 pl-4 sm:pl-6 pr-4 font-medium">Job Title</th>
                  <th className="py-2.5 px-4 font-medium">Level</th>
                  <th className="py-2.5 px-4 font-medium whitespace-nowrap">Base Salary</th>
                  <th className="py-2.5 pr-4 sm:pr-6 pl-4 text-right font-medium whitespace-nowrap">Active Holders</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {dept.positions.map((pos) => (
                  <tr key={pos.id} className="hover:bg-muted/50 transition-colors">
                    <td className="py-3 pl-4 sm:pl-6 pr-4 font-medium text-foreground">{pos.title}</td>
                    <td className="py-3 px-4 text-muted-foreground">{pos.level || 'Standard'}</td>
                    <td className="py-3 px-4 tabular-nums text-foreground whitespace-nowrap">
                      ৳{pos.baseSalary.toLocaleString()}
                    </td>
                    <td className="py-3 pr-4 sm:pr-6 pl-4 text-right font-medium text-foreground tabular-nums">
                      {pos._count.employees}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Department Team Members Roster */}
      <section className="overflow-hidden rounded-md border bg-card shadow-xs">
        <div className="border-b px-4 py-3.5 sm:px-6 flex items-center justify-between gap-3">
          <h2 className="font-semibold text-base text-foreground">Staff & Colleague Roster</h2>
          <span className="text-xs text-muted-foreground tabular-nums">{dept.employees.length} people</span>
        </div>

        {dept.employees.length === 0 ? (
          <p className="p-8 text-center text-sm text-muted-foreground">No employees currently in this department.</p>
        ) : (
          <div className="divide-y">
            {dept.employees.map((emp) => {
              const fullName = `${emp.firstName} ${emp.lastName}`;
              return (
                <div
                  key={emp.id}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 py-3.5 sm:px-6 hover:bg-muted/50 transition-colors"
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <Avatar className="size-10 rounded-full shrink-0">
                      {emp.photoUrl && <AvatarImage src={emp.photoUrl} />}
                      <AvatarFallback className="rounded-full text-xs">
                        {getInitials(fullName)}
                      </AvatarFallback>
                    </Avatar>

                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <Link
                          href={`/team-profile/${emp.id}`}
                          className="font-medium text-sm text-foreground hover:text-brand-blue hover:underline truncate"
                        >
                          {fullName}
                        </Link>
                        <span className="rounded-sm border bg-muted px-1.5 py-px font-mono text-xs text-foreground shrink-0">
                          {emp.employeeCode}
                        </span>
                      </div>
                      <p className="text-xs text-muted-foreground truncate">{emp.position?.title}</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-4 text-xs text-muted-foreground shrink-0">
                    <div className="hidden md:flex flex-col items-end">
                      <span className="text-foreground">{emp.email}</span>
                      <span>{emp.phone}</span>
                    </div>

                    <Button asChild variant="outline" size="sm" className="h-8 gap-1 self-start sm:self-auto">
                      <Link href={`/team-profile/${emp.id}`}>
                        <span>Digital Card</span>
                        <ArrowRight className="size-3.5" />
                      </Link>
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
