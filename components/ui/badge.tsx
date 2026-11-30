import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils/format';

const badgeVariants = cva(
  'inline-flex items-center gap-1.5 rounded-sm px-2.5 py-0.5 text-xs font-semibold transition-colors focus:outline-none focus:ring-2 focus:ring-offset-2',
  {
    variants: {
      variant: {
        default:
          'bg-indigo-800/10 text-indigo-800 ring-1 ring-inset ring-indigo-800/20 dark:text-indigo-400 dark:bg-indigo-600/20 dark:ring-indigo-400/30',
        orange:
          'bg-orange-500/10 text-orange-600 ring-1 ring-inset ring-orange-500/25 dark:text-orange-400 dark:bg-orange-500/20 dark:ring-orange-500/30',
        brand:
          'bg-indigo-800 text-white shadow-xs dark:bg-indigo-600',
        secondary:
          'bg-slate-100 text-slate-700 ring-1 ring-inset ring-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:ring-slate-700',
        success:
          'bg-emerald-500/10 text-emerald-700 ring-1 ring-inset ring-emerald-500/20 dark:text-emerald-300 dark:bg-emerald-500/20',
        warning:
          'bg-amber-500/10 text-amber-700 ring-1 ring-inset ring-amber-500/20 dark:text-amber-300 dark:bg-amber-500/20',
        destructive:
          'bg-rose-500/10 text-rose-700 ring-1 ring-inset ring-rose-500/20 dark:text-rose-300 dark:bg-rose-500/20',
        outline:
          'text-slate-700 ring-1 ring-inset ring-slate-300 dark:text-slate-300 dark:ring-slate-700',
      },
    },
    defaultVariants: {
      variant: 'default',
    },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof badgeVariants> {}

export function Badge({ className, variant, ...props }: BadgeProps) {
  return <div className={cn(badgeVariants({ variant }), className)} {...props} />;
}
