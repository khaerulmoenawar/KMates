"use client";

export function GameModuleLoading() {
  return (
    <div className="h-full w-full flex flex-col items-center justify-center gap-3 p-6">
      <div className="w-10 h-10 rounded-2xl bg-brass/20 border border-brass/40 animate-pulse" />
      <p className="text-sm font-medium text-ink-secondary">
        Preparing tabletop board...
      </p>
    </div>
  );
}
