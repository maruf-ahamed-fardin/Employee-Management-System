import { SeloraIcon } from '@/components/brand/SeloraLogo';

export default function Loading() {
  return (
    <div className="flex h-screen w-full items-center justify-center bg-background">
      <div className="flex flex-col items-center gap-5" role="status" aria-live="polite">
        <div className="relative flex size-16 items-center justify-center">
          <div className="absolute inset-0 rounded-full border-2 border-border border-t-orange-500 animate-spin" />
          <SeloraIcon size={30} />
        </div>
        <div className="flex flex-col items-center gap-0.5">
          <span className="text-sm font-semibold tracking-tight text-foreground">SeloraX EMS</span>
          <span className="text-xs text-muted-foreground">Loading workspace...</span>
        </div>
      </div>
    </div>
  );
}
