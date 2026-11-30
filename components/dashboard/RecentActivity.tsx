import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { CheckCircle2, Clock, UserPlus, FileText } from 'lucide-react';

const activities = [
  {
    id: 1,
    title: 'New employee onboarded',
    detail: 'Anika Rahman joined as Senior UX Designer',
    time: '25 mins ago',
    icon: UserPlus,
    color: 'bg-muted text-muted-foreground',
  },
  {
    id: 2,
    title: 'Leave request approved',
    detail: '3-day sick leave approved for Tanvir Ahmed',
    time: '2 hours ago',
    icon: CheckCircle2,
    color: 'bg-muted text-muted-foreground',
  },
  {
    id: 3,
    title: 'Attendance closed',
    detail: 'Daily attendance logs processed for 48 employees',
    time: '4 hours ago',
    icon: Clock,
    color: 'bg-muted text-muted-foreground',
  },
  {
    id: 4,
    title: 'Payroll run generated',
    detail: 'Monthly draft payroll calculated for review',
    time: 'Yesterday',
    icon: FileText,
    color: 'bg-muted text-muted-foreground',
  },
];

export function RecentActivity() {
  return (
    <Card className="col-span-full">
      <CardHeader className="pb-3">
        <CardTitle>Recent System Activity</CardTitle>
        <CardDescription>Real-time audit log of actions and HR events</CardDescription>
      </CardHeader>
      <CardContent className="space-y-1 pt-1">
        {activities.map((act) => {
          const Icon = act.icon;
          return (
            <div
              key={act.id}
              className="flex items-start gap-3 p-2 rounded-sm hover:bg-muted transition-colors"
            >
              <div className={`p-2 rounded-sm shrink-0 ${act.color}`}>
                <Icon className="size-4" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-foreground">{act.title}</p>
                <p className="text-xs text-muted-foreground mt-0.5">{act.detail}</p>
              </div>
              <span className="text-xs text-muted-foreground whitespace-nowrap shrink-0">
                {act.time}
              </span>
            </div>
          );
        })}
      </CardContent>
    </Card>
  );
}
