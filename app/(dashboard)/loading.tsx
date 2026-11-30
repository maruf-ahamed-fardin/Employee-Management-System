import React from 'react';

function Bone({ className = '' }: { className?: string }) {
  return <div className={`rounded-sm bg-muted ${className}`} />;
}

export default function DashboardLoading() {
  return (
    <div className="space-y-6 select-none animate-pulse" aria-busy="true" aria-label="Loading">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b pb-4">
        <div className="space-y-2">
          <Bone className="h-7 w-48 sm:w-60 rounded-md" />
          <Bone className="h-3.5 w-64 sm:w-80" />
        </div>
        <div className="hidden sm:flex gap-2">
          <Bone className="h-9 w-24 rounded-md" />
          <Bone className="h-9 w-28 rounded-md" />
        </div>
      </div>

      {/* KPI cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {['w-3/4', 'w-1/2', 'w-4/5', 'w-2/3'].map((w, idx) => (
          <div
            key={idx}
            className="rounded-md border bg-card p-4 sm:p-5 shadow-xs flex flex-col justify-between h-32 sm:h-36"
          >
            <Bone className="h-3.5 w-24" />
            <div className="space-y-2 mt-auto">
              <Bone className="h-7 w-16 sm:w-20" />
              <Bone className="h-3 w-28" />
              <div className="h-1.5 w-full rounded-full bg-muted overflow-hidden">
                <div className={`h-full ${w} rounded-full bg-slate-300 dark:bg-slate-700`} />
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* List skeleton */}
      <div className="rounded-md border bg-card overflow-hidden shadow-xs">
        <div className="p-4 border-b flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <Bone className="h-9 w-full max-w-sm rounded-md" />
          <div className="flex items-center gap-2">
            <Bone className="h-8 w-20" />
            <Bone className="h-8 w-20" />
            <Bone className="h-8 w-24" />
          </div>
        </div>

        <div className="divide-y">
          {[
            { titleW: 'w-48 sm:w-64', catW: 'w-16', timeW: 'w-16' },
            { titleW: 'w-56 sm:w-72', catW: 'w-20', timeW: 'w-14' },
            { titleW: 'w-40 sm:w-56', catW: 'w-14', timeW: 'w-20' },
            { titleW: 'w-52 sm:w-68', catW: 'w-18', timeW: 'w-16' },
            { titleW: 'w-44 sm:w-60', catW: 'w-16', timeW: 'w-12' },
          ].map((row, i) => (
            <div
              key={i}
              className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div className="flex items-center gap-3 min-w-0 flex-1">
                <div className="size-8 rounded-full bg-muted shrink-0" />
                <div className="space-y-1.5 flex-1 min-w-0">
                  <Bone className={`h-3.5 ${row.titleW}`} />
                  <Bone className="h-3 w-32" />
                </div>
                <Bone className={`h-5 ${row.catW} hidden md:block shrink-0`} />
              </div>

              <div className="flex items-center gap-3 sm:gap-4 pl-11 sm:pl-0 shrink-0">
                <Bone className="h-5 w-12" />
                <Bone className={`h-3 ${row.timeW}`} />
                <Bone className="h-8 w-16" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
