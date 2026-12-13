/**
 * HTTP API contract between server/ and web/ (v2).
 *
 * All paths are RELATIVE to the app's base URL (Home Assistant Ingress serves the app under
 * /api/hassio_ingress/<token>/), so the client must resolve them against document.baseURI.
 * JSON in, JSON out. Errors: non-2xx with body ApiError.
 */
import type { PlanReview } from "./plan-review.ts";
import type { ShoppingList } from "./shopping.ts";
import type {
  Dish,
  DraftDay,
  FridgeItem,
  InspirationCuisine,
  InspirationRecipe,
  Meal,
  MealMap,
  MealRating,
  MealSource,
  MealVariant,
  OfferReference,
  Profile,
  Settings,
  GroceryStore,
  RetailOffer,
  SavedInspiration,
} from "./types.ts";

export type ApiError = {
  error: string;
  /** Danish, safe to show to the user. */
  message: string;
};

// GET api/health
export type HealthResponse = { ok: true; version: string };

/** Which optional integrations are usable right now. */
export type Capabilities = {
  /** OpenAI key configured (week planning with web search, discovery, Assist). */
  openai: boolean;
  /** Home Assistant conversation agent reachable via the Supervisor. */
  homeAssistantAgent: boolean;
  /** Prej key configured (retail offers). */
  offers: boolean;
};

// GET api/bootstrap — everything the UI needs; family-scale data, so no paging.
export type BootstrapResponse = {
  revision: number;
  meals: MealMap;
  /** Built-in catalog dishes merged with custom/overridden ones, archived included (filter on archivedAt). */
  dishes: Dish[];
  profiles: Profile[];
  fridge: FridgeItem[];
  pantry: string[];
  settings: Settings;
  savedInspirations: SavedInspiration[];
  capabilities: Capabilities;
  /** True when the database is empty and a v1 import is offered. */
  isEmpty: boolean;
};

// Meals ---------------------------------------------------------------------
// PUT    api/meals/:date        body MealInput        -> Meal
// PATCH  api/meals/:date        body Partial<MealInput> -> Meal   (404 if none)
// DELETE api/meals/:date                              -> 204     (409 if locked)
// POST   api/meals/swap         body SwapMealsInput   -> MealMap (both dates; 409 if either is locked)
// POST   api/meals/:date/suggest body SuggestDayInput -> Meal    (local engine, source "local"; 409 if locked)
export type MealInput = {
  dishId: string;
  locked?: boolean;
  note?: string;
  source?: MealSource;
  reason?: string;
  offer?: OfferReference;
  skipped?: boolean;
  /** null clears the rating (PATCH). */
  rating?: MealRating | null;
  /** null (or []) clears the variants (PATCH). Variants that do not fit the dish are dropped. */
  variants?: MealVariant[] | null;
};
export type SwapMealsInput = { a: string; b: string };
export type SuggestDayInput = { seed: number };

// Dishes --------------------------------------------------------------------
// POST api/dishes                 body DishInput -> Dish (new custom dish; server assigns id)
// PUT  api/dishes/:id             body DishInput -> Dish
// POST api/dishes/:id/archive                    -> Dish (sets archivedAt; meals and history are kept)
// POST api/dishes/:id/restore                    -> Dish
// POST api/dishes/read            body DishReadInput  -> DishPreview (nothing is saved; 422 if no recipe was found)
// POST api/dishes/draft           body DishDraftInput -> DishPreview (AI; nothing is saved; 422 without OpenAI)
// POST api/dishes/images          body DishImagesInput -> DishImagesResult (AI web search; 422 without OpenAI)
export type DishInput = Omit<Dish, "id" | "archivedAt" | "custom">;
/**
 * A recipe to read: a link to a recipe page, pasted text, or photos (data: URLs, at most 3) of e.g.
 * a cookbook page. Text and photos need OpenAI; a link is read by AI only when the page has no
 * structured recipe data.
 */
