/**
 * REMA 1000's product catalog (the API behind shop.rema1000.dk; no key). Used for ordinary prices on the
 * shopping list, not offers. The whole catalog is ~40 pages; it is fetched about once a week, one page
 * at a time with a pause, since the prices carry their own dates (see docs/plans/rema-normalpriser.md).
 */
import type { CatalogPrice, CatalogProduct } from "@madplan/domain";

const BASE = "https://api.digital.rema1000.dk/api/v3/products";
export const CATALOG_PAGE_SIZE = 100;
/** Guards against a runaway loop; the catalog had 39 pages in December 2026. */
export const CATALOG_MAX_PAGES = 80;
const PAUSE_MS = 300;

export class CatalogError extends Error {}

type RawPrice = { price?: unknown; is_campaign?: unknown; starting_at?: unknown; ending_at?: unknown };
type RawProduct = {
  id?: unknown;
  name?: unknown;
  underline?: unknown;
  prices?: unknown;
  is_weight_item?: unknown;
  is_self_scale_item?: unknown;
};

const num = (value: string): number => Number(value.replace(",", "."));

/** "500 GR." -> 500 g, "1.5 LTR." -> 1500 ml, "4 X 125 GR." -> 500 g, "6 STK." -> 6; anything else -> null. */
export function parsePack(size: string): CatalogProduct["pack"] {
  const text = size.toUpperCase().trim();
  const match = /^(?:(\d+)\s*X\s*)?(\d+(?:[.,]\d+)?)\s*(GR|KG|ML|CL|DL|LTR|STK)\b/u.exec(text);
  if (!match) return null;
  const amount = num(match[2] ?? "") * (match[1] ? Number(match[1]) : 1);
  if (!Number.isFinite(amount) || amount <= 0) return null;
  switch (match[3]) {
    case "GR":
      return { amount, unit: "g" };
    case "KG":
      return { amount: Math.round(amount * 1000), unit: "g" };
    case "ML":
      return { amount, unit: "ml" };
    case "CL":
      return { amount: amount * 10, unit: "ml" };
    case "DL":
      return { amount: amount * 100, unit: "ml" };
    case "LTR":
      return { amount: Math.round(amount * 1000), unit: "ml" };
    default:
      return { amount, unit: "count" };
  }
}

/** The Danish day of "2026-12-13T00:00:00+00:00" (REMA writes its days as midnight UTC). */
const day = (value: unknown): string | null =>
  typeof value === "string" && /^\d{4}-\d{2}-\d{2}/u.test(value) ? value.slice(0, 10) : null;

function toPrice(raw: RawPrice): CatalogPrice | null {
  const from = day(raw.starting_at);
  const until = day(raw.ending_at);
  if (typeof raw.price !== "number" || !Number.isFinite(raw.price) || raw.price <= 0 || !from || !until || until < from) return null;
  return { priceOre: Math.round(raw.price * 100), from, until, campaign: raw.is_campaign === true };
}

/**
 * One product, or null when it cannot price an ingredient: no name or price, sold by weight at the
 * counter, or a loose "vej selv" piece (its tiny pack would make a whole bag look cheap).
 */
export function toCatalogProduct(raw: RawProduct): CatalogProduct | null {
  if (typeof raw.id !== "number" || !Number.isInteger(raw.id)) return null;
  const name = typeof raw.name === "string" ? raw.name.trim().slice(0, 200) : "";
  if (!name || raw.is_weight_item === true || raw.is_self_scale_item === true) return null;
  const underline = typeof raw.underline === "string" ? raw.underline : "";
  if (/vej\s*selv/iu.test(underline)) return null;
  const prices = (Array.isArray(raw.prices) ? (raw.prices as RawPrice[]) : []).flatMap((price) => {
    const parsed = toPrice(price);
    return parsed ? [parsed] : [];
  });
  if (prices.length === 0) return null;
  const size = (underline.split(" / ")[0] ?? "").trim().slice(0, 60);
  return { id: raw.id, name, size, pack: parsePack(size), prices };
}

const wait = (ms: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms));

async function fetchPage(fetcher: typeof fetch, page: number): Promise<{ products: CatalogProduct[]; lastPage: number }> {
  let response: Response;
  try {
    response = await fetcher(`${BASE}?per_page=${CATALOG_PAGE_SIZE}&page=${page}`, {
      headers: { accept: "application/json" },
      signal: AbortSignal.timeout(20_000),
    });
  } catch {
    throw new CatalogError("Kunne ikke kontakte REMA 1000.");
  }
  if (!response.ok) throw new CatalogError(`REMA 1000 svarede med en fejl (HTTP ${response.status}).`);
  const body = (await response.json().catch(() => null)) as { data?: unknown; meta?: { pagination?: { last_page?: unknown } } } | null;
  if (!body || !Array.isArray(body.data)) throw new CatalogError("REMA 1000 sendte et svar, Madplan ikke kan læse.");
  const lastPage = body.meta?.pagination?.last_page;
  return {
    products: (body.data as RawProduct[]).flatMap((raw) => {
      const product = toCatalogProduct(raw);
      return product ? [product] : [];
    }),
    lastPage: typeof lastPage === "number" && Number.isInteger(lastPage) ? lastPage : page,
  };
}

/** Every page, one at a time. Throws CatalogError; the caller keeps the old catalog then. */
export async function fetchRemaCatalog(fetcher: typeof fetch, pauseMs = PAUSE_MS): Promise<CatalogProduct[]> {
  const products: CatalogProduct[] = [];
  for (let page = 1; page <= CATALOG_MAX_PAGES; page += 1) {
    if (page > 1 && pauseMs > 0) await wait(pauseMs);
    const result = await fetchPage(fetcher, page);
    products.push(...result.products);
    if (page >= result.lastPage) return products;
  }
  console.warn(`REMA 1000: kataloget har over ${CATALOG_MAX_PAGES} sider; resten springes over.`);
  return products;
}
