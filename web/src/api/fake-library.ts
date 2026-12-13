import {
  INSPIRATION_RECIPES,
  dateKey,
  isoWeekNumber,
  startOfWeek,
  migrateV1,
  type ChangeTopic,
  type Dish,
  type InspirationRecipe,
  type SavedInspiration,
  type WeeklyPlan,
} from "@madplan/domain";
import { ApiRequestError, type ApiClient } from "./client";
import type { FakeState } from "./fake-data";

type LibraryMethods = Pick<
  ApiClient,
  | "createDish"
  | "updateDish"
  | "archiveDish"
  | "restoreDish"
  | "readDish"
  | "draftDish"
  | "findDishImages"
  | "discover"
  | "importInspiration"
  | "saveInspirations"
  | "fetchSavedRecipe"
  | "weeklyPlans"
  | "offersStatus"
  | "offers"
  | "refreshOffers"
  | "importV1"
  | "exportData"
>;

type Context = {
  state: FakeState;
  wait: () => Promise<void>;
  emit: (topics: ChangeTopic[]) => void;
  /** Called after a successful v1 import, so `isEmpty` turns false. */
  onImported: () => void;
  /** Whether the demo pretends OpenAI is configured (reading text and photos, writing dishes from a name). */
  openai: boolean;
};

/** Clearly labelled demo results; the real server only answers when OpenAI is configured. */
const DEMO_DISCOVERY: InspirationRecipe[] = [
  {
    id: "demo-pad-kra-pao",
    name: "Demo: Pad kra pao med spejlæg",
    cuisine: "Thailand",
    prepMinutes: 25,
    description: "Demoresultat. Stærk thailandsk wok med hakket svinekød, basilikum og spejlæg.",
    tags: ["Demo", "Hurtig"],
    sourceName: "Demo",
    sourceUrl: "https://example.com/pad-kra-pao",
  },
  {
    id: "demo-shakshuka",
    name: "Demo: Shakshuka med feta",
    cuisine: "Mellemøsten",
    prepMinutes: 30,
    description: "Demoresultat. Æg pocheret i krydret tomatsovs, serveres med brød.",
    tags: ["Demo", "Vegetar"],
    sourceName: "Demo",
    sourceUrl: "https://example.com/shakshuka",
  },
  {
    id: "demo-bibimbap",
    name: "Demo: Bibimbap",
    cuisine: "Korea",
    prepMinutes: 40,
    description: "Demoresultat. Ris med grøntsager, oksekød og gochujang.",
    tags: ["Demo"],
    sourceName: "Demo",
    sourceUrl: "https://example.com/bibimbap",
  },
];

const DEMO_IMPORT: Omit<Dish, "id"> = {
  name: "Linsesuppe med citron",
  category: "Suppe",
  prepMinutes: 35,
  servings: 4,
  ingredients: ["250 g røde linser", "1 løg", "2 gulerødder", "1 l bouillon", "1 citron"],
  instructions: ["Svits løg og gulerod.", "Tilsæt linser og bouillon, og kog i 20 minutter.", "Blend og smag til med citron."],
  favorite: false,
  leftoverFriendly: true,
  freezerFriendly: true,
  sourceUrl: "https://example.com/linsesuppe",
  custom: true,
};

let counter = 0;
const newId = (): string => `custom-fake-${(counter += 1)}`;