export type DishReadInput = { url: string } | { text: string } | { images: string[] };
/** Makes a dish from its name, e.g. "Mormors frikadeller". `note` is an optional wish ("med kartoffelmos"). */
export type DishDraftInput = { name: string; note?: string };
/** Photos to choose from for a dish without one, found on recipe pages on the web. */
export type DishImagesInput = { name: string };
/** `imageUrl` is the photo from the recipe data of `sourceUrl`, a page the server fetched itself. */
export type DishImageSuggestion = { imageUrl: string; sourceUrl: string };
export type DishImagesResult = { images: DishImageSuggestion[] };
/**
 * A dish ready for the form, not saved yet. `how` says where it came from: the page's structured data
 * ("structured", then `review` tells what the recipe check corrected), read by AI from a page, text or
 * photo ("read": amounts should be checked), written by AI from the name ("drafted"), or written by
 * AI for the dish it recognised on a photo of the food itself ("recognized").
 * `photo` is the index of the uploaded image that shows the finished dish, for the dish's own picture.
 */
export type DishPreview = {
  dish: DishInput;
  how: "structured" | "read" | "drafted" | "recognized";
  review?: RecipeReview;
  photo?: number;
};
/** The fields Assist may change on an existing dish. */
export type DishChanges = Partial<Pick<Dish, "name" | "ingredients" | "instructions" | "prepMinutes" | "category" | "servings" | "favorite">>;
/** What the recipe check did before an imported dish was saved. */
export type RecipeReview = {
  /** True when the AI check ran; false when it was skipped (no OpenAI key) or failed. */
  checked: boolean;
  /** Short Danish notes on what was corrected, e.g. "400 gr er rettet til 400 g". Empty when nothing changed. */
  changes: string[];
};
/** A saved dish plus the review (discovery import). `review` is not part of the stored dish. */
export type ImportedDish = Dish & { review?: RecipeReview };

// Shopping — ONE current list ("the next shopping trip") ----------------------
// GET    api/shopping?from=&to=  -> ShoppingList   (defaults: from = today, to = last planned day >= today, max 14 days)
// POST   api/shopping/toggle     body { itemId }   -> ShoppingList
// POST   api/shopping/extras     body { label }    -> ShoppingList
// DELETE api/shopping/extras/:itemId               -> ShoppingList
// POST   api/shopping/reset                        -> ShoppingList (new trip: clears checks and extras)
export type ToggleShoppingInput = { itemId: string };
export type AddShoppingExtraInput = { label: string };

// Household collections (small; replaced as a whole) ---------------------------
// PUT api/fridge    body FridgeItem[] -> FridgeItem[]
// PUT api/pantry    body string[]     -> string[]
// PUT api/profiles  body Profile[]    -> Profile[]
// PUT api/settings  body Settings     -> Settings

// Plan drafts — persisted server-side until applied or discarded ----------------
// GET    api/plan-drafts/current                    -> PlanDraftRecord | null
// POST   api/plan-drafts           body PlanRequest -> PlanDraftRecord (status "generating" for ai, "ready" for local)
// PATCH  api/plan-drafts/:id/days/:date body DraftDayPatch -> PlanDraftRecord
// POST   api/plan-drafts/:id/regenerate body { dates?: string[] } -> PlanDraftRecord (unlocked days only)
// POST   api/plan-drafts/:id/apply                  -> { meals: MealMap; addedDishes: Dish[] }
// DELETE api/plan-drafts/:id                        -> 204
export type PlanEngine = "ai" | "local";
export type PlanRequest = {
  engine: PlanEngine;
  /** First day considered (clamped to today). */
  from: string;
  dayCount: number;
  skippedDates: string[];
  newDishCount: number;
  requiredDishIds: string[];
  /** Free-text wish for the whole plan. */
  request: string;
  /** Free-text wish per date. */
  dayRequests: Record<string, string>;
  maxPrepMinutes?: number;
  /** Days with plenty of time: no prep-time limit, and the dish may cost a little more. */
  relaxedDates?: string[];
  budgetDkk?: number;
  /** One-off fridge contents for this plan; not persisted to the fridge. */
  fridgeOverride?: string[];
  seed?: number;
};
export type PlanDraftStatus = "generating" | "ready" | "failed";
export type PlanDraftRecord = {
  id: string;
  createdAt: string;
  status: PlanDraftStatus;
  /** Which engine actually produced the days, so the UI can label it honestly. */
  engine: PlanEngine;
  request: PlanRequest;
  days: DraftDay[];
  review: PlanReview | null;
  /** Danish, when status is "failed". */
  error?: string;
};
export type DraftDayPatch = { locked?: boolean; dishId?: string; variants?: MealVariant[] | null };

