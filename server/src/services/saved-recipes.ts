/**
 * The full recipe of every dish saved for later. It is fetched in the background when the dish is saved,
 * so it can be read (and added to the dishes) without the original page. One attempt per page: a failure
 * is stored with its reason, and the family can ask for a new attempt.
 */
import type { FetchedRecipe } from "@madplan/domain";
import type { Deps } from "../deps.ts";
import { HttpError } from "../errors.ts";
import type { Repo } from "../repo.ts";
import { getFetchedRecipe, getSavedInspirations, putFetchedRecipe } from "../store-household.ts";
import { recipeFromUrl } from "./dish-reading.ts";

type RecipeDeps = Pick<Deps, "repo" | "openai" | "config" | "fetch" | "now">;

const TIMEOUT_MS = 90_000;
const running = new WeakMap<Repo, Map<string, Promise<void>>>();

async function attempt(deps: RecipeDeps, url: string): Promise<FetchedRecipe> {
  try {
    const { recipe, how, review } = await recipeFromUrl(deps, url, { review: true, signal: AbortSignal.timeout(TIMEOUT_MS) });
    return { ok: true, recipe, how: how === "structured" ? "structured" : "read", checked: review?.checked ?? false };
  } catch (error) {
    if (!(error instanceof HttpError)) console.error("Opskriften kunne ikke hentes", error);
    return { ok: false, message: error instanceof HttpError ? error.message : "Opskriften kunne ikke hentes. Prøv igen." };
  }
}

async function fetchAndStore(deps: RecipeDeps, url: string): Promise<void> {
  const fetched = await attempt(deps, url);
  const { db } = deps.repo;
  // The dish may have been removed again meanwhile.
  if (!getSavedInspirations(db).some((saved) => saved.sourceUrl === url)) return;
  // A failed new attempt never replaces a recipe we already have.
  if (!fetched.ok && getFetchedRecipe(db, url)?.ok) return;
  deps.repo.mutate(["inspirations"], () => putFetchedRecipe(db, url, fetched, deps.now().toISOString()));
}

/** Fetches one recipe; a second call for the same page waits for the first. */
export function fetchSavedRecipe(deps: RecipeDeps, url: string): Promise<void> {
  const active = running.get(deps.repo) ?? new Map<string, Promise<void>>();
  running.set(deps.repo, active);
  const current = active.get(url);
  if (current) return current;
  const work = fetchAndStore(deps, url).finally(() => active.delete(url));
  active.set(url, work);
  return work;
}

/** Fetches, one at a time, the recipes that have not been tried yet. */
export async function fetchMissingRecipes(deps: RecipeDeps): Promise<void> {
  for (const { sourceUrl } of getSavedInspirations(deps.repo.db)) {
    if (!getFetchedRecipe(deps.repo.db, sourceUrl)) await fetchSavedRecipe(deps, sourceUrl);
  }
}
