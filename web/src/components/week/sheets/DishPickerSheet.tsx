import { useMemo, useRef, useState } from "react";
import { Search } from "lucide-react";
import {
  eatenHistory,
  formatShortDate,
  lastEatenByDish,
  weekdayName,
  type Dish,
  type MealMap,
  type SavedInspiration,
} from "@madplan/domain";
import { errorMessage, useDishActions } from "@/api/library-mutations";
import { notify } from "@/lib/notify";
import { savedPicks, type SavedPick } from "@/lib/saved-picks";
import { Sheet } from "@/components/ui/Sheet";
import { DishImage } from "@/components/ui/DishImage";

type Props = {
  open: boolean;
  dayLabel: string;
  dishes: readonly Dish[];
  meals: MealMap;
  today: string;
  /** Dishes saved for later; a picked one is added to the dishes first. */
  saved: readonly SavedInspiration[];
  onPick: (dishId: string) => void;
  onClose: () => void;
  /** Return a short Danish reason to show a dish as unavailable (it can then not be picked). */
  disabledReason?: (dish: Dish) => string | undefined;
  /** dishId -> "Allerede onsdag": dishes already used nearby, marked so they are not picked twice by accident. */
  planned?: ReadonlyMap<string, string>;
  /** Good fits for the day, shown first (before searching) with their reason. */
  suggested?: readonly { dishId: string; reason: string }[];
};

const tabClass = (active: boolean): string =>
  `flex h-11 flex-1 items-center justify-center rounded-full px-4 text-[15px] ${
    active ? "bg-ink font-semibold text-ground" : "font-medium text-ink-2 hover:text-ink"
  }`;

/** dishId -> "Allerede fredag" for the dishes on the other days (the first day wins). */
export function plannedLabels(days: readonly { date: string; dishId: string | undefined }[], except: string): Map<string, string> {
  const labels = new Map<string, string>();
  for (const day of days) {
    if (day.date === except || !day.dishId || labels.has(day.dishId)) continue;
    labels.set(day.dishId, `Allerede ${weekdayName(day.date)}`);
  }
  return labels;
}

