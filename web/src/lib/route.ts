import { dateKey, isDateKey, parseDateKey, startOfWeek } from "@madplan/domain";

export type Route =
  | { name: "uge"; week?: string }
  | { name: "indkob"; tab?: ShoppingTab }
  | { name: "retter"; dishId?: string; tab?: LibraryTab; savedId?: string }
  | { name: "planlaeg"; week?: string }
  | { name: "indstillinger"; tab?: SettingsTab }
  | { name: "lav-mad"; dishId: string };

export type LibraryTab = "opdag" | "ugens" | "gemt";

export type ShoppingTab = "tilbud";

/** Settings tabs; undefined is "Familien". */
export type SettingsTab = "mad" | "butikker" | "arkiv" | "data";

const SETTINGS_TABS: readonly string[] = ["mad", "butikker", "arkiv", "data"];

export type NavName = "uge" | "indkob" | "retter" | "planlaeg";

export const mondayOf = (key: string): string => dateKey(startOfWeek(parseDateKey(key)));

/** Parses a router pathname ("/uge/2026-11-09") or a legacy hash ("#/uge/2026-11-09"). */
export function parsePath(path: string): Route {
  const [first = "", second = "", third = ""] = path.replace(/^#?\/?/u, "").split("/");
  switch (first) {
    case "indkob":
      return second === "tilbud" ? { name: "indkob", tab: second } : { name: "indkob" };
    case "planlaeg":
      return isDateKey(second) ? { name: "planlaeg", week: mondayOf(second) } : { name: "planlaeg" };
    case "indstillinger":
      return SETTINGS_TABS.includes(second) ? { name: "indstillinger", tab: second as SettingsTab } : { name: "indstillinger" };
    case "retter":
      if (second === "gemt" && third) return { name: "retter", tab: second, savedId: decodeURIComponent(third) };
      if (second === "opdag" || second === "ugens" || second === "gemt") return { name: "retter", tab: second };
      return second ? { name: "retter", dishId: decodeURIComponent(second) } : { name: "retter" };
    case "lav-mad":
      return { name: "lav-mad", dishId: decodeURIComponent(second) };
    default:
      return isDateKey(second) ? { name: "uge", week: mondayOf(second) } : { name: "uge" };
  }
}

export const parseHash = parsePath;

/** The router path for a route, for `<Link to>` and `navigate()`. */
export function routePath(route: Route): string {
  switch (route.name) {
    case "uge":
      return route.week ? `/uge/${route.week}` : "/uge";
    case "lav-mad":
      return `/lav-mad/${encodeURIComponent(route.dishId)}`;
    case "retter":
      if (route.dishId) return `/retter/${encodeURIComponent(route.dishId)}`;
      if (route.savedId) return `/retter/gemt/${encodeURIComponent(route.savedId)}`;
      return route.tab ? `/retter/${route.tab}` : "/retter";
    case "indkob":
      return route.tab ? `/indkob/${route.tab}` : "/indkob";
    case "indstillinger":
      return route.tab ? `/indstillinger/${route.tab}` : "/indstillinger";
    case "planlaeg":
      return route.week ? `/planlaeg/${route.week}` : "/planlaeg";
  }
}

/** The full hash href (HashRouter), e.g. for plain links outside the router. */
export const routeHref = (route: Route): string => `#${routePath(route)}`;

/** Which top-level navigation item a route belongs to. */
export function navFor(route: Route): NavName | undefined {
  if (route.name === "indstillinger") return undefined;
  if (route.name === "lav-mad") return "uge";
  return route.name;
}

/** The screen name shown in the phone header (the week screen shows the week instead). */
export function screenTitle(route: Route): string {
  switch (route.name) {
    case "indkob":
      return "Indkøb";
    case "retter":
      return "Retter";
    case "indstillinger":
      return "Indstillinger";
    case "planlaeg":
      return "Planlæg";
    default:
      return "Madplan";
  }
}

/** Where "Planlæg" should start: the week being looked at, when that is not the current week. */
export const planRouteFor = (route: Route): Route =>
  route.name === "uge" && route.week ? { name: "planlaeg", week: route.week } : { name: "planlaeg" };
