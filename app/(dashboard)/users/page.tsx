import { prisma } from '@/lib/db';
import { UserManagementClient } from '@/components/users/UserManagementClient';

export const metadata = {
  title: 'User Management',
  description: 'Manage administrator logins, user accounts, and role-based permissions.',
};

export default async function UsersPage() {
  const [users, roles, unlinkedEmployees] = await Promise.all([
    prisma.user.findMany({
      include: {
        employee: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            employeeCode: true,
            email: true,
            department: { select: { id: true, name: true } },
          },
        },
        roleRef: {
          select: { id: true, name: true, description: true },
        },
      },
      orderBy: { createdAt: 'desc' },
    }),
    prisma.role.findMany({
      select: { id: true, name: true, description: true },
      orderBy: { name: 'asc' },
    }),
    prisma.employee.findMany({
      where: {
        status: 'ACTIVE',
        user: null, // Employees without user accounts!
      },
      select: {
        id: true,
        firstName: true,
        lastName: true,
        employeeCode: true,
        email: true,
      },
      orderBy: { firstName: 'asc' },
    }),
  ]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold tracking-tight text-foreground sm:text-2xl">
          User Management & Access Control
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Authorize operator accounts, assign permission roles, and manage credentials.
        </p>
      </div>

      <UserManagementClient
        initialUsers={users}
        roles={roles}
        unlinkedEmployees={unlinkedEmployees}
      />
    </div>
  );
}
