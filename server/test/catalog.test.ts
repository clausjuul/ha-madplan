import { describe, expect, it } from "vitest";
import type { OffersStatus, ShoppingList } from "@madplan/domain";
import { CATALOG_MAX_AGE_MS, catalogSyncFor, createCatalogSync, getCatalog } from "../src/offers/catalog.ts";
import { parsePack, toCatalogProduct } from "../src/offers/rema-catalog.ts";
import { NOW, setup } from "./helpers.ts";

/** A product as REMA 1000's API sends it (trimmed to the fields Madplan reads). */
const raw = (id: number, name: string, underline: string, price: number, extra: Record<string, unknown> = {}) => ({
  id,
  name,
  underline,
  is_weight_item: false,
  is_self_scale_item: false,
  prices: [
    {
      price,
      is_campaign: false,
      is_advertised: false,
      starting_at: "2026-01-01T00:00:00+00:00",
      ending_at: "2099-12-31T00:00:00+00:00",
      compare_unit: "kg",
      compare_unit_price: 0,
    },
  ],
  ...extra,
});

const PAGES = [
  [
    raw(1, "HAKKEDE TOMATER", "400 GR. / REMA 1000", 6.37),
    raw(2, "LØG", "1 KG. / DANMARK KL. 1", 12),
    raw(3, "LØGPULVER", "60 GR. / SANTA MARIA", 11),
  ],
  [
    raw(4, "GULERØDDER", "1 KG. / DANMARK KL. 1", 6),
    raw(5, "ØKO. GULERØDDER", '0.08 KG. / " VEJ SELV " DANMARK KL. 1', 1.13),
  ],
];

type Reply = { status?: number; body?: unknown };

/** Fake REMA 1000 API: PAGES served one per page, or a scripted reply. */
function fakeRema(reply?: (page: number) => Reply | undefined) {
  const calls: URL[] = [];
  const impl = (async (input: string) => {
    const url = new URL(input);
    calls.push(url);
    const page = Number(url.searchParams.get("page"));
    const scripted = reply?.(page);
    if (scripted) return new Response(JSON.stringify(scripted.body ?? {}), { status: scripted.status ?? 200 });
    const body = { data: PAGES[page - 1] ?? [], meta: { pagination: { current_page: page, last_page: PAGES.length, per_page: 100, total: 5 } } };
    return new Response(JSON.stringify(body), { status: 200, headers: { "content-type": "application/json" } });
  }) as unknown as typeof fetch;
  return { impl, calls };
}

describe("REMA 1000's catalog: reading the products", () => {
  it("reads pack sizes the way REMA writes them", () => {
    expect(parsePack("500 GR.")).toEqual({ amount: 500, unit: "g" });
    expect(parsePack("1.5 KG.")).toEqual({ amount: 1500, unit: "g" });
    expect(parsePack("0.25 LTR.")).toEqual({ amount: 250, unit: "ml" });
    expect(parsePack("33 CL.")).toEqual({ amount: 330, unit: "ml" });
    expect(parsePack("4 X 125 GR.")).toEqual({ amount: 500, unit: "g" });
    expect(parsePack("6 STK.")).toEqual({ amount: 6, unit: "count" });
    expect(parsePack("1 PAR")).toBeNull();
    expect(parsePack("")).toBeNull();
  });

  it("keeps dated prices and drops what cannot price an ingredient", () => {
    const product = toCatalogProduct(
      raw(10, "ANDEFOND", "180 ML. / REMA 1000", 21.1, {
        prices: [
          { price: 12, is_campaign: true, starting_at: "2026-12-13T00:00:00+00:00", ending_at: "2026-12-19T00:00:00+00:00" },
          { price: 21.1, is_campaign: false, starting_at: "2026-12-20T00:00:00+00:00", ending_at: "2027-03-13T00:00:00+00:00" },
        ],
      }),
    );
    expect(product).toEqual({
      id: 10,
      name: "ANDEFOND",
      size: "180 ML.",
      pack: { amount: 180, unit: "ml" },
      prices: [
        { priceOre: 1200, from: "2026-12-13", until: "2026-12-19", campaign: true },
        { priceOre: 2110, from: "2026-12-20", until: "2027-03-13", campaign: false },
      ],
    });
    expect(toCatalogProduct(raw(11, "", "1 KG.", 5))).toBeNull();
    expect(toCatalogProduct(raw(12, "LAKS", "1 KG.", 5, { is_weight_item: true }))).toBeNull();
    expect(toCatalogProduct(raw(13, "KARTOFLER", '0.07 KG. / " VEJ SELV" DANMARK', 0.63))).toBeNull();
    expect(toCatalogProduct(raw(14, "LØG", "1 KG.", 12, { prices: [] }))).toBeNull();
  });
});

