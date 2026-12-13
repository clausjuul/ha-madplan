import { normalizeItem } from "./ingredients.ts";
import type { IngredientUnit, ShoppingCategory } from "./ingredients.ts";
import { catalogMatch, ingredientTokens } from "./offers.ts";
import type { CatalogProduct } from "./types.ts";

type PriceReference = {
  matches: RegExp;
  price: number;
  packageAmount?: number;
  unit?: IngredientUnit;
};

/** Rough Danish supermarket reference prices (kr. per package). Estimates only, never shown as verified prices. */
const PRICE_REFERENCES: readonly PriceReference[] = [
  { matches: /hakket oksekød|oksekød/u, price: 45, packageAmount: 500, unit: "g" },
  { matches: /kylling/u, price: 55, packageAmount: 1000, unit: "g" },
  { matches: /svinekød|mørbrad|flæsk/u, price: 42, packageAmount: 500, unit: "g" },
  { matches: /bacon/u, price: 20, packageAmount: 200, unit: "g" },
  { matches: /laks/u, price: 55, packageAmount: 400, unit: "g" },
  { matches: /fiskefrikad/u, price: 28, packageAmount: 4, unit: "count" },
  { matches: /kebab/u, price: 38, packageAmount: 400, unit: "g" },
  { matches: /pølse/u, price: 30, packageAmount: 8, unit: "count" },
  { matches: /parmesan/u, price: 28, packageAmount: 150, unit: "g" },
  { matches: /mozzarella|cheddar|feta|\bost\b/u, price: 28, packageAmount: 300, unit: "g" },
  { matches: /creme fraiche|fløde/u, price: 18, packageAmount: 500, unit: "ml" },
  { matches: /mælk/u, price: 14, packageAmount: 1000, unit: "ml" },
  { matches: /smør/u, price: 24, packageAmount: 200, unit: "g" },
  { matches: /\bæg\b/u, price: 28, packageAmount: 10, unit: "count" },
  { matches: /hakkede tomater/u, price: 10, packageAmount: 1, unit: "can" },
  { matches: /kidneybønner|majs/u, price: 11, packageAmount: 1, unit: "can" },
  { matches: /kokosmælk/u, price: 16, packageAmount: 1, unit: "can" },
  { matches: /lasagneplad/u, price: 18, packageAmount: 500, unit: "g" },
  { matches: /pasta|spaghetti|nudler/u, price: 15, packageAmount: 500, unit: "g" },
  { matches: /\bris\b/u, price: 20, packageAmount: 1000, unit: "g" },
  { matches: /tortilla|tacoskal/u, price: 18, packageAmount: 8, unit: "count" },
  { matches: /pitabrød|burgerbolle|hotdogbrød/u, price: 18, packageAmount: 6, unit: "count" },
  { matches: /rugbrød/u, price: 22 },
  { matches: /kartoff/u, price: 22, packageAmount: 2000, unit: "g" },
  { matches: /guler/u, price: 14, packageAmount: 1000, unit: "g" },
  { matches: /tomat/u, price: 20, packageAmount: 6, unit: "count" },
  { matches: /løg/u, price: 12, packageAmount: 1000, unit: "g" },
  { matches: /broccoli|blomkål/u, price: 17, packageAmount: 1, unit: "count" },
  { matches: /peberfrugt/u, price: 22, packageAmount: 3, unit: "count" },
  { matches: /salat/u, price: 16, packageAmount: 1, unit: "count" },
  { matches: /agurk/u, price: 12, packageAmount: 1, unit: "count" },
  { matches: /champignon/u, price: 18, packageAmount: 250, unit: "g" },
  { matches: /citron|lime/u, price: 5, packageAmount: 1, unit: "count" },
  { matches: /porre/u, price: 15, packageAmount: 3, unit: "count" },
  { matches: /persille|basilikum/u, price: 13, packageAmount: 1, unit: "pot" },
  { matches: /karry|paprika|krydderi/u, price: 16 },
  { matches: /tomatsauce|pesto|dressing|remoulade|ketchup|sennep/u, price: 18 },
  { matches: /brun sovs|bouillon/u, price: 12 },
];

const CATEGORY_FALLBACK_PRICES: Record<ShoppingCategory, number> = {
  "Frugt og grønt": 15,
  "Kød og fisk": 40,
  Køl: 22,
  Brød: 20,
  Frost: 30,
  Kolonial: 18,
  Andet: 20,
};

type PricedItem = {
  label: string;
  category: ShoppingCategory;
  amount?: number;
  unit?: IngredientUnit;
};

