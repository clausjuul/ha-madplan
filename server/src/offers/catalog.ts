/**
 * The stored REMA 1000 catalog and its weekly fetch. Reads never call REMA; a failed fetch keeps the
 * previous catalog and is retried the next day.
 */
import type { DatabaseSync } from "node:sqlite";
import type { CatalogProduct, CatalogStatus } from "@madplan/domain";
import type { Deps } from "../deps.ts";
import { all, numeric, one, optText, run, toJson } from "../repo.ts";
import { dateKeyInZone } from "../timezone.ts";
import { CatalogError, fetchRemaCatalog } from "./rema-catalog.ts";

const SOURCE = "rema1000";
/** A catalog this old is fetched again (prices carry their own dates, so weekly is plenty). */
export const CATALOG_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;
const TICK_MS = 60 * 60 * 1000;

const todayKey = (deps: Deps): string => dateKeyInZone(deps.now(), deps.config.timeZone);

type Row = { syncedAt: string | null; count: number; error: string | null; errorOn: string | null };

function syncRow(db: DatabaseSync): Row {
  const row = one(db, "SELECT * FROM catalog_sync WHERE source = ?", SOURCE);
  return {
    syncedAt: row ? (optText(row, "synced_at") ?? null) : null,
    count: row ? numeric(row, "count") : 0,
    error: row ? (optText(row, "error") ?? null) : null,
    errorOn: row ? (optText(row, "error_on") ?? null) : null,
  };
}

// The shopping list is built often; the parsed catalog (and the match index the domain builds on it)
// is kept per database until the next fetch.
const cache = new WeakMap<DatabaseSync, { syncedAt: string | null; products: CatalogProduct[] }>();

/** The stored catalog (empty before the first fetch). */
export function getCatalog(db: DatabaseSync): CatalogProduct[] {
  const { syncedAt } = syncRow(db);
  const cached = cache.get(db);
  if (cached && cached.syncedAt === syncedAt) return cached.products;
  const products = all(db, "SELECT json FROM catalog_products ORDER BY id").map((row) => JSON.parse(String(row.json)) as CatalogProduct);
  cache.set(db, { syncedAt, products });
  return products;
}

export function catalogStatus(db: DatabaseSync, syncing = false): CatalogStatus {
  const { syncedAt, count, error } = syncRow(db);
  return { syncedAt, count, error, syncing };
}

export type CatalogSync = {
  status(): CatalogStatus;
  /** Fetches when the catalog is missing or a week old (not again on a day a fetch failed). */
  run(): Promise<CatalogStatus>;
  start(): void;
  stop(): void;
};

const instances = new WeakMap<Deps, CatalogSync>();

export function catalogSyncFor(deps: Deps): CatalogSync {
  let sync = instances.get(deps);
  if (!sync) {
    sync = createCatalogSync(deps);
    instances.set(deps, sync);
  }
  return sync;
}

export function createCatalogSync(deps: Deps, pauseMs?: number): CatalogSync {
  const db = deps.repo.db;
  let timer: NodeJS.Timeout | undefined;
  let running: Promise<CatalogStatus> | undefined;

  const due = (): boolean => {
    const row = syncRow(db);
    if (row.errorOn === todayKey(deps)) return false;
    return row.syncedAt === null || deps.now().getTime() - Date.parse(row.syncedAt) >= CATALOG_MAX_AGE_MS;
  };

  async function pass(): Promise<CatalogStatus> {
    if (!due()) return catalogStatus(db);
    try {
      const products = await fetchRemaCatalog(deps.fetch, pauseMs);
      if (products.length === 0) throw new CatalogError("REMA 1000 sendte et tomt katalog.");
      deps.repo.mutate(["offers", "shopping"], () => {
        run(db, "DELETE FROM catalog_products");
        for (const product of products) run(db, "INSERT OR REPLACE INTO catalog_products (id, json) VALUES (?, ?)", product.id, toJson(product));
        run(
          db,
          `INSERT INTO catalog_sync (source, synced_at, count, error, error_on) VALUES (?, ?, ?, NULL, NULL)
           ON CONFLICT(source) DO UPDATE SET synced_at = excluded.synced_at, count = excluded.count, error = NULL, error_on = NULL`,
          SOURCE, deps.now().toISOString(), products.length,
        );
      });
      console.log(`REMA 1000-priser hentet: ${products.length} varer`);
    } catch (error) {
      const message = error instanceof CatalogError ? error.message : "REMA 1000's priser kunne ikke hentes.";
      if (error instanceof CatalogError) console.warn(`REMA 1000: ${message}`);
      else console.error("Hentning af REMA 1000's priser fejlede", error);
      deps.repo.mutate(["offers"], () =>
        run(
          db,
          `INSERT INTO catalog_sync (source, error, error_on) VALUES (?, ?, ?)
           ON CONFLICT(source) DO UPDATE SET error = excluded.error, error_on = excluded.error_on`,
          SOURCE, message, todayKey(deps),
        ),
      );
    }
    return catalogStatus(db);
  }

  function runOnce(): Promise<CatalogStatus> {
    running ??= pass().finally(() => {
      running = undefined;
    });
    return running;
  }

  return {
    status: () => catalogStatus(db, running !== undefined),
    run: runOnce,
    start() {
      if (!deps.config.remaCatalog || timer) return;
      const tick = (): void => void runOnce().catch((error: unknown) => console.error("Hentning af REMA 1000's priser fejlede", error));
      setTimeout(tick, 30_000).unref();
      timer = setInterval(tick, TICK_MS);
      timer.unref();
    },
    stop() {
      if (timer) clearInterval(timer);
      timer = undefined;
    },
  };
}