// Discovery -------------------------------------------------------------------
// POST api/discover             body DiscoverInput -> { recipes: InspirationRecipe[] }  (503 without OpenAI)
// POST api/discover/import      body { recipe: InspirationRecipe } -> ImportedDish
// PUT  api/inspirations/saved   body InspirationRecipe[] -> InspirationRecipe[]
//   The server then fetches each new recipe in the background ("inspirations" event when it is there).
// POST api/inspirations/saved/recipe body { id } -> SavedInspiration (tries the recipe page again; 404 if not saved)
export type DiscoverInput = { request: string; cuisine: InspirationCuisine | "Alle" };

// Weekly plans from Danish food sites ------------------------------------------------
// GET api/weekly-plans[?refresh=1]  -> WeeklyPlansResponse
//   Current ISO week's published meal plans (and next week's, when already out). Cached on the server.
export type WeeklyPlanDish = {
  /** 0 = Monday … 6 = Sunday. */
  day: number;
  recipe: InspirationRecipe;
};
export type WeeklyPlan = {
  id: string;
  sourceName: string;
  /** The post's own title, e.g. "Vegetarisk madplan uge 46, 2026". */
  title: string;
  url: string;
  /** ISO week number the plan covers. */
  week: number;
  /** Monday of that week (YYYY-MM-DD). */
  weekStart: string;
  dishes: WeeklyPlanDish[];
};
export type WeeklyPlansResponse = {
  week: number;
  weekStart: string;
  /** ISO timestamp of the last successful fetch, or null if nothing has been fetched yet. */
  fetchedAt: string | null;
  plans: WeeklyPlan[];
  /** Sources that could not be read this time (Danish message). */
  failures: { sourceName: string; message: string }[];
};

// Offers (Prej) -----------------------------------------------------------------
// GET  api/offers?chain=        -> OffersResponse   (stored offers; never calls Prej)
// GET  api/offers/status        -> OffersStatus
// POST api/offers/refresh       -> OffersStatus     (409 when today's offers are already in, 429 when the call budget is used)
// Offers are fetched from Prej at most once a day per chain, and never more than OffersStatus.callLimit calls per UTC day.
export type OffersResponse = { offers: RetailOffer[]; asOf: string };
export type OfferChainStatus = {
  chain: GroceryStore;
  /** ISO time of the last complete fetch. */
  syncedAt: string | null;
  /** Prej's data date for that fetch. */
  asOf: string | null;
  count: number;
  /** Danish, when the last attempt failed (the previous offers are kept). */
  error: string | null;
};
/** REMA 1000's own catalog (ordinary prices on the shopping list), fetched about once a week. */
export type CatalogStatus = {
  syncedAt: string | null;
  count: number;
  /** Danish, when the last attempt failed (the previous catalog is kept). */
  error: string | null;
  syncing: boolean;
};
export type OffersStatus = {
  configured: boolean;
  chains: OfferChainStatus[];
  /** Calls Madplan has made to Prej this UTC day, and its own hard limit. */
  callsToday: number;
  callLimit: number;
  /** What Prej last said is left of the key's daily quota (shared with anything else using the key). */
  remaining: number | null;
  syncing: boolean;
  catalog: CatalogStatus;
};

