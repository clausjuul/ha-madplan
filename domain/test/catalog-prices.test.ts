import { describe, expect, it } from "vitest";
import { catalogPrice, catalogPriceOn } from "../src/pricing.ts";
import { createShoppingList } from "../src/shopping.ts";
import type { CatalogProduct } from "../src/types.ts";
import { dish, meal } from "./fixtures.ts";

const ALWAYS = { from: "2025-01-01", until: "2099-12-31", campaign: false };

let nextId = 1;
const product = (name: string, size: string, pack: CatalogProduct["pack"], priceKr: number, extra: Partial<CatalogProduct> = {}): CatalogProduct => ({
  id: nextId++,
  name,
  size,
  pack,
  prices: [{ ...ALWAYS, priceOre: Math.round(priceKr * 100) }],
  ...extra,
});

// Real names and prices from REMA 1000's catalog, December 2026.
const CATALOG: CatalogProduct[] = [
  product("LØGPULVER", "60 GR.", { amount: 60, unit: "g" }, 11),
  product("LØG", "1 KG.", { amount: 1000, unit: "g" }, 12),
  product("RISTEDE LØG", "100 GR.", { amount: 100, unit: "g" }, 7.09),
  product("HVIDLØGSDRESSING", "410 GR.", { amount: 410, unit: "g" }, 13.95),
  product("MÆLKESNITTE", "28 GR.", { amount: 28, unit: "g" }, 2.39),
  product("KONDENSERET MÆLK", "397 GR.", { amount: 397, unit: "g" }, 16.95),
  product("GULERØDDER", "1 KG.", { amount: 1000, unit: "g" }, 12),
  product("ÆRTER & GULERØDDER", "600 GR.", { amount: 600, unit: "g" }, 12.95),
  product("PEBERFRUGTER", "3 STK.", { amount: 3, unit: "count" }, 20),
  product("FYLDTE PEBERFRUGTER", "130 GR.", { amount: 130, unit: "g" }, 20.08),
  product("HAKKEDE TOMATER", "400 GR.", { amount: 400, unit: "g" }, 6.91),
  product("HAKKEDE TOMATER", "400 GR.", { amount: 400, unit: "g" }, 6.37),
  product("KOKOSMÆLK", "400 ML.", { amount: 400, unit: "ml" }, 8.95),
  product("PISKEFLØDE 36%", "0.5 LTR.", { amount: 500, unit: "ml" }, 14.95),
  product("PISKEFLØDE 36%", "0.25 LTR.", { amount: 250, unit: "ml" }, 12.95),
  product("ANDEFOND", "180 ML.", { amount: 180, unit: "ml" }, 21.1, {
    prices: [
      { priceOre: 1200, from: "2026-12-13", until: "2026-12-19", campaign: true },
      { priceOre: 2110, from: "2026-12-20", until: "2027-03-13", campaign: false },
    ],
  }),
];

const price = (label: string, amount?: number, unit?: "g" | "ml" | "count", asOf = "2026-12-14") =>
  catalogPrice({ label, category: "Andet", ...(amount !== undefined ? { amount } : {}), ...(unit ? { unit } : {}) }, CATALOG, asOf);

describe("ordinary prices from a shop's catalog", () => {
  it("finds the plain product, never one whose name only starts with the word", () => {
    expect(price("løg")?.product.name).toBe("LØG");
    expect(price("mælk")).toBeUndefined();
    expect(price("peberfrugt")?.product.name).not.toBe("FYLDTE PEBERFRUGTER");
    expect(price("gulerødder")?.product.name).toBe("GULERØDDER");
    expect(price("peberfrugt")?.product.name).toBe("PEBERFRUGTER");
  });

  it("buys whole packages of the cheapest match for the amount needed", () => {
    expect(price("hakkede tomater", 800, "g")).toMatchObject({ packages: 2, price: 12.74 });
    expect(price("piskefløde", 250, "ml")).toMatchObject({ packages: 1, price: 12.95 });
    expect(price("piskefløde", 600, "ml")).toMatchObject({ packages: 2, price: 29.9 });
    expect(catalogPrice({ label: "hakkede tomater", category: "Kolonial", amount: 2, unit: "can" }, CATALOG, "2026-12-14")).toMatchObject({ packages: 2, price: 12.74 });
    // Units that cannot be compared: one package.
    expect(price("løg", 2, "count")).toMatchObject({ packages: 1, price: 12 });
  });

  it("uses the price that runs on the day: the campaign this week, the normal price after", () => {
    expect(price("andefond", 180, "ml", "2026-12-14")?.price).toBe(12);
    expect(price("andefond", 180, "ml", "2026-12-20")?.price).toBe(21.1);
    expect(catalogPriceOn(CATALOG.at(-1)!, "2027-04-01")).toBeUndefined();
  });

  it("prices the shopping list from the catalog and falls back to the reference table", () => {
    const input = {
      listId: "current",
      from: "2026-12-14",
      to: "2026-12-14",
      meals: { "2026-12-14": meal("suppe") },
      dishes: [dish({ id: "suppe", name: "Suppe", ingredients: ["800 g hakkede tomater", "400 ml kokosmælk", "2 æg"] })],
      fridge: [],
      pantry: [],
    };
    const without = createShoppingList(input);
    const withCatalog = createShoppingList({ ...input, catalog: CATALOG });
    const priceOf = (list: typeof without, label: string) => list.items.find((item) => item.label === label)?.estimatedPrice;
    expect(priceOf(withCatalog, "hakkede tomater")).toBe(12.74);
    expect(priceOf(withCatalog, "kokosmælk")).toBe(8.95);
    expect(priceOf(withCatalog, "æg")).toBe(priceOf(without, "æg"));
    expect(withCatalog.items.find((item) => item.label === "kokosmælk")?.priceLabel).toBe("ca. 9 kr.");
  });
});
