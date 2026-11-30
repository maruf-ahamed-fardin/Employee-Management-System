'use client';

import React, { useState, useMemo } from 'react';
import Link from 'next/link';
import {
  Users,
  ChevronDown,
  ChevronRight,
  ZoomIn,
  ZoomOut,
  Maximize2,
  Search,
  ExternalLink,
} from 'lucide-react';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils/format';

export interface OrgEmployee {
  id: string;
  employeeCode: string;
  firstName: string;
  lastName: string;
  email: string;
  photoUrl?: string | null;
  departmentId: string;
  departmentName: string;
  positionTitle: string;
  managerId?: string | null;
  workLocation?: string;
}

interface TreeNode extends OrgEmployee {
  children: TreeNode[];
}

// Departments are labels, not statuses — one neutral tag style for all of them.
const DEPT_STYLE = {
  bg: 'bg-muted',
  text: 'text-foreground',
  border: 'border-border',
};

function getDeptStyle(_name: string) {
  return DEPT_STYLE;
}

function getInitials(first: string, last: string) {
  return `${first.charAt(0)}${last.charAt(0)}`.toUpperCase();
}

export function OrgChartClient({ employees }: { employees: OrgEmployee[] }) {
  const [search, setSearch] = useState('');
  const [selectedDept, setSelectedDept] = useState('ALL');
  const [zoom, setZoom] = useState(1);
  const [collapsedIds, setCollapsedIds] = useState<Set<string>>(new Set());

  // Distinct departments
  const departments = useMemo(() => {
    const set = new Set<string>();
    employees.forEach((e) => {
      if (e.departmentName) set.add(e.departmentName);
    });
    return Array.from(set);
  }, [employees]);

  // Build tree from flat list
  const { roots, totalDirectsMap } = useMemo(() => {
    const map = new Map<string, TreeNode>();
    const countMap = new Map<string, number>();

    employees.forEach((emp) => {
      map.set(emp.id, { ...emp, children: [] });
    });

    const rootNodes: TreeNode[] = [];

    employees.forEach((emp) => {
      const node = map.get(emp.id)!;
      if (emp.managerId && map.has(emp.managerId)) {
        const managerNode = map.get(emp.managerId)!;
        managerNode.children.push(node);
        countMap.set(emp.managerId, (countMap.get(emp.managerId) || 0) + 1);
      } else {
        rootNodes.push(node);
      }
    });

    return { roots: rootNodes, totalDirectsMap: countMap };
  }, [employees]);

  const toggleCollapse = (id: string) => {
    setCollapsedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const expandAll = () => setCollapsedIds(new Set());
  const collapseAll = () => {
    const allManagerIds = new Set<string>();
    employees.forEach((e) => {
      if (totalDirectsMap.has(e.id)) allManagerIds.add(e.id);
    });
    setCollapsedIds(allManagerIds);
  };

  // Node Component
  const renderNode = (node: TreeNode, level = 0): React.ReactNode => {
    const isCollapsed = collapsedIds.has(node.id);
    const hasChildren = node.children.length > 0;
    const directCount = totalDirectsMap.get(node.id) || 0;
    const deptStyle = getDeptStyle(node.departmentName);

    const matchesSearch =
      search.trim() !== '' &&
      (`${node.firstName} ${node.lastName}`.toLowerCase().includes(search.toLowerCase()) ||
        node.employeeCode.toLowerCase().includes(search.toLowerCase()) ||
        node.positionTitle.toLowerCase().includes(search.toLowerCase()));

    const isDimmed =
      (selectedDept !== 'ALL' && node.departmentName !== selectedDept) ||
      (search.trim() !== '' && !matchesSearch);

    return (
      <div key={node.id} className="flex flex-col items-center">
        {/* The Card */}
        <div
          className={cn(
            'relative w-72 rounded-md border bg-card p-4 shadow-xs transition-[opacity,border-color] duration-200 hover:border-input select-none',
            level === 0 && 'border-t-2 border-t-indigo-800 dark:border-t-indigo-400',
            matchesSearch && 'ring-2 ring-orange-500 ring-offset-2 ring-offset-background',
            isDimmed && 'opacity-50 hover:opacity-100'
          )}
        >
          <div className="flex items-start gap-3">
            <div className="relative">
              <Avatar className="size-11 rounded-full shrink-0">
                {node.photoUrl && (
                  <AvatarImage
                    src={node.photoUrl}
                    alt={`${node.firstName} ${node.lastName}`}
                  />
                )}
                <AvatarFallback className="rounded-full text-sm">
                  {getInitials(node.firstName, node.lastName)}
                </AvatarFallback>
              </Avatar>
              {level === 0 && (
                <span
                  title="Leadership Executive"
                  aria-label="Leadership Executive"
                  className="absolute -top-0.5 -right-0.5 size-3 rounded-full bg-orange-500 ring-2 ring-card"
                />
              )}
            </div>

            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between gap-1">
                <Link
                  href={`/team-profile/${node.id}`}
                  className="font-semibold text-sm text-foreground hover:text-brand-blue hover:underline transition-colors truncate"
                >
                  {node.firstName} {node.lastName}
                </Link>
                <span className="font-mono text-xs px-1.5 py-0.5 rounded-sm bg-muted text-foreground shrink-0">
                  {node.employeeCode}
                </span>
              </div>

              <p className="text-xs text-muted-foreground truncate mt-0.5">
                {node.positionTitle}
              </p>

              <div className="mt-2.5 flex items-center justify-between gap-1.5">
                <span
                  className={cn(
                    'text-xs font-medium px-2 py-0.5 rounded-sm border truncate',
                    deptStyle.bg,
                    deptStyle.text,
                    deptStyle.border
                  )}
                >
                  {node.departmentName}
                </span>

                <Link
                  href={`/team-profile/${node.id}`}
                  title="View Profile Card"
                  aria-label={`View profile card for ${node.firstName} ${node.lastName}`}
                  className="size-7 rounded-md hover:bg-muted hover:text-foreground flex items-center justify-center text-muted-foreground transition-colors shrink-0"
                >
                  <ExternalLink className="size-3.5" />
                </Link>
              </div>
            </div>
          </div>

          {/* Expand / Collapse Direct Reports Trigger Button */}
          {hasChildren && (
            <button
              type="button"
              onClick={() => toggleCollapse(node.id)}
              className={cn(
                'absolute -bottom-3.5 left-1/2 -translate-x-1/2 flex items-center gap-1 px-2.5 py-0.5 rounded-sm text-xs font-medium shadow-xs ring-1 transition-colors cursor-pointer z-20',
                isCollapsed
                  ? 'bg-primary text-primary-foreground ring-primary hover:bg-indigo-900 dark:hover:bg-indigo-600'
                  : 'bg-card text-foreground ring-input hover:bg-muted'
              )}
              aria-expanded={!isCollapsed}
            >
              <span>{directCount} Direct</span>
              {isCollapsed ? (
                <ChevronRight className="size-3" />
              ) : (
                <ChevronDown className="size-3" />
              )}
            </button>
          )}
        </div>

        {/* Tree Connectors & Children */}
        {hasChildren && !isCollapsed && (
          <div className="relative pt-6 flex flex-col items-center">
            {/* Vertical line descending from parent */}
            <div className="w-[2px] h-6 bg-border absolute top-0 left-1/2 -translate-x-1/2" />

            {/* Horizontal branch bar if multiple children */}
            {node.children.length > 1 && (
              <div
                className="h-[2px] bg-border absolute top-6"
                style={{
                  left: `calc(${100 / (node.children.length * 2)}%)`,
                  right: `calc(${100 / (node.children.length * 2)}%)`,
                }}
              />
            )}

            {/* Children container */}
            <div className="flex gap-8 items-start relative">
              {node.children.map((child) => (
                <div key={child.id} className="relative flex flex-col items-center">
                  {/* Vertical connector to each child */}
                  <div className="w-[2px] h-6 bg-border absolute -top-0 left-1/2 -translate-x-1/2" />
                  <div className="pt-6">{renderNode(child, level + 1)}</div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="space-y-6">
      {/* Top Header & Filters Bar */}
      <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-xl font-semibold tracking-tight text-foreground sm:text-2xl">
              Organization Chart
            </h1>
            <span className="inline-flex items-center rounded-sm border bg-muted px-2 py-0.5 text-xs font-medium text-foreground">
              {employees.length} Members
            </span>
          </div>
          <p className="text-sm text-muted-foreground mt-1">
            Visual corporate hierarchy mapping reporting relationships, leadership levels, and team distribution.
          </p>
        </div>

        {/* Toolbar & Controls */}
        <div className="flex flex-wrap items-center gap-2.5 w-full lg:w-auto">
          {/* Search Input */}
          <div className="relative w-full sm:w-64 sm:flex-none">
            <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
            <input
              type="text"
              placeholder="Search member or code..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full h-9 rounded-md border border-input bg-card pl-9 pr-3 text-sm text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring shadow-xs"
            />
          </div>

          {/* Department Filter */}
          <select
            value={selectedDept}
            onChange={(e) => setSelectedDept(e.target.value)}
            aria-label="Filter by department"
            className="h-9 min-w-0 flex-1 sm:flex-none rounded-md border border-input bg-card px-3 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring shadow-xs cursor-pointer"
          >
            <option value="ALL">All Departments</option>
            {departments.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>

          {/* Zoom & Expand Controls */}
          <div className="flex items-center gap-0.5 rounded-md border bg-card p-0.5 shadow-xs">
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={() => setZoom((z) => Math.max(0.6, z - 0.1))}
              title="Zoom Out"
              aria-label="Zoom Out"
              className="size-8 rounded-sm"
            >
              <ZoomOut className="size-4" />
            </Button>
            <span className="tabular-nums text-xs font-medium px-1.5 text-foreground min-w-10 text-center">
              {Math.round(zoom * 100)}%
            </span>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={() => setZoom((z) => Math.min(1.4, z + 0.1))}
              title="Zoom In"
              aria-label="Zoom In"
              className="size-8 rounded-sm"
            >
              <ZoomIn className="size-4" />
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={() => setZoom(1)}
              title="Reset Zoom"
              aria-label="Reset Zoom"
              className="size-8 rounded-sm"
            >
              <Maximize2 className="size-4" />
            </Button>
          </div>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={collapsedIds.size > 0 ? expandAll : collapseAll}
            className="h-9"
          >
            {collapsedIds.size > 0 ? 'Expand All' : 'Collapse All'}
          </Button>
        </div>
      </div>

      {/* Interactive Infinite Canvas Container */}
      <div className="relative rounded-md border bg-muted/40 overflow-x-auto overflow-y-hidden p-4 sm:p-12 min-h-[560px] flex items-start justify-center">
        <div
          className="transition-transform duration-200 origin-top flex flex-col items-center gap-12"
          style={{ transform: `scale(${zoom})` }}
        >
          {/* Executive Leadership Root Row */}
          <div className="flex flex-wrap items-start justify-center gap-16">
            {roots.map((rootNode) => renderNode(rootNode, 0))}
          </div>

          {roots.length === 0 && (
            <div className="text-center py-20">
              <Users className="size-6 text-muted-foreground mx-auto mb-3" />
              <p className="font-semibold text-foreground">No employees found</p>
              <p className="text-sm text-muted-foreground mt-1">
                Add employees to the system to visualize your organization structure.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
