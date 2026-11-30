import { prisma } from '@/lib/db';
import { getSession } from '@/lib/auth/session';
import { canManagePositions } from '@/lib/auth/positions';
import { PositionsClient } from './PositionsClient';

export const metadata = {
  title: 'Job Positions',
};

export default async function PositionsPage() {
  const [session, positions, departments] = await Promise.all([
    getSession(),
    prisma.position.findMany({
      where: { deletedAt: null },
      include: {
        department: true,
        _count: { select: { employees: true } },
      },
      orderBy: { title: 'asc' },
    }),
    prisma.department.findMany({
      where: { isActive: true },
      select: { id: true, name: true },
      orderBy: { name: 'asc' },
    }),
  ]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold tracking-tight text-foreground sm:text-2xl">Job Positions &amp; Designations</h1>
        <p className="mt-1 text-sm text-muted-foreground">Roles, standard base salaries and seniority levels across the company.</p>
      </div>

      <PositionsClient
        initialPositions={positions as any}
        departments={departments}
        canManage={canManagePositions(session?.role)}
      />
    </div>
  );
}
