'use client';

import React, { useState, useMemo } from 'react';
import { Search, Users, MapPin, X, Sparkles } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { ProfileCardTile, TeamProfilePerson } from './ProfileCardTile';
import { ScanDialog } from './ScanDialog';

interface DepartmentItem {
  id: string;
  name: string;
  code: string;
}

export function TeamProfileDirectory({
  initialPeople,
  departments,
}: {
  initialPeople: TeamProfilePerson[];
  departments: DepartmentItem[];
}) {
  const [search, setSearch] = useState('');
  const [selectedDept, setSelectedDept] = useState<string>('ALL');
  const [selectedLocation, setSelectedLocation] = useState<string>('ALL');

  // Unique locations from data
  const locations = useMemo(() => {
    const set = new Set<string>();
    initialPeople.forEach((p) => {
      if (p.workLocation) set.add(p.workLocation);
    });
    return Array.from(set);
  }, [initialPeople]);

  const filtered = useMemo(() => {
    return initialPeople.filter((p) => {
      // Dept filter
      if (selectedDept !== 'ALL' && p.department !== selectedDept) {
        return false;
      }
      // Location filter
      if (selectedLocation !== 'ALL' && p.workLocation !== selectedLocation) {
        return false;
      }
      // Search query
      if (search.trim()) {
        const q = search.toLowerCase();
        const matchName = p.fullName.toLowerCase().includes(q);
        const matchCode = p.employeeCode.toLowerCase().includes(q);
        const matchEmail = p.email.toLowerCase().includes(q);
        const matchPos = p.position.toLowerCase().includes(q);
        const matchHeadline = p.headline?.toLowerCase().includes(q);
        if (!matchName && !matchCode && !matchEmail && !matchPos && !matchHeadline) {
          return false;
        }
      }
      return true;
    });
  }, [initialPeople, search, selectedDept, selectedLocation]);

  const hasFilters = search.trim() !== '' || selectedDept !== 'ALL' || selectedLocation !== 'ALL';

  const resetFilters = () => {
    setSearch('');
    setSelectedDept('ALL');
    setSelectedLocation('ALL');
  };

  return (
    <div className="space-y-6">
      {/* Top Action Bar & Filters */}
      <div className="rounded-md border bg-card p-4 sm:p-5 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by colleague name, ID (SX-001), job title, or email..."
              className="pl-9 pr-9 h-10 text-sm"
            />
            {search && (
              <button
                onClick={() => setSearch('')}
                aria-label="Clear search"
                className="absolute right-2 top-1/2 -translate-y-1/2 rounded-sm p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
              >
                <X className="size-4" />
              </button>
            )}
          </div>

          <div className="flex items-center gap-2">
            <ScanDialog />
          </div>
        </div>

        {/* Filter Pills */}
        <div className="flex flex-wrap items-center gap-2 pt-4 border-t">
          <span className="text-xs font-medium text-muted-foreground mr-1">Department</span>
          <button
            onClick={() => setSelectedDept('ALL')}
            aria-pressed={selectedDept === 'ALL'}
            className={`h-8 px-3 rounded-sm border text-xs font-medium transition-colors ${
              selectedDept === 'ALL'
                ? 'border-primary bg-primary text-primary-foreground'
                : 'bg-card text-foreground hover:bg-muted'
            }`}
          >
            All Teams ({initialPeople.length})
          </button>
          {departments.map((d) => {
            const count = initialPeople.filter((p) => p.department === d.name).length;
            if (count === 0) return null;
            return (
              <button
                key={d.id}
                onClick={() => setSelectedDept(d.name)}
                aria-pressed={selectedDept === d.name}
                className={`h-8 px-3 rounded-sm border text-xs font-medium transition-colors ${
                  selectedDept === d.name
                    ? 'border-primary bg-primary text-primary-foreground'
                    : 'bg-card text-foreground hover:bg-muted'
                }`}
              >
                {d.name} ({count})
              </button>
            );
          })}

          {locations.length > 1 && (
            <div className="flex items-center gap-1.5 sm:ml-auto">
              <MapPin className="size-4 text-muted-foreground" />
              <select
                value={selectedLocation}
                onChange={(e) => setSelectedLocation(e.target.value)}
                aria-label="Filter by location"
                className="h-8 text-xs font-medium bg-card border border-input rounded-sm px-2.5 text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
              >
                <option value="ALL">All Locations</option>
                {locations.map((loc) => (
                  <option key={loc} value={loc}>
                    {loc}
                  </option>
                ))}
              </select>
            </div>
          )}

          {hasFilters && (
            <Button
              variant="ghost"
              size="sm"
              onClick={resetFilters}
              className="text-xs h-8 px-2 text-rose-700 hover:text-rose-800 hover:bg-rose-50 dark:text-rose-300 dark:hover:text-rose-200 dark:hover:bg-rose-500/15"
            >
              Clear filters
            </Button>
          )}
        </div>
      </div>

      {/* Directory Count Bar */}
      <div className="flex items-center justify-between text-sm text-muted-foreground px-1">
        <div className="flex items-center gap-2">
          <span className="font-medium text-foreground">
            {filtered.length} {filtered.length === 1 ? 'colleague' : 'colleagues'}
          </span>
          {hasFilters && <span>(matching current filters)</span>}
        </div>
      </div>

      {/* Grid of Profiles */}
      {filtered.length === 0 ? (
        <div className="rounded-md border border-dashed border-input p-8 sm:p-12 text-center bg-card">
          <Users className="mx-auto mb-3 size-6 text-muted-foreground" />
          <h3 className="text-base font-semibold text-foreground">No team members match that</h3>
          <p className="text-sm text-muted-foreground mt-1 max-w-sm mx-auto">
            Try adjusting your search keywords, clear active department filters, or look up by employee ID (e.g. SX-001).
          </p>
          <Button variant="outline" size="sm" onClick={resetFilters} className="mt-4">
            Reset All Filters
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {filtered.map((person) => (
            <ProfileCardTile key={person.employeeId} person={person} />
          ))}
        </div>
      )}
    </div>
  );
}
