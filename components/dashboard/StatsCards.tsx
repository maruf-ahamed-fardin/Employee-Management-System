'use client';

export interface DashboardStatsProps {
  totalEmployees: number;
  presentToday: number;
  lateToday: number;
  pendingLeaves: number;
  attendanceRate: number;
}

type Tone = 'neutral' | 'success' | 'warning';

const toneText: Record<Tone, string> = {
  neutral: 'text-muted-foreground',
  success: 'text-emerald-700 dark:text-emerald-400',
  warning: 'text-amber-700 dark:text-amber-400',
};

export function StatsCards({
  totalEmployees = 0,
  presentToday = 0,
  lateToday = 0,
  pendingLeaves = 0,
  attendanceRate = 0,
}: DashboardStatsProps) {
  const cards: {
    title: string;
    value: number;
    trend: string;
    trendTone: Tone;
    valueTone: Tone;
    subtext: string;
    hasProgress?: boolean;
    percentage?: number;
  }[] = [
    {
      title: 'Total employees',
      value: totalEmployees,
      trend: '+12% this quarter',
      trendTone: 'neutral',
      valueTone: 'neutral',
      subtext: 'Active workforce across 6 depts',
    },
    {
      title: 'Present today',
      value: presentToday,
      trend: `${attendanceRate}% attendance`,
      trendTone: 'success',
      valueTone: 'neutral',
      subtext: `${totalEmployees - presentToday} off / on leave today`,
      hasProgress: true,
      percentage: attendanceRate,
    },
    {
      title: 'Late arrivals',
      value: lateToday,
      trend: '-2 vs yesterday',
      trendTone: 'neutral',
      valueTone: lateToday > 0 ? 'warning' : 'neutral',
      subtext: 'Punched past 9:15 AM BST',
    },
    {
      title: 'Pending leaves',
      value: pendingLeaves,
      trend: 'Action needed',
      trendTone: pendingLeaves > 0 ? 'warning' : 'neutral',
      valueTone: 'neutral',
      subtext: 'Awaiting manager sign-off',
    },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {cards.map((c) => (
        <div
          key={c.title}
          className="rounded-md border bg-card text-card-foreground p-4 sm:p-5 shadow-xs"
        >
          <p className="text-sm font-medium text-muted-foreground">{c.title}</p>

          <div className="mt-2 flex items-baseline gap-2">
            <span
              className={`text-3xl font-bold tracking-tight tabular-nums ${
                c.valueTone === 'neutral' ? 'text-foreground' : toneText[c.valueTone]
              }`}
            >
              {c.value}
            </span>
            <span className={`text-xs font-medium ${toneText[c.trendTone]}`}>{c.trend}</span>
          </div>

          {c.hasProgress && (
            <div className="mt-3 h-1.5 w-full rounded-full bg-muted overflow-hidden">
              <div
                className="h-full rounded-full bg-emerald-500 transition-[width] duration-500"
                style={{ width: `${Math.min(100, Math.max(0, c.percentage ?? 0))}%` }}
              />
            </div>
          )}

          <p className="mt-2 text-xs text-muted-foreground">{c.subtext}</p>
        </div>
      ))}
    </div>
  );
}
