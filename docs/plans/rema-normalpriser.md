# Plan: normalpriser fra REMA 1000 (og hvorfor ikke eTilbudsavis)

Status: bygget 2026-12-13. Skrevet 2026-12-12 som "tilbud fra eTilbudsavis og normalpriser fra REMA 1000", inspireret af [Clahen86/ha-madplan](https://github.com/Clahen86/ha-madplan) (MIT), og rettet dagen efter, da eTilbudsavis viste sig ikke at kunne bruges.

## eTilbudsavis er droppet

Tanken var at hente ugens tilbud fra eTilbudsavis (Tjek, `squid-api.tjek.com/v2`) i stedet for Prej: ingen nøgle, ingen kvote og næste uges avis. Klienten blev bygget og testet, men det rigtige API svarede HTTP 401:

> "You are not allowed to scrape our API. This is a violation of our terms of service <https://tjek.com/terms>. This has been logged."

Tjeks vilkår forbyder brug af API'et uden aftale, og de spærrer på User-Agent. Vi omgår ikke spærringen. **Prej bliver tilbudskilden** (nøgle og vilkår, der tillader privat brug). Koden for eTilbudsavis blev aldrig sendt med i en udgave.

## Mål

Indkøbslistens prisoverslag bruger REMA 1000's egne hyldepriser i stedet for den grove tabel i `domain/src/pricing.ts`, når varen findes i REMA's katalog. For varer, der ikke findes, bruges tabellen som før.

## REMA 1000's katalog (`https://api.digital.rema1000.dk/api/v3/products`)

- Uofficielt, men åbent og uden nøgle. Vilkår tjekket 2026-12-13:
  - `robots.txt` på `api.digital.rema1000.dk` tillader alt (`Disallow:` uden sti). På `shop.rema1000.dk` er intet forbudt. `rema1000.dk` forbyder `/api/*`, men det er et andet domæne.
  - Handelsbetingelser (Køb & Hent / Scan Selv) og persondatapolitik siger intet om automatisk adgang eller genbrug af prisdata.
  - Vi henter lidt: ca. 39 sider én gang om ugen, én ad gangen med 300 ms pause, kun til privat brug.
- `?per_page=100&page=N`: 3.849 varer på 39 sider (december 2026). `meta.pagination.last_page` siger, hvornår vi er færdige.
- Felter, vi bruger:
  - `id`: varenummer.
  - `name`: med store bogstaver.
  - `underline`: størrelse og mærke, fx "250 GR. / REMA 1000".
  - `prices[]`: `price`, `is_campaign`, `starting_at` og `ending_at`, med både kampagnepris og den kommende normalpris.
- Fersk hakket kød og æg findes ikke i kataloget. De får stadig et skøn.

## Sådan virker det

- **Hentning** (`server/src/offers/rema-catalog.ts` og `catalog.ts`):
  - Kataloget hentes ved opstart og ellers, når det er 7 dage gammelt (tjekkes hver time).
  - Det gemmes kun, når alle sider er hentet. Fejler en hentning, beholdes det gamle katalog, fejlen vises i Indstillinger, og der prøves igen næste dag.
  - Varer, der vejes i butikken, og løse "vej selv"-varer springes over. Deres små pakker ville få en hel pose til at se billig ud.
  - `MADPLAN_REMA_CATALOG=0` slår hentningen fra. Det bruges i integrationstestene.
- **Lager:** tabellerne `catalog_products (id, json)` og `catalog_sync`. Det parsede katalog holdes i hukommelsen, indtil der er hentet et nyt.
- **Match** (`catalogMatch` i `domain/src/offers.ts`):
  - Strengere end for tilbud. Hvert ord i ingrediensen skal være et helt ord i varens navn, dog med flertalsendelser ("peberfrugt" finder "PEBERFRUGTER").
  - Varen må ikke have andre ord end ord som ØKO., DANSK, KOGT eller GROV.
  - Eksempler fra det rigtige katalog, der viste hvorfor: "løg" ramte LØGPULVER, "mælk" ramte MÆLKESNITTE og MÆLK MED HASSELNØD, "laks" ramte INDBAGT LAKS, og "kylling" ramte KYLLING TERN (pålæg).
  - Hellere ingen pris end en forkert.
- **Pris** (`catalogPrice` i `domain/src/pricing.ts`):
  - Bruger den pris, der gælder i dag. Er der både kampagne- og normalpris, bruges den laveste.
  - Regner i hele pakker, når enhederne kan sammenlignes. Dåser, glas, pakker og flasker tæller som én pakke hver.
  - Ellers regnes med én pakke.
  - Den billigste vare, der passer, vælges.
- **Visning:**
  - Prisen står stadig med "ca.", fordi pakkestørrelsen kan afvige fra opskriften.
  - **Indstillinger → Butikker og tilbud** viser "Normalpriser fra REMA 1000: 3.849 varer, hentet …", også uden Prej-nøgle (`OffersStatus.catalog`).

Af de 55 forskellige ingredienser i de indbyggede retter får 29 en REMA-pris, fx hakkede tomater, løg, gulerødder, spaghetti, kidneybønner, champignon, broccoli og agurk.

## Senere

- Vise hvilken REMA-vare prisen kommer fra, fx som en lille tekst under prisen.
- Bruge kataloget til at give en rets pris, før planen laves (nice-to-have punkt 5).
- Flere kæder: kræver en lovlig kilde. eTilbudsavis kan ikke bruges, se ovenfor. Salling Group (Netto, føtex, Bilka) har et officielt udvikler-API med egen nøgle. Det skal undersøges, hvad det dækker.
