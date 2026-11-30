import type { Dish, SavedInspiration } from "@madplan/domain";
import { inspirationImageSrc } from "./images";

/** A saved dish in the dish picker. */
export type SavedPick = {
  saved: SavedInspiration;
  /** What the picker shows: the household's own dish when the recipe was added before, else a stand-in. */
  dish: Dish;
  /** True when `dish` is a real dish; otherwise it is created when picked. */
  exists: boolean;
  /** Why it cannot be picked (yet). */
  unavailable?: string;
};

/** The saved dishes, newest first, matched with the dishes that were already made from them. */
export function savedPicks(saved: readonly SavedInspiration[], dishes: readonly Dish[]): SavedPick[] {
  return [...saved].reverse().map((entry) => {
    const recipe = entry.fetched?.ok ? entry.fetched.recipe : undefined;
    const urls = new Set([entry.sourceUrl, recipe?.sourceUrl]);
    const own = dishes.filter((dish) => dish.sourceUrl && urls.has(dish.sourceUrl));
    const existing = own.find((dish) => !dish.archivedAt) ?? own[0];
    if (existing) return { saved: entry, dish: existing, exists: true };
    const imageUrl = inspirationImageSrc(entry) ?? recipe?.imageUrl;
    return {
      saved: entry,
      exists: false,
      dish: {
        id: `saved:${entry.id}`,
        name: entry.name,
        category: entry.cuisine,
        prepMinutes: recipe?.prepMinutes ?? entry.prepMinutes,
        ingredients: recipe?.ingredients ?? [],
        favorite: false,
        leftoverFriendly: false,
        freezerFriendly: false,
        custom: true,
        ...(imageUrl ? { imageUrl } : {}),
      },
      ...(recipe ? {} : { unavailable: entry.fetched ? "Opskriften kunne ikke hentes" : "Henter opskriften…" }),
    };
  });
}
