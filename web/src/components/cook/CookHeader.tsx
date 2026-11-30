import { ListChecks, Sun, SunDim, X } from "lucide-react";
import type { KeepAwake } from "@/hooks/use-wake-lock";
import type { TimerSummary } from "@/hooks/use-step-timers";
import { formatClock } from "@/lib/step-timers";

type Props = {
  title: string;
  awake: KeepAwake;
  onToggleAwake: () => void;
  timers: TimerSummary[];
  wide: boolean;
  onIngredients: () => void;
  onGoToStep: (step: number) => void;
  /** Leaves cooking mode; the step and any running timer are kept. */
  onClose: () => void;
};

export function CookHeader({ title, awake, onToggleAwake, timers, wide, onIngredients, onGoToStep, onClose }: Props) {
  const first = timers[0];
  const on = awake.wanted && awake.status !== "unavailable";
  return (
    <header className="flex items-center gap-3 md:gap-4">
      <h1 className="min-w-0 truncate font-display text-[22px] font-bold md:text-3xl">{title}</h1>
      <div className="flex-1" />
      {first ? (
        <button
          type="button"
          onClick={() => onGoToStep(first.step)}
          aria-label={`Timer for trin ${first.step + 1}: ${first.status === "done" ? "færdig" : formatClock(first.remainingMs)}`}
          className={`flex h-11 items-center gap-2 rounded-full border-0 px-4 text-[15px] font-semibold tabular-nums ${
            first.status === "done" ? "bg-offer text-on-offer" : "bg-offer-soft text-offer"
          }`}
        >
          {first.status === "done" ? "Færdig!" : formatClock(first.remainingMs)}
          {timers.length > 1 ? <span className="text-xs opacity-80">+{timers.length - 1}</span> : null}
        </button>
      ) : null}
      <button
        type="button"
        onClick={onToggleAwake}
        aria-pressed={on}
        aria-label="Hold skærmen tændt"
        title={on ? "Skærmen holdes tændt" : "Skærmen kan gå i dvale"}
        className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full border-0 md:h-12 md:w-12 ${
          on ? "bg-accent text-on-accent" : "bg-surface text-ink-2 hover:text-ink"
        }`}
      >
        {on ? <Sun size={20} aria-hidden="true" /> : <SunDim size={20} aria-hidden="true" />}
      </button>
      {wide ? null : (
        <button
          type="button"
          onClick={onIngredients}
          aria-label="Vis ingredienser"
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border-0 bg-surface text-ink"
        >
          <ListChecks size={20} aria-hidden="true" />
        </button>
      )}
      <button
        type="button"
        onClick={onClose}
        aria-label={timers.some((timer) => timer.status === "running") ? "Luk kogetilstand (timeren kører videre)" : "Luk kogetilstand"}
        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border-0 bg-surface text-ink md:h-12 md:w-12"
      >
        <X size={22} aria-hidden="true" />
      </button>
    </header>
  );
}