// Assist (chat) -----------------------------------------------------------------
// POST   api/assist                       body AssistRequest -> AssistResponse
//          503 with a Danish message when neither OpenAI nor the Home Assistant agent is available.
// POST   api/assist/proposals/:id/apply                       -> AssistApplyResult (404 if unknown or expired)
//          body AssistApplyRequest (optional): apply only the chosen actions
// DELETE api/assist/proposals/:id                             -> 204 (404 if unknown or expired)
// POST   api/assist/stream                body AssistRequest -> NDJSON lines of AssistStreamEvent
// POST   api/assist/undo/:undoId                              -> AssistUndoResult (404 when gone, 409 when data changed since)
// The assistant only ever PROPOSES typed actions. Nothing changes until the user applies the proposal,
// and every action is validated again at apply time against the then-current data.
export type AssistChatMessage = { role: "user" | "assistant"; content: string };
export type AssistContext = {
  /** Current view: "uge" | "indkob" | "retter" | "opskrift" | "planlaeg" | "indstillinger" | other. */
  view: string;
  /** Focused day (YYYY-MM-DD), when the view has one, e.g. "Spørg Assist" from a day's menu. */
  date?: string;
  /** Monday (YYYY-MM-DD) of the week the person is looking at; a weekday without a date means that week. */
  week?: string;
  /** Focused dish, e.g. the recipe being read. */
  dishId?: string;
};
export type AssistRequest = {
  messages: AssistChatMessage[];
  context: AssistContext;
  /** Home Assistant agent only: echo of the previous response's conversationId, to keep the chat. */
  conversationId?: string;
};
export type AssistEngine = "openai" | "homeassistant";
export type AssistResponse = {
  reply: string;
  /** Which engine really answered, so the UI can label it honestly. */
  engine: AssistEngine;
  /** Only the OpenAI engine can propose changes. */
  proposal?: AssistProposal;
  conversationId?: string;
};

/** Safe, typed operations. `label` is Danish, generated by the server, and shown in the preview. */
export type AssistAction =
  | { type: "setMeal"; date: string; dishId: string; label: string }
  | { type: "removeMeal"; date: string; label: string }
  | { type: "swapMeals"; a: string; b: string; label: string }
  | { type: "lockMeal"; date: string; locked: boolean; label: string }
  | { type: "addShoppingExtra"; item: string; label: string }
  | { type: "addFridgeItem"; name: string; quantity?: string; expiresOn?: string; label: string }
  | { type: "removeFridgeItem"; name: string; label: string }
  | { type: "removeShoppingExtra"; item: string; label: string }
  | { type: "setMealNote"; date: string; note: string; label: string }
  | { type: "skipMeal"; date: string; skipped: boolean; label: string }
  | { type: "rateMeal"; date: string; rating: MealRating | null; label: string }
  | { type: "addGlobalExclusion"; term: string; label: string }
  | {
      type: "updateProfile";
      profileId: string;
      /** exclusions are hard (never planned); preferences and dislikes are soft. */
      field: ProfileTermField;
      term: string;
      /** True removes the term instead of adding it. */
      remove: boolean;
      label: string;
    }
  | {
      type: "setMealVariant";
      date: string;
      profileId: string;
      /** The dish's ingredient that is swapped (ignored when removing). */
      replaces: string;
      /** One of the profile's safe foods (ignored when removing). */
      with: string;
      /** True removes this person's swap from the day. */
      remove: boolean;
      label: string;
    }
  | { type: "createDish"; dish: DishInput; label: string }
  /** The photo was found by the server on `sourceUrl` (a public recipe page), never invented by the model. */
  | { type: "setDishImage"; dishId: string; imageUrl: string; sourceUrl?: string; label: string }
  /** Only the given fields change; the rest of the dish stays as it is. */
  | { type: "updateDish"; dishId: string; changes: DishChanges; label: string }
  | { type: "archiveDish"; dishId: string; archived: boolean; label: string }
  /** Removes every unlocked meal from `from` through `to`. */
  | { type: "clearMeals"; from: string; to: string; label: string }
  /** Copies `dayCount` days of meals starting at `sourceFrom` onto the days starting at `targetFrom`. */
  | { type: "copyMeals"; sourceFrom: string; targetFrom: string; dayCount: number; label: string }
  /** Moves the meals from `from` through `to` by `days` (negative is earlier). */
  | { type: "moveMeals"; from: string; to: string; days: number; label: string }
  /** `items` are worked out by the server from the dish (and what is at home, when onlyMissing). */
  | { type: "addDishToShopping"; dishId: string; items: string[]; label: string }
  | { type: "checkShoppingItems"; itemIds: string[]; checked: boolean; label: string }
  | { type: "resetShopping"; label: string }
  | { type: "addPantryItem"; name: string; label: string }
  | { type: "removePantryItem"; name: string; label: string }
  | { type: "setPreferredStores"; stores: GroceryStore[]; label: string }
  | { type: "setServings"; servings: number | null; label: string }
  | { type: "watchOffer"; name: string; remove: boolean; label: string }
  | { type: "addProfile"; name: string; portions?: number; label: string }
  | { type: "removeProfile"; profileId: string; label: string }
  | { type: "setProfileActive"; profileId: string; active: boolean; label: string }
  | { type: "setProfilePortions"; profileId: string; portions: number | null; label: string }
  | { type: "startPlanDraft"; request: PlanRequest; label: string };
