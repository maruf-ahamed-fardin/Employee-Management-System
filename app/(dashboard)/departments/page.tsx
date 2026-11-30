import { prisma } from '@/lib/db';
import { DepartmentsClient } from './DepartmentsClient';

export const metadata = {
  title: 'Departments',
  description: 'Manage organizational departments, positions, and headcount for SeloraX EMS.',
};

export default async function DepartmentsPage() {
  const departments = await prisma.department.findMany({
    include: {
      _count: {
        select: { employees: true, positions: true },
      },
      head: {
        include: { position: true },
      },
    },
    orderBy: { name: 'asc' },
  });


  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl sm:text-2xl font-semibold tracking-tight text-foreground">
          Departments
        </h1>
        <p className="text-sm text-muted-foreground mt-1">
          Manage organizational units, division codes, and team allocations
        </p>
      </div>

      <DepartmentsClient initialDepartments={departments as any} />
    </div>
  );
}
