import { describe, expect, it } from "vitest";
import type { BootstrapResponse, Dish, InspirationRecipe, SavedInspiration } from "@madplan/domain";
import { fetchMissingRecipes } from "../src/services/saved-recipes.ts";
import { setSavedInspirations } from "../src/store-household.ts";
import { fakeAi, setup } from "./helpers.ts";

const saved: InspirationRecipe = {
  id: "i1",
  name: "Pad thai",
  cuisine: "Thailand",
  prepMinutes: 30,
  description: "Nudler",
  tags: [],
  sourceName: "Hot Thai Kitchen",
  sourceUrl: "https://hot-thai-kitchen.com/pad-thai",
};
const other: InspirationRecipe = { ...saved, id: "i2", name: "Larb", sourceUrl: "https://hot-thai-kitchen.com/larb" };

const page = (body: string) => new Response(body, { headers: { "content-type": "text/html" } });
const recipeHtml = `<script type="application/ld+json">${JSON.stringify({
  "@type": "Recipe",
  name: "Pad Thai",
  recipeYield: "4",
  recipeIngredient: ["200 g nudler", "2 æg"],
  recipeInstructions: "Steg.\nServér.",
})}</script>`;

/** A recipe site that counts its visits and can be taken down. */
function site() {
  const state = { up: true, visits: 0 };
  const fetch = () => {
    state.visits += 1;
    return state.up ? Promise.resolve(page(recipeHtml)) : Promise.reject(new Error("nede"));
  };
  return { state, fetch: fetch as typeof globalThis.fetch };
}

describe("recipes of saved dishes", () => {
  it("fetches the recipe when a dish is saved, once, and keeps it when the list changes", async () => {
    const { state, fetch } = site();
    const { json, deps } = setup({ fetch });
    const list = async () => (await json<BootstrapResponse>("GET", "bootstrap")).savedInspirations;
    const topics: string[] = [];
    deps.repo.onChange((event) => topics.push(...event.topics));

    await json("PUT", "inspirations/saved", [saved]);
    await deps.jobs.settled();
    expect(topics).toEqual(["inspirations", "inspirations"]);
    expect((await list())[0]?.fetched).toMatchObject({
      ok: true,
      how: "structured",
      recipe: { servings: 4, ingredients: ["200 g nudler", "2 æg"], instructions: ["Steg.", "Servér."] },
    });

    await json("PUT", "inspirations/saved", [saved, other]);
    await deps.jobs.settled();
    expect(state.visits).toBe(2);
    expect((await list()).map((entry) => entry.fetched?.ok)).toEqual([true, true]);

    // Removed and saved again: the recipe was dropped with the dish and is fetched anew.
    await json("PUT", "inspirations/saved", [other]);
    await json("PUT", "inspirations/saved", [other, saved]);
    await deps.jobs.settled();
    expect(state.visits).toBe(3);
  });

  it("stores why a recipe could not be fetched, and tries again on request", async () => {
    const { state, fetch } = site();
    state.up = false;
    const { json, call, deps } = setup({ fetch });
    await json("PUT", "inspirations/saved", [saved]);
    await deps.jobs.settled();
    const failed = (await json<BootstrapResponse>("GET", "bootstrap")).savedInspirations[0]?.fetched;
    expect(failed).toMatchObject({ ok: false, message: expect.stringContaining("kunne ikke hentes") as string });

    // Not tried again by itself.
    await fetchMissingRecipes(deps);
    expect(state.visits).toBe(1);

    state.up = true;
    expect((await json<SavedInspiration>("POST", "inspirations/saved/recipe", { id: "i1" })).fetched?.ok).toBe(true);
    // A later failure does not lose the recipe.
    state.up = false;
    expect((await json<SavedInspiration>("POST", "inspirations/saved/recipe", { id: "i1" })).fetched?.ok).toBe(true);
    expect((await call("POST", "inspirations/saved/recipe", { id: "ukendt" })).status).toBe(404);
  });

  it("adds a saved dish from the stored recipe, also when the page is gone", async () => {
    const { state, fetch } = site();
    const { json, deps } = setup({ fetch });
    await json("PUT", "inspirations/saved", [saved]);
    await deps.jobs.settled();
    state.up = false;
    const dish = await json<Dish>("POST", "discover/import", { recipe: saved });
    expect(dish).toMatchObject({ category: "Thailand", custom: true, ingredients: ["200 g nudler", "2 æg"] });
  });

  it("does not run the recipe check twice", async () => {
    const ai = fakeAi();
    ai.next(JSON.stringify({ ingredients: ["200 g nudler", "2 stk. æg"], servings: null, changes: [] }));
    const { json, deps } = setup({ fetch: site().fetch, openai: ai });
    await json("PUT", "inspirations/saved", [saved]);
    await deps.jobs.settled();
    await json("POST", "discover/import", { recipe: saved });
    expect(ai.calls).toHaveLength(1);
  });

  it("fetches recipes of dishes saved earlier, and drops one removed meanwhile", async () => {
    const { state, fetch } = site();
    const { repo, deps, json } = setup({ fetch });
    repo.mutate([], () => setSavedInspirations(repo.db, [saved, other]));
    const work = fetchMissingRecipes(deps);
    repo.mutate([], () => setSavedInspirations(repo.db, [other]));
    await work;
    expect(state.visits).toBe(2);
    const { savedInspirations } = await json<BootstrapResponse>("GET", "bootstrap");
    expect(savedInspirations.map((entry) => [entry.id, entry.fetched?.ok])).toEqual([["i2", true]]);
    expect(repo.db.prepare("SELECT COUNT(*) AS n FROM saved_recipes").get()).toEqual({ n: 1 });
  });
});
