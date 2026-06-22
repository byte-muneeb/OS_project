"use client";
/**
 * StageHeader — editorial masthead used by Input & Simulation pages.
 *
 * Three columns: serial number (publication metadata) · title +
 * italic kicker · contextual actions. Hairline bottom only.
 */
export function StageHeader({
  rightSlot,
  subtitle,
  serial = "LAB 01 · SIMULATION",
}: {
  rightSlot?: React.ReactNode;
  subtitle?: string;
  serial?: string;
}) {
  return (
    <header className="relative z-10 hairline-b">
      <div className="flex items-stretch">
        <div className="hidden md:flex items-center px-8 py-4 border-r border-border min-w-[200px]">
          <span className="label-mono">{serial}</span>
        </div>
        <div className="flex-1 flex items-center justify-between px-6 md:px-8 py-4 gap-6">
          <div className="flex items-baseline gap-3">
            <span className="font-display text-2xl md:text-3xl tracking-tight text-foreground">
              OS Process Lifecycle Simulator
            </span>
            <span className="font-display-italic text-base text-muted-foreground hidden sm:inline">
              {subtitle ?? "7 states · 4 schedulers · 6 algorithms"}
            </span>
          </div>
          <div className="flex items-center gap-3">{rightSlot}</div>
        </div>
      </div>
    </header>
  );
}
