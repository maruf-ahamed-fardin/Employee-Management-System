'use client';

import * as React from 'react';
import { createPortal } from 'react-dom';
import { create } from 'zustand';
import { AlertTriangle, HelpCircle, LogOut, Trash2, type LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils/format';

type ConfirmTone = 'primary' | 'warning' | 'danger';

export interface ConfirmOptions {
  title: string;
  description?: React.ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
  tone?: ConfirmTone;
  icon?: LucideIcon;
}

interface ConfirmState {
  options: ConfirmOptions | null;
  resolve: ((confirmed: boolean) => void) | null;
}

const useConfirmStore = create<ConfirmState>(() => ({ options: null, resolve: null }));

/**
 * Promise-based replacement for window.confirm(), rendered by <ConfirmHost />.
 *   if (!(await confirmDialog({ title: 'Delete document?', tone: 'danger' }))) return;
 */
export function confirmDialog(options: ConfirmOptions): Promise<boolean> {
  // A second request while one is open cancels the first rather than stacking
  useConfirmStore.getState().resolve?.(false);
  return new Promise<boolean>((resolve) => useConfirmStore.setState({ options, resolve }));
}

const TONES: Record<ConfirmTone, { icon: LucideIcon; badge: string; button: string }> = {
  primary: {
    icon: HelpCircle,
    badge: 'bg-indigo-50 text-indigo-800 dark:bg-indigo-500/15 dark:text-indigo-300',
    button: 'bg-primary text-primary-foreground hover:bg-indigo-900 dark:hover:bg-indigo-600 focus-visible:ring-ring',
  },
  warning: {
    icon: LogOut,
    badge: 'bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300',
    button: 'bg-amber-600 text-white hover:bg-amber-700 focus-visible:ring-amber-500',
  },
  danger: {
    icon: Trash2,
    badge: 'bg-rose-50 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300',
    button: 'bg-rose-600 text-white hover:bg-rose-700 focus-visible:ring-destructive',
  },
};

export function ConfirmHost() {
  const { options, resolve } = useConfirmStore();
  const [mounted, setMounted] = React.useState(false);
  const cancelRef = React.useRef<HTMLButtonElement>(null);
  const confirmRef = React.useRef<HTMLButtonElement>(null);
  const titleId = React.useId();
  const descriptionId = React.useId();

  React.useEffect(() => setMounted(true), []);

  const close = React.useCallback(
    (confirmed: boolean) => {
      resolve?.(confirmed);
      useConfirmStore.setState({ options: null, resolve: null });
    },
    [resolve]
  );

  React.useEffect(() => {
    if (!options) return;
    const previouslyFocused = document.activeElement as HTMLElement | null;
    // Destructive prompts start on Cancel so a stray Enter can't delete anything
    (options.tone === 'danger' ? cancelRef : confirmRef).current?.focus();

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        close(false);
      } else if (e.key === 'Tab') {
        // Two buttons: keep focus cycling between them
        e.preventDefault();
        (document.activeElement === confirmRef.current ? cancelRef : confirmRef).current?.focus();
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      previouslyFocused?.focus?.();
    };
  }, [options, close]);

  if (!mounted || !options) return null;

  const tone = TONES[options.tone || 'primary'];
  const Icon = options.icon || (options.tone ? tone.icon : AlertTriangle);

  return createPortal(
    <div className="fixed inset-0 z-[100] flex items-end justify-center p-4 sm:items-center">
      <div className="animate-confirm-backdrop fixed inset-0 bg-slate-950/50" onClick={() => close(false)} />

      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={options.description ? descriptionId : undefined}
        className="animate-confirm-panel relative isolate w-full max-w-sm overflow-hidden rounded-md border bg-popover text-popover-foreground shadow-lg"
      >
        <div className="flex gap-4 p-5">
          <div className={cn('flex size-9 shrink-0 items-center justify-center rounded-md', tone.badge)}>
            <Icon className="size-4.5" aria-hidden />
          </div>
          <div className="min-w-0 pt-0.5">
            <h2 id={titleId} className="text-base font-semibold text-foreground">
              {options.title}
            </h2>
            {options.description && (
              <p id={descriptionId} className="mt-1 text-sm leading-relaxed text-muted-foreground">
                {options.description}
              </p>
            )}
          </div>
        </div>

        <div className="flex justify-end gap-2 border-t bg-muted/40 px-5 py-3">
          <button
            ref={cancelRef}
            type="button"
            onClick={() => close(false)}
            className="h-9 cursor-pointer rounded-md border bg-background px-4 text-sm font-medium text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            {options.cancelLabel || 'Cancel'}
          </button>
          <button
            ref={confirmRef}
            type="button"
            onClick={() => close(true)}
            className={cn(
              'h-9 cursor-pointer rounded-md px-4 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-popover',
              tone.button
            )}
          >
            {options.confirmLabel || 'Confirm'}
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}