export function createFakeLibrary({ state, wait, emit, onImported, openai }: Context): LibraryMethods {
  const storeRecipe = (id: string): SavedInspiration | undefined => {
    const saved = state.savedInspirations.find((candidate) => candidate.id === id);
    if (!saved) return undefined;
    const { prepMinutes, sourceUrl, name } = saved;
    saved.fetched = { ok: true, how: "structured", checked: true, recipe: { ...DEMO_IMPORT, name, prepMinutes, sourceUrl } };
    emit(["inspirations"]);
    return saved;
  };
  const find = (id: string): Dish => {
    const dish = state.dishes.find((candidate) => candidate.id === id);
    if (!dish) throw new ApiRequestError(404, "not_found", "Retten findes ikke.");
    return dish;
  };
  const replace = (dish: Dish): Dish => {
    const index = state.dishes.findIndex((candidate) => candidate.id === dish.id);
    if (index >= 0) state.dishes[index] = dish;
    else state.dishes.push(dish);
    emit(["dishes", "shopping"]);
    return structuredClone(dish);
  };

  return {
    async createDish(input) {
      await wait();
      return replace({ ...input, id: newId(), custom: true });
    },
    async updateDish(id, input) {
      await wait();
      const existing = find(id);
      return replace({
        ...input,
        id,
        ...(existing.custom ? { custom: true } : {}),
        ...(existing.archivedAt ? { archivedAt: existing.archivedAt } : {}),
      });
    },
    async archiveDish(id) {
      await wait();
      const existing = find(id);
      return replace({ ...existing, archivedAt: existing.archivedAt ?? new Date().toISOString() });
    },
    async restoreDish(id) {
      await wait();
      const { archivedAt: _removed, ...rest } = find(id);
      return replace(rest);
    },
    async readDish(input) {
      await wait();
      const { custom: _custom, ...demo } = DEMO_IMPORT;
      if ("url" in input) {
        let host = "";
        try {
          host = new URL(input.url).hostname;
        } catch {
          throw new ApiRequestError(400, "bad_request", "Det ligner ikke et gyldigt link.");
        }
        if (host.includes("example")) {
          return {
            dish: { ...demo, sourceUrl: input.url },
            how: "structured",
            review: { checked: true, changes: ["400 gr er rettet til 400 g", "Dobbelte parenteser er fjernet"] },
          };
        }
        if (!openai || !host.includes("blog")) {
          throw new ApiRequestError(422, "unprocessable", "Siden indeholder ikke komplette opskriftsdata. Du kan stadig åbne originalen.");
        }
        return { dish: { ...demo, name: "Demo: Blogsuppe", sourceUrl: input.url }, how: "read" };
      }
      if (!openai) throw new ApiRequestError(422, "unprocessable", "Det kræver en OpenAI-nøgle under appens indstillinger i Home Assistant.");
      if ("text" in input) {
        const lines = input.text.split(/\n+/u).map((line) => line.trim()).filter(Boolean);
        const ingredients = lines.filter((line) => /^\d/u.test(line));
        if (ingredients.length === 0) {
          // A description of a dish: the AI writes a recipe for it.
          if (/fejl/iu.test(input.text)) throw new ApiRequestError(422, "unprocessable", "Jeg kunne hverken finde en opskrift i teksten eller skrive en ud fra den. Beskriv retten lidt nærmere.");
          const name = input.text.trim().split(/[,.\n]/u)[0] ?? input.text.trim();
          return {
            dish: { ...demo, name: name.charAt(0).toLocaleUpperCase("da-DK") + name.slice(1), sourceUrl: undefined, generated: true },
            how: "drafted",
          };
        }
        return { dish: { ...demo, name: lines[0] ?? "Ret fra tekst", ingredients, sourceUrl: undefined }, how: "read" };
      }
      // In the demo one photo is a photo of the food, several are pages of a cookbook.
      if (input.images.length === 1) {
        return { dish: { ...demo, name: "Demo: Ret fra billedet", sourceUrl: undefined, imageUrl: undefined, generated: true }, how: "recognized", photo: 0 };
      }
      return { dish: { ...demo, name: "Demo: Ret fra kogebogen", sourceUrl: undefined }, how: "read" };
    },
    async findDishImages({ name }) {
      await wait();
      if (!openai) throw new ApiRequestError(422, "unprocessable", "Det kræver en OpenAI-nøgle under appens indstillinger i Home Assistant.");
      // "ingen" in the name finds nothing in the demo.
      if (/ingen/iu.test(name)) return { images: [] };
      return {
        images: ["carbonara", "chili-con-carne", "burgere"].map((key) => ({
          imageUrl: `images/dishes/${key}.jpg`,
          sourceUrl: `https://opskrifter.example.dk/${key}`,
        })),
      };
    },
    async draftDish({ name }) {
      await wait();
      if (!openai) throw new ApiRequestError(422, "unprocessable", "Det kræver en OpenAI-nøgle under appens indstillinger i Home Assistant.");
      if (/fejl/iu.test(name)) throw new ApiRequestError(422, "unprocessable", `Jeg kunne ikke lave en opskrift ud fra "${name}". Prøv et andet navn.`);
      const title = name.trim().charAt(0).toLocaleUpperCase("da-DK") + name.trim().slice(1);
      return {
        dish: {
          name: title,
          category: "Hverdag",
          prepMinutes: 40,
          servings: 4,
          ingredients: ["500 g hakket oksekød", "1 løg", "400 g kartofler", "2 dl fløde"],
          instructions: [`Forbered ingredienserne til ${title.toLocaleLowerCase("da-DK")}.`, "Steg kødet og løget.", "Kog kartoflerne, og server det hele sammen."],
          favorite: false,
          leftoverFriendly: true,
          freezerFriendly: false,
          generated: true,
        },
        how: "drafted",
      };
    },

    async discover(input) {
      await wait();
      const matches = DEMO_DISCOVERY.filter(
        (recipe) => input.cuisine === "Alle" || recipe.cuisine === input.cuisine,
      );
      return { recipes: structuredClone(matches.length > 0 ? matches : DEMO_DISCOVERY) };
    },
    async importInspiration(recipe) {
      await wait();
      // Like the server: a saved dish is made from its stored recipe.
      const stored = state.savedInspirations.find((saved) => saved.sourceUrl === recipe.sourceUrl)?.fetched;
      if (stored?.ok) {
        return replace({ ...stored.recipe, id: newId(), category: recipe.cuisine, ...(recipe.imageKey ? { imageKey: recipe.imageKey } : {}) });
      }
      return replace({
        id: newId(),
        name: recipe.name.replace(/^Demo: /u, ""),
        category: recipe.cuisine,
        prepMinutes: recipe.prepMinutes,
        ingredients: ["Se opskriften via linket"],
        favorite: false,
        leftoverFriendly: false,
        freezerFriendly: false,
        sourceUrl: recipe.sourceUrl,
        custom: true,
        ...(recipe.imageKey ? { imageKey: recipe.imageKey } : {}),
      });
    },
    async saveInspirations(recipes) {
      await wait();
      const before = new Map(state.savedInspirations.map((saved) => [saved.id, saved.fetched]));
      state.savedInspirations = structuredClone(recipes).map((recipe) => {
        const fetched = before.get(recipe.id);
        return fetched ? { ...recipe, fetched } : recipe;
      });
      emit(["inspirations"]);
      // Like the server: the recipe arrives a little later.
      for (const recipe of recipes) {
        if (!before.get(recipe.id)) void wait().then(() => storeRecipe(recipe.id));
      }
      return structuredClone(recipes);
    },
    async fetchSavedRecipe(id) {
      await wait();
      const saved = storeRecipe(id);
      if (!saved) throw new ApiRequestError(404, "not_found", "Retten er ikke gemt (længere).");
      return structuredClone(saved);
    },

    async offersStatus() {
      await wait();
      return { configured: false, chains: [], callsToday: 0, callLimit: 20, remaining: null, syncing: false, catalog: { syncedAt: null, count: 0, error: null, syncing: false } };
    },

    async offers() {
      await wait();
      return { offers: [], asOf: "" };
    },

    async refreshOffers() {
      await wait();
      throw new ApiRequestError(503, "unavailable", "Demoen henter ikke tilbud.");
    },

    async weeklyPlans() {
      await wait();
      const monday = startOfWeek(new Date());
      const week = isoWeekNumber(monday);
      const photos = INSPIRATION_RECIPES.filter((recipe) => recipe.imageKey);
      const plan = (index: number, sourceName: string, offset: number): WeeklyPlan => ({
        id: `demo-plan-${index}`,
        sourceName,
        title: `Demo: madplan uge ${week}`,
        url: "https://example.com/madplan",
        week,
        weekStart: dateKey(monday),
        dishes: photos.slice(offset, offset + 7).map((recipe, day) => ({ day, recipe: { ...recipe, sourceName } })),
      });
      return {
        week,
        weekStart: dateKey(monday),
        fetchedAt: new Date().toISOString(),
        plans: [plan(1, "Demo-blog", 0), plan(2, "Demo-madside", 7)],
        failures: [{ sourceName: "Demo-køkken", message: `Ingen madplan for uge ${week} endnu.` }],
      };
    },

    async importV1(body) {
      await wait();
      const result = migrateV1(body, { now: new Date().toISOString() });
      if (!result.ok) throw new ApiRequestError(400, "bad_request", result.error);
      const { data } = result;
      state.meals = data.meals;
      state.dishes = data.dishes.length > 0 ? mergeDishes(state.dishes, data.dishes) : state.dishes;
      state.profiles = data.profiles;
      state.fridge = data.fridge;
      state.pantry = data.pantry;
      state.settings = data.settings;
      state.savedInspirations = data.savedInspirations;
      onImported();
      emit(["meals", "dishes", "household", "settings", "inspirations", "shopping"]);
      return {
        warnings: result.warnings,
        counts: {
          meals: Object.keys(data.meals).length,
          dishes: data.dishes.length,
          profiles: data.profiles.length,
        },
      };
    },
    async exportData() {
      await wait();
      const { meals, dishes, profiles, fridge, pantry, settings, savedInspirations } = structuredClone(state);
      return {
        format: "madplan-export",
        version: 2,
        exportedAt: new Date().toISOString(),
        data: { meals, dishes, profiles, fridge, pantry, settings, savedInspirations },
      };
    },
  };
}

function mergeDishes(current: Dish[], incoming: Dish[]): Dish[] {
  const byId = new Map(current.map((dish) => [dish.id, dish]));
  for (const dish of incoming) byId.set(dish.id, dish);
  return [...byId.values()];
}