export type AssistActionType = AssistAction["type"];
export type ProfileTermField = "preferences" | "dislikes" | "exclusions" | "safeFoods";

export type AssistProposal = {
  id: string;
  /** Danish one-liner describing the whole proposal. */
  summary: string;
  actions: AssistAction[];
  /** ISO timestamp; applying after this is refused. */
  expiresAt: string;
};
export type AssistActionResult = { label: string; ok: boolean; message?: string };
export type AssistApplyRequest = {
  /** Indexes into proposal.actions to run; omitted runs them all. */
  only?: number[];
};
export type AssistApplyResult = {
  applied: number;
  /** One per proposal action, in order; skipped ones say so. */
  results: AssistActionResult[];
  /** Present when the change can be undone (for a short while, and only if nothing else changed). */
  undoId?: string;
};
export type AssistUndoResult = { undone: true };
/** Streamed Assist answer: reply text as it is written, then the final response (which wins). */
export type AssistStreamEvent =
  | { type: "delta"; text: string }
  | { type: "done"; response: AssistResponse }
  | { type: "error"; status: number; message: string };

// Import / export ---------------------------------------------------------------
// POST api/import/v1   body unknown (a v1 MealPlanState JSON) -> ImportResult  (409 unless database is empty)
// GET  api/export      -> ExportFile (download)
export type ImportResult = {
  warnings: string[];
  counts: { meals: number; dishes: number; profiles: number };
};
export type ExportFile = {
  format: "madplan-export";
  version: 2;
  exportedAt: string;
  data: Omit<BootstrapResponse, "revision" | "capabilities" | "isEmpty">;
};

// Live updates ------------------------------------------------------------------
// GET api/events  (text/event-stream)  event "change", data ChangeEvent; a comment ping every 25 s.
export type ChangeTopic =
  | "meals"
  | "dishes"
  | "shopping"
  | "household"
  | "settings"
  | "drafts"
  | "inspirations"
  | "offers";
export type ChangeEvent = { revision: number; topics: ChangeTopic[] };

// The API client both sides agree on (web implements it over fetch, and a fake in memory).
export type ShoppingQuery = { from?: string; to?: string };