describe("REMA 1000's catalog: fetching", () => {
  it("fetches every page once, then not again for a week", async () => {
    const rema = fakeRema();
    const { deps, json } = setup({ fetch: rema.impl });
    const status = await createCatalogSync(deps, 0).run();
    expect(rema.calls.map((url) => url.searchParams.get("page"))).toEqual(["1", "2"]);
    expect(rema.calls[0]?.hostname).toBe("api.digital.rema1000.dk");
    expect(status).toMatchObject({ count: 4, error: null, syncedAt: NOW.toISOString() });
    expect(getCatalog(deps.repo.db).map((product) => product.name)).toEqual(["HAKKEDE TOMATER", "LØG", "LØGPULVER", "GULERØDDER"]);

    await createCatalogSync(deps, 0).run();
    expect(rema.calls).toHaveLength(2);
    const later = setup({ fetch: rema.impl, repo: deps.repo, now: new Date(NOW.getTime() + CATALOG_MAX_AGE_MS) });
    await createCatalogSync(later.deps, 0).run();
    expect(rema.calls).toHaveLength(4);

    const offers = await json<OffersStatus>("GET", "offers/status");
    expect(offers.catalog).toMatchObject({ count: 4, error: null, syncing: false });
  });

  it("keeps last week's catalog when a fetch fails, and tries again the next day", async () => {
    const good = fakeRema();
    const { deps } = setup({ fetch: good.impl });
    await createCatalogSync(deps, 0).run();

    const nextWeek = new Date(NOW.getTime() + CATALOG_MAX_AGE_MS);
    const failing = fakeRema((page) => (page === 2 ? { status: 503 } : undefined));
    const week = setup({ fetch: failing.impl, repo: deps.repo, now: nextWeek });
    const status = await createCatalogSync(week.deps, 0).run();
    expect(status).toMatchObject({ count: 4, error: "REMA 1000 svarede med en fejl (HTTP 503).", syncedAt: NOW.toISOString() });
    expect(getCatalog(deps.repo.db)).toHaveLength(4);

    await createCatalogSync(week.deps, 0).run();
    expect(failing.calls).toHaveLength(2);
    const nextDay = setup({ fetch: good.impl, repo: deps.repo, now: new Date(nextWeek.getTime() + 24 * 60 * 60 * 1000) });
    expect(await createCatalogSync(nextDay.deps, 0).run()).toMatchObject({ error: null, count: 4 });
  });

  it("does not start a timer when switched off", () => {
    const rema = fakeRema();
    const { deps } = setup({ fetch: rema.impl, env: { MADPLAN_REMA_CATALOG: "0" } });
    expect(deps.config.remaCatalog).toBe(false);
    const sync = catalogSyncFor(deps);
    sync.start();
    sync.stop();
    expect(rema.calls).toHaveLength(0);
  });
});

describe("REMA 1000's prices in the shopping list", () => {
  it("prices items found in the catalog and keeps the estimate for the rest", async () => {
    const { deps, json } = setup({ fetch: fakeRema().impl });
    await json("PUT", "meals/2026-11-10", { dishId: "pasta-bolognese" });
    const before = await json<ShoppingList>("GET", "shopping");
    await createCatalogSync(deps, 0).run();
    const list = await json<ShoppingList>("GET", "shopping");
    const item = (label: string) => list.items.find((entry) => entry.label === label);
    expect(item("hakkede tomater")).toMatchObject({ estimatedPrice: 12.74, priceLabel: "ca. 13 kr.", priceIsOffer: false });
    expect(item("løg")?.estimatedPrice).toBe(12);
    expect(item("gulerødder")?.estimatedPrice).toBe(6);
    const meat = (entries: ShoppingList["items"]) => entries.find((entry) => /oksekød/u.test(entry.label))?.estimatedPrice;
    expect(meat(list.items)).toBe(meat(before.items));
  });
});
