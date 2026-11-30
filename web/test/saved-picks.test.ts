import { describe, expect, it } from "vitest";
import type { Dish, SavedInspiration } from "@madplan/domain";
import { savedPicks } from "@/lib/saved-picks";

const base: SavedInspiration = {
  id: "a",
  name: "Pad thai",
  cuisine: "Thailand",
  prepMinutes: 30,
  description: "",
  tags: [],
  sourceName: "Kilde",
  sourceUrl: "https://example.com/a",
};
const recipe: Omit<Dish, "id"> = {
  name: "Pad Thai",
  category: "Importeret",
  prepMinutes: 25,
  ingredients: ["200 g nudler"],
  favorite: false,
  leftoverFriendly: false,
  freezerFriendly: false,
  custom: true,
  sourceUrl: "https://example.com/a-redirected",
};
const fetched: SavedInspiration = { ...base, fetched: { ok: true, how: "structured", checked: true, recipe } };

describe("savedPicks", () => {
  it("shows a stand-in with the fetched recipe, newest first", () => {
    const picks = savedPicks([fetched, { ...base, id: "b", sourceUrl: "https://example.com/b" }], []);
    expect(picks.map((pick) => pick.saved.id)).toEqual(["b", "a"]);
    expect(picks[1]).toMatchObject({ exists: false, dish: { name: "Pad thai", prepMinutes: 25, ingredients: ["200 g nudler"] } });
    expect(picks[1]?.unavailable).toBeUndefined();
  });

  it("cannot be picked while the recipe is missing", () => {
    expect(savedPicks([base], [])[0]?.unavailable).toBe("Henter opskriften…");
    expect(savedPicks([{ ...base, fetched: { ok: false, message: "x" } }], [])[0]?.unavailable).toBe("Opskriften kunne ikke hentes");
  });

  it("uses the dish already made from the recipe, preferring one that is not archived", () => {
    const archived: Dish = { ...recipe, id: "old", archivedAt: "2026-11-01T00:00:00Z" };
    const own: Dish = { ...recipe, id: "own" };
    expect(savedPicks([fetched], [archived, own])[0]).toMatchObject({ exists: true, dish: { id: "own" } });
    expect(savedPicks([fetched], [archived])[0]).toMatchObject({ exists: true, dish: { id: "old" } });
  });
});
