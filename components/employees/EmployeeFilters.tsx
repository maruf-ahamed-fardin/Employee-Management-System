'use client';

import { Search, LayoutGrid, List } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { useEmployeeStore } from '@/stores/employee.store';
import { cn } from '@/lib/utils/format';

export function EmployeeFilters({
  departments = [],
}: {
  departments?: { id: string; name: string }[];
}) {
  const {
    searchQuery,
    setSearchQuery,
    departmentFilter,
    setDepartmentFilter,
    statusFilter,
    setStatusFilter,
    viewMode,
    setViewMode,
  } = useEmployeeStore();

  return (
    <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-card p-3 rounded-md border shadow-xs">
      {/* Search Input */}
      <div className="relative flex-1 max-w-md">
        <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
        <Input
          type="search"
          placeholder="Search by name, email, or code..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="pl-9 h-10 rounded-md"
        />
      </div>

      {/* Select Filters & Grid/Table Switch */}
      <div className="flex items-center gap-2 flex-wrap">
        {/* Department filter */}
        <select
          value={departmentFilter}
          onChange={(e) => setDepartmentFilter(e.target.value)}
          className="h-10 min-w-0 flex-1 sm:flex-none rounded-md border border-input bg-card px-3 text-sm font-medium text-foreground transition-colors focus:outline-none focus:ring-2 focus:ring-ring"
        >
          <option value="">All Departments</option>
          {departments.map((d) => (
            <option key={d.id} value={d.id}>
              {d.name}
            </option>
          ))}
        </select>

        {/* Status filter */}
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="h-10 min-w-0 flex-1 sm:flex-none rounded-md border border-input bg-card px-3 text-sm font-medium text-foreground transition-colors focus:outline-none focus:ring-2 focus:ring-ring"
        >
          <option value="">All Statuses</option>
          <option value="ACTIVE">Active</option>
          <option value="INACTIVE">Inactive</option>
          <option value="PROBATION">Probation</option>
        </select>

        {/* Grid vs Table view toggle */}
        <div className="flex items-center rounded-md border bg-muted p-1">
          <button
            type="button"
            onClick={() => setViewMode('grid')}
            title="Grid view"
            aria-label="Grid view"
            aria-pressed={viewMode === 'grid'}
            className={cn(
              'rounded-sm p-1.5 transition-colors cursor-pointer',
              viewMode === 'grid'
                ? 'bg-card text-foreground shadow-xs ring-1 ring-border'
                : 'text-muted-foreground hover:text-foreground'
            )}
          >
            <LayoutGrid className="size-4" />
          </button>
          <button
            type="button"
            onClick={() => setViewMode('table')}
            title="Table view"
            aria-label="Table view"
            aria-pressed={viewMode === 'table'}
            className={cn(
              'rounded-sm p-1.5 transition-colors cursor-pointer',
              viewMode === 'table'
                ? 'bg-card text-foreground shadow-xs ring-1 ring-border'
                : 'text-muted-foreground hover:text-foreground'
            )}
          >
            <List className="size-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