/** Estimated price in kr. for the amount needed; packages are rounded up when the unit is known. */
export function estimateItemPrice(item: PricedItem): number {
  const normalized = normalizeItem(item.label);
  const reference = PRICE_REFERENCES.find(({ matches }) => matches.test(normalized));
  if (
    reference?.packageAmount &&
    reference.unit === item.unit &&
    item.amount !== undefined
  ) {
    return Math.max(1, Math.ceil(item.amount / reference.packageAmount)) * reference.price;
  }
  return reference?.price ?? CATEGORY_FALLBACK_PRICES[item.category];
}

// Catalog prices --------------------------------------------------------------------------------

/** Any extra word can make it another product ("INDBAGT LAKS", "KYLLING TERN", "MÆLK MED HASSELNØD"), so only
 * the plain name counts (filler such as "ØKO." or "SKIVER" aside). A miss falls back to the reference table. */
const MAX_EXTRA_WORDS = 0;

/** The shelf price on `asOf` in øre (the lowest, if a campaign and a normal price overlap). */
export function catalogPriceOn(product: CatalogProduct, asOf: string): number | undefined {
  const running = product.prices.filter((price) => price.from <= asOf && asOf <= price.until && price.priceOre > 0);
  return running.length ? Math.min(...running.map((price) => price.priceOre)) : undefined;
}

// Products are looked up by the first three letters of their words; built once per catalog.
const LETTERS = /[^a-zæøåäöüé]+/u;
const indexes = new WeakMap<readonly CatalogProduct[], Map<string, CatalogProduct[]>>();
function indexOf(products: readonly CatalogProduct[]): Map<string, CatalogProduct[]> {
  let index = indexes.get(products);
  if (!index) {
    index = new Map();
    for (const product of products) {
      const keys = new Set(normalizeItem(product.name).split(LETTERS).filter((word) => word.length >= 3).map((word) => word.slice(0, 3)));
      for (const key of keys) {
        const list = index.get(key);
        if (list) list.push(product);
        else index.set(key, [product]);
      }
    }
    indexes.set(products, index);
  }
  return index;
}

export type CatalogEstimate = { product: CatalogProduct; packages: number; price: number };

/** Units that are one package each ("2 dåser" = two cans, whatever the can holds). */
const PACKAGE_UNITS: ReadonlySet<IngredientUnit> = new Set(["can", "glass", "package", "bottle"]);

/** Whole packages of `pack` for the amount needed; one when the amount cannot be compared. */
function packagesFor(item: PricedItem, pack: CatalogProduct["pack"]): number {
  if (item.amount === undefined || !(item.amount > 0)) return 1;
  if (item.unit && PACKAGE_UNITS.has(item.unit)) return Math.ceil(item.amount - 1e-9);
  return pack && pack.unit === item.unit ? Math.max(1, Math.ceil(item.amount / pack.amount - 1e-9)) : 1;
}

/**
 * What the item costs in the catalog on `asOf`: the cheapest product with exactly the item's name, in
 * whole packages for the amount needed. Undefined when nothing fits (the reference table is used then).
 */
export function catalogPrice(item: PricedItem, products: readonly CatalogProduct[], asOf: string): CatalogEstimate | undefined {
  const tokens = ingredientTokens(item.label);
  const [first] = tokens;
  if (!first || products.length === 0) return undefined;
  let best: CatalogEstimate | undefined;
  for (const product of indexOf(products).get(first.slice(0, 3)) ?? []) {
    const extra = catalogMatch(tokens, product);
    if (extra === null || extra > MAX_EXTRA_WORDS) continue;
    const priceOre = catalogPriceOn(product, asOf);
    if (priceOre === undefined) continue;
    const packages = packagesFor(item, product.pack);
    const price = (packages * priceOre) / 100;
    if (!best || price < best.price) best = { product, packages, price };
  }
  return best;
}

/** Reads "2 for 30", "12,95 kr." or a bare number from an offer price label. With "12,95 kr. · 3 for 30,00 kr."
 * the price for one (before the dot) is used; the multi-buy stays in the label. */
export function parseOfferPrice(value: string): number | undefined {
  const normalized = (value.split("·")[0] ?? "").toLocaleLowerCase("da-DK").replace(",", ".");
  const forPrice = /\b\d+\s*(?:stk\.?\s*)?for\s*(\d+(?:\.\d+)?)/u.exec(normalized);
  const currencyPrice = /(\d+(?:\.\d+)?)\s*(?:kr\.?|,-)/u.exec(normalized);
  const match = forPrice ?? currencyPrice ?? /(\d+(?:\.\d+)?)/u.exec(normalized);
  if (!match) return undefined;
  const amount = Number(match[1]);
  return Number.isFinite(amount) ? amount : undefined;
}

export function formatPrice(value: number): string {
  return `${new Intl.NumberFormat("da-DK", { maximumFractionDigits: 0 }).format(value)} kr.`;
}
