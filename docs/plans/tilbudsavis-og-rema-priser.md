# Plan: tilbud fra eTilbudsavis og normalpriser fra REMA 1000

Status: plan, intet bygget. Skrevet 2026-12-12. Inspireret af [Clahen86/ha-madplan](https://github.com/Clahen86/ha-madplan) (MIT), som bruger de samme to kilder. API'erne er afprøvet live samme dag. Tallene nedenfor er fra den afprøvning.

## Mål

1. **Tilbud uden nøgle og uden kvote.** Ugens tilbud for Netto og REMA 1000 hentes fra eTilbudsavis (Tjek). Det kræver ingen Prej-nøgle og har intet loft på 25 kald. Det giver også **næste uges avis**, så snart den er udgivet. Lørdag kan planen derfor bruge REMA's tilbud, der starter søndag.
2. **Rigtige normalpriser for REMA 1000.** Indkøbslisten bruger REMA's eget katalog i stedet for de faste referencepriser i `domain/src/pricing.ts`. For andre butikker bliver REMA-prisen et bedre cirkatal end tabellen.

Ikke med i denne plan: flere kæder end Netto og REMA (se "Senere").

## Det har vi fundet ud af om API'erne

### eTilbudsavis / Tjek (`https://squid-api.tjek.com/v2`)

- Uofficielt men åbent. Ingen nøgle, ingen kvote-headers. Vi sender en neutral `User-Agent` ("Madplan Home Assistant app").
- Kædernes dealer-id'er: Netto `9ba51`, REMA 1000 `11deC`.
- `GET /catalogs?dealer_ids=<id>&country_id=DK&limit=100` giver kædens aviser med `label`, `run_from`, `run_till` og `offer_count`. Den 12/12 havde REMA "Uge 50" (til 12/12), "Uge 51A" (fra 13/12), et indstik og to temaaviser. Netto havde "AU51" og "AU51 Nonfood".
- `GET /offers?dealer_ids=<id>&country_id=DK&limit=100&offset=N` giver tilbuddene, højst 100 pr. side. Det var 180 for Netto og 188 for REMA (2 sider hver). Den kommende uges avis er med.
- Felter pr. tilbud:
  - `id`: en streng, ny for hver avis. Der er intet stabilt produkt-id.
  - `heading`: ofte flere varer i én, fx "Kyllingeunderlår eller udbenede -overlår".
  - `description`: fri tekst med størrelse, kilopris, "Max. 6 stk. pr. kunde", "Normalpris 29,95" (Netto) og "Ved køb af flere end 6 stk. … er prisen 24,95" (REMA).
  - `pricing.price` i kroner som decimaltal.
  - `pricing.pre_price`: førprisen, men kun sat på 4 af 180 hos Netto og 7 af 188 hos REMA.
  - `quantity`: `size.from/to`, `unit.symbol` (g, kg, cl, l, pcs) og `pieces.from/to/max`.
  - `run_from` og `run_till` som tidsstempler i UTC.
  - `images.thumb` og `images.view`.
  - `catalog_id`, der peger på avisen.
- Der var ingen "3 for 30"-tilbud i ugens data. Multi-buy er altså ikke et problem her, men vi får det heller ikke struktureret.

### REMA 1000's katalog (`https://api.digital.rema1000.dk/api/v3/products`)

- Uofficielt men åbent. Ingen nøgle.
- `?per_page=100&page=N` gav 4.024 varer på 41 sider.
- Felter pr. vare:
  - `id`: varenummer, stabilt.
  - `name`: med store bogstaver, fx "HAKKEBØFFER".
  - `underline`: størrelse og mærke, fx "250 GR. / REMA 1000, BACON & GRØNT".
  - `images`.
  - `prices[]` med `price`, `is_campaign`, `is_advertised`, `starting_at`, `ending_at`, `compare_unit` og `compare_unit_price`.
- `prices` har både dagens kampagnepris og den kommende normalpris med datoer. Eksempel: 20 kr. til 12/12, derefter 24,95 kr. Vi kan derfor slå prisen op for en bestemt dato uden at hente igen.
- Der er ingen kategorier. Ikke-mad skal derfor sorteres fra med ord, ligesom i `domain/src/offers.ts`.

## Beslutninger

- **Én kilde ad gangen for tilbud: eTilbudsavis.** Prej-koden bliver i første omgang. Med en Prej-nøgle kan man i en overgangsperiode vælge Prej under Indstillinger, så vi kan sammenligne. I fase 4 beslutter vi, om Prej skal fjernes.
  - Det taler for eTilbudsavis: ingen nøgle, ingen kvote, næste uges avis og en kilde mere end Prej har.
  - Det taler for Prej: et stabilt produkt-id, mærke og normalpris.
- **REMA-kataloget hentes én gang om ugen.** Det sker natten til mandag kl. 04 og ved opstart, hvis det er over 7 dage gammelt. Siderne hentes én ad gangen med 300 ms pause, så det giver 41 kald om ugen. Priserne har datoer, så der er ingen grund til at hente oftere.
- **Tilbud hentes én gang om dagen kl. 06**, som i dag. Det giver ca. 4-8 kald i alt. Knappen "Hent tilbud nu" bliver, men uden kvotetekster, når kilden er eTilbudsavis.
- **Halve data blandes aldrig med gamle.** Fejler en hentning, beholdes de sidste hele data, og fejlen vises i Indstillinger. Det gælder for begge kilder, som i dag med Prej.
- **Ikke-mad filtreres ikke ved hentning.** Tilbudsvagten skal kunne finde "bleer". Ikke-mad sorteres fra ved matching mod ingredienser, som i dag. Den eneste undtagelse er aviser med "Nonfood" i navnet, som springes over for at holde tabellen lille.

## Fase 1: eTilbudsavis som kilde (server)

**Datamodel** (`domain/src/types.ts`):

- `RetailOffer.source` bliver `"Prej" | "eTilbudsavis"`. `sourceUrl` bliver `https://etilbudsavis.dk` for den nye kilde.
- Nyt felt: `offerId: string`, et id med kildens navn foran: `"prej:123"` eller `"tjek:G7vzd2b4AQ5PThh2fLj_O"`. `productId?: number` beholdes til Prej.
- Nye valgfrie felter:
  - `maxPerCustomer?: number` fra `pieces.max` eller "Max. N stk.".
  - `imageUrl?: string`.
  - `catalog?: string`, fx "Uge 51A", som vises i Tilbud-fanen.
- `normalPriceOre` sættes fra `pre_price` eller "Normalpris X" i teksten.

**Migration** (`server/src/db.ts`, ny i bunden):

- `retail_offers` bygges om med primærnøgle `(chain, offer_id TEXT)`. De gamle rækker slettes, og første hentning fylder tabellen igen.
- `offer_sync` får kolonnen `source`.
- `prej_calls` bliver, som den er.

**Klient** (`server/src/offers/tjek.ts`):

- `fetchCatalogs(dealer)` og `fetchOffers(dealer)`. Den sidste løber siderne igennem (højst 10) og stopper, når en side har under 100 tilbud.
- `toRetailOffer(raw, chain)` laver ét tilbud om:
  - Kroner bliver til øre.
  - `quantityLabel` bygges fra `quantity`, fx "400 g", "300-400 g" eller "12 x 33 cl".
  - `run_from` og `run_till` bliver danske datoer (`validFrom`, `validUntil`). Skel mellem UTC og dansk tid som i `timezone.ts`.
  - Tilbud uden navn, uden pris eller uden slutdato smides væk.
- Bruger `deps.fetch` og har en timeout på 20 sekunder. Fejl bliver en typed `OfferSourceError` med en dansk besked.

**Synkronisering** (`server/src/offers/sync.ts`):

- Vælger kilde: eTilbudsavis som standard, Prej når det er valgt og der er en nøgle.
- Kvotelogikken (`CALL_LIMIT`, `MIN_REMAINING`, `blocked`) gælder kun Prej. eTilbudsavis har et simpelt loft på 20 sider pr. kæde pr. hentning, som beskytter mod løkker.
- Tilbudssynkroniseringen starter altid, ikke kun når der er en Prej-nøgle (i dag: `if (!deps.config.prejKey ...) return`).

**Matching** (`domain/src/offers.ts`):

- "A eller B" i `heading` deles op, så "hakket oksekød" matcher "Kyllingefilet eller hakket oksekød". Hele overskriften vises stadig, og den del, der passede, vises som "Tag: …".
- `sameProduct` for tilbudsvagten: tilbud fra eTilbudsavis har intet stabilt id. Derfor matches der på navn og mærke, som `sameProduct` allerede gør, når der ikke er et `productId`. Gemte vagter med et Prej-`productId` virker stadig for Prej-tilbud.

**Planen og næste uges avis** (`server/src/services/draft-plan.ts`):

- Tjek, at planlæggeren bruger tilbud, der gælder på **indkøbsdagen** (planens første dag), og ikke kun i dag. Ellers går fordelen ved næste uges avis tabt.

**Tests:**

- Domain-tests af omregningen med rigtige eksempler, gemt som små fixtures i `server/test/fixtures/tjek-*.json`. Eksemplerne dækker:
  - en størrelse i et interval ("300-400 g")
  - et tilbud med flere stk. ("12 x 33 cl")
  - "Normalpris"
  - "Max. 6 stk."
  - en overskrift med "eller"
  - en nonfood-avis
- Server-test af sync med en fake fetch:
  - to sider
  - fejl på side 2, så gårsdagens tilbud beholdes
  - kommende avis med `validFrom` i morgen
- Et `@integration`-e2e-test mod den rigtige server (se hukommelsen "verify against real server"). Tilbud-fanen og indkøbslisten skal vise et tilbud fra eTilbudsavis.

## Fase 2: visning og indstillinger (web)

- **Indstillinger → Butikker og tilbud:**
  - Viser kilden pr. kæde: "eTilbudsavis · hentet kl. 06:02 · 188 tilbud · Uge 50, Uge 51A".
  - Kald-tælleren vises kun for Prej.
  - Et valg af kilde, kun når der er en Prej-nøgle.
- **Tilbud-fanen** (`web/src/components/shopping/OffersPanel.tsx`):
  - Billede, når der er et.
  - "Fra søndag", når `validFrom` ligger i fremtiden.
  - Et filter "Denne uge / Næste uge".
- **Indkøbslisten:** "Max. 6 stk." vises, når listen skal bruge flere end tilladt.
- **DOCS.md** (afsnittet Tilbud): Prej-nøglen bliver valgfri, og der kommer en kildehenvisning til eTilbudsavis.

## Fase 3: REMA 1000's normalpriser

**Database** (ny migration): `rema_products` med kolonnerne `id`, `name`, `size_label`, `package_amount`, `package_unit`, `prices` (json), `compare_unit`, `image_url` og `fetched_at`. Sync-status lægges i en ny række i `offer_sync` (`chain = 'rema1000-catalog'`) eller i en lille tabel for sig.

**Klient og sync** (`server/src/offers/rema-catalog.ts`):

- Henter alle sider og gemmer dem i én transaktion, når alle sider er hentet.
- Pakkestørrelsen læses fra `underline`: "500 GR.", "1 KG", "1,5 LTR", "6 STK" og "4 X 125 GR." bliver til mængde og enhed, som `domain/src/ingredients.ts` kender.

**Priser** (`domain/src/pricing.ts`, stadig ren TS uden I/O):

- Ny funktion `catalogPrice(item, products, date)`:
  1. Finder varer, der matcher, med de samme regler som tilbud (`tokensMatch`, også reglen om forarbejdede varer).
  2. Vælger den med færrest ekstra ord og derefter den laveste `compare_unit_price`.
  3. Tager prisen, der gælder på datoen, og helst normalprisen, hvis en kampagne slutter før indkøbsdagen. Det gør deres `rema_pris` også.
  4. Runder op til hele pakker ud fra den mængde, der skal bruges.
- `estimateItemPrice` bruger kataloget først og tabellen som reserve.
- Prisen vises sådan:
  - **REMA 1000:** prisen uden "ca.".
  - **Netto:** "ca." med REMA-prisen som skøn.
  - **Ingen match:** "ca." fra tabellen, som i dag.
- `ShoppingInput` får `catalog?`, og serveren sender det med (`server/src/state.ts`).

**Tests:**

- Domain-tests af pakkestørrelser og prisvalg på dato (kampagne til 12/12, normalpris fra 13/12).
- Matching mod et udsnit af kataloget: "hakket oksekød" må ikke ramme "HAKKEBØFFER", og "løg" må ikke ramme "HVIDLØGSDRESSING".
- Fake fetch-test af sync: 41 sider, fejl midt i, gammelt katalog beholdes.

## Fase 4: oprydning og beslutning om Prej

- Sammenlign en uge med begge kilder på den rigtige installation (hent en sikkerhedskopi, se hukommelsen "debug with real data"):
  - Hvor mange ingredienser får et tilbud med hver kilde?
  - Er der forkerte matches?
- Beslut så, om Prej skal fjernes. Fjernes den: slet `prej.ts`, `prej_calls`, `prej_api_key` i `config.yaml` og afsnittet i DOCS.md, og læg en migration, der rydder op.
- Kan REMA-kataloget erstatte eTilbudsavis som kilde til REMA-tilbud? Kampagnepriserne (`is_advertised`) giver præcise varer med varenummer og normalpris. Det skal undersøges ved at tælle kampagnevarer i kataloget op mod REMA-avisen.

## Risici

- Begge API'er er uofficielle og kan ændre sig eller lukke uden varsel. Ved fejl beholdes de sidste data, fejlen vises i Indstillinger, og indkøbslisten falder tilbage til "ca."-priser. Fixtures fra rigtige svar gør det let at se, hvad der har ændret sig.
- Vilkårene for eTilbudsavis' API er ikke undersøgt. Vi henter lidt (én gang om dagen) og kun til privat brug i hjemmet, ligesom Prej-nøglen.
- Navne fra eTilbudsavis er reklametekst ("Netto sild", "Kohberg brød"). Matching skal stadig hellere misse end ramme forkert.

## Senere (ikke i denne plan)

- **Flere kæder:** Lidl, føtex, Bilka, 365discount, Kvickly, SuperBrugsen og MENY har alle et dealer-id hos eTilbudsavis (se `const.py` i Clahen86/ha-madplan). Det kræver, at `GroceryStore` udvides, og at butiksvalget, `STORE_NAMES` og sammenligningen af kurve kan håndtere mere end to kæder.
- **Prisen med i planlæggerens kontekst** (nice-to-have punkt 5): med kataloget kan en rets pris beregnes, før planen laves.