export function DishPickerSheet({ open, dayLabel, dishes, saved, meals, today, onPick, onClose, disabledReason, planned, suggested }: Props) {
  const [query, setQuery] = useState("");
  const [tab, setTab] = useState<"own" | "saved">("own");
  const [adding, setAdding] = useState<string | null>(null);
  const actions = useDishActions();
  // Closing the sheet cancels a pick that is still being added.
  const attempt = useRef(0);
  const lastEaten = useMemo(() => lastEatenByDish(eatenHistory(meals, today)), [meals, today]);
  const visible = useMemo(() => {
    const needle = query.trim().toLocaleLowerCase("da-DK");
    const matches = (dish: Dish): boolean =>
      !needle ||
      dish.name.toLocaleLowerCase("da-DK").includes(needle) ||
      dish.category.toLocaleLowerCase("da-DK").includes(needle) ||
      dish.ingredients.some((ingredient) => ingredient.toLocaleLowerCase("da-DK").includes(needle));
    return {
      own: dishes.filter((dish) => !dish.archivedAt && matches(dish)).sort((a, b) => a.name.localeCompare(b.name, "da-DK")),
      saved: savedPicks(saved, dishes).filter((pick) => matches(pick.dish) || matches({ ...pick.dish, name: pick.saved.name })),
    };
  }, [dishes, saved, query]);

  const reset = (): void => {
    attempt.current += 1;
    setQuery("");
    setTab("own");
    setAdding(null);
  };
  const close = (): void => {
    reset();
    onClose();
  };
  const pickSaved = async (pick: SavedPick): Promise<void> => {
    const mine = (attempt.current += 1);
    setAdding(pick.saved.id);
    try {
      const dish = await actions.dishFromSaved(pick);
      if (mine !== attempt.current) return;
      reset();
      onPick(dish.id);
    } catch (error) {
      if (mine !== attempt.current) return;
      setAdding(null);
      notify(errorMessage(error));
    }
  };
  const searching = query.trim() !== "";
  // While searching, both kinds are shown: the dish may be in either.
  const showOwn = searching ? visible.own.length > 0 : tab === "own" || saved.length === 0;
  // Own dishes are listed above when searching, so a saved dish that is one of them is not repeated.
  const savedRows = searching ? visible.saved.filter((pick) => !pick.exists || pick.dish.archivedAt) : visible.saved;
  const showSaved = searching ? savedRows.length > 0 : !showOwn;
  const byId = new Map(dishes.map((dish) => [dish.id, dish]));
  const fits = query.trim()
    ? []
    : (suggested ?? []).flatMap((entry) => {
        const dish = byId.get(entry.dishId);
        return dish && !dish.archivedAt ? [{ dish, reason: entry.reason }] : [];
      });

  const row = (dish: Dish, line?: string, pick?: SavedPick) => {
    const last = lastEaten.get(dish.id);
    const blocked = pick?.unavailable ?? disabledReason?.(dish);
    const busy = pick !== undefined && adding === pick.saved.id;
    const already = planned?.get(dish.id);
    return (
      <li key={pick ? `saved-${pick.saved.id}` : dish.id}>
        <button
          type="button"
          disabled={blocked !== undefined || adding !== null}
          onClick={() => {
            if (pick) return void pickSaved(pick);
            reset();
            onPick(dish.id);
          }}
          className="flex min-h-[64px] w-full items-center gap-3 rounded-2xl p-2 text-left text-ink hover:bg-raised disabled:opacity-45 disabled:hover:bg-transparent"
        >
          <DishImage dish={dish} width={56} height={56} decorative className="h-14 w-14 shrink-0 rounded-xl" />
          <span className="min-w-0 flex-1">
            <span className="flex items-center gap-2">
              <span className="truncate text-base font-semibold">{dish.name}</span>
              {already ? (
                <span className="shrink-0 rounded-full bg-offer-soft px-2 py-0.5 text-xs font-semibold text-offer">{already}</span>
              ) : null}
            </span>
            <span className="block text-[13px] text-muted">
              {busy ? "Tilføjer retten…" : blocked ?? line ?? `${dish.prepMinutes} min · ${last ? `Sidst spist ${formatShortDate(last)}` : "Ikke spist endnu"}`}
            </span>
          </span>
        </button>
      </li>
    );
  };

  return (
    <Sheet open={open} onClose={close} title="Vælg ret" subtitle={dayLabel} tall>
      <div className="flex h-full min-h-0 flex-col gap-2">
        <label className="relative mx-3 block">
          <span className="sr-only">Søg i retter</span>
          <Search
            size={18}
            aria-hidden="true"
            className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-muted"
          />
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Søg i navn eller ingrediens"
            className="h-12 w-full rounded-full bg-raised pl-11 pr-4 text-base text-ink placeholder:text-muted"
          />
        </label>
        {saved.length > 0 && !searching ? (
          <div role="group" aria-label="Vis" className="mx-3 flex gap-1 rounded-full bg-raised p-1">
            <button type="button" aria-pressed={tab === "own"} onClick={() => setTab("own")} className={tabClass(tab === "own")}>
              Vores
            </button>
            <button type="button" aria-pressed={tab === "saved"} onClick={() => setTab("saved")} className={tabClass(tab === "saved")}>
              Gemte ({saved.length})
            </button>
          </div>
        ) : null}
        <ul className="m-0 min-h-0 flex-1 list-none overflow-y-auto p-0">
          {showOwn && fits.length > 0 ? (
            <>
              <li className="px-3 pb-1 pt-2 text-sm font-semibold text-muted">Passer godt</li>
              {fits.map((entry) => row(entry.dish, `${entry.dish.prepMinutes} min · ${entry.reason}`))}
              <li className="px-3 pb-1 pt-4 text-sm font-semibold text-muted">Alle retter</li>
            </>
          ) : null}
          {showOwn ? visible.own.map((dish) => row(dish)) : null}
          {showSaved && searching ? <li className="px-3 pb-1 pt-4 text-sm font-semibold text-muted">Gemte retter</li> : null}
          {showSaved ? savedRows.map((pick) => row(pick.dish, `${pick.dish.prepMinutes} min · ${pick.saved.sourceName}`, pick)) : null}
          {(showOwn ? visible.own.length : 0) + (showSaved ? savedRows.length : 0) === 0 ? (
            <li className="px-4 py-10 text-center text-[15px] text-muted">
              {query.trim() ? `Ingen retter matcher “${query}”.` : "I har ingen retter endnu. Tilføj dem under Retter."}
            </li>
          ) : null}
        </ul>
      </div>
    </Sheet>
  );
}
