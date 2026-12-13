# Madplan

Madplan er familiens madplan i Home Assistant: planlæg aftensmaden dag for dag, få en indkøbsliste ud fra planen, hold styr på køleskab og basisvarer, og lav mad trin for trin i en skærm med store knapper og timere.

## Det kan appen

- **Uge:** overblik over ugens aftensmad, "I aften" øverst, byt dage, lås dage, skriv noter, og spring dage over.
- **Indkøb:** indkøbslisten bygges automatisk ud fra ugens retter, minus basisvarer og det, I har i køleskabet. Tilføj egne varer, afkryds i butikken, og se et prisoverslag. På telefonen er listen bygget til butikken: tryk på solen øverst for at holde skærmen tændt, mens listen er åben (huskes på telefonen, kræver HTTPS), en bjælke viser hvor langt I er, og "Fortryd" retter et forkert tryk. Det, I har i kurven, er foldet sammen nederst, og basisvarer og **Ny indkøbstur** ligger under **···**.
- **Retter:** jeres egne retter med opskrift, billede og historik. Tryk **Tilføj ret** for at:
  - **hente en opskrift**: indsæt et link i feltet, eller (med OpenAI) hele opskriftens tekst. Med OpenAI kan du også bare beskrive retten med dine egne ord, fx "kyllingegryde med kokosmælk, hurtig, til 6", så skriver AI en opskrift, der passer. Appen kan selv se, om det er et link eller en tekst. Med OpenAI kan du også trykke **Foto** og tage op til tre billeder af f.eks. en side i en kogebog, eller et billede af selve maden: så genkender AI retten, skriver en almindelig opskrift på den og bruger billedet som rettens billede. Har en opskriftsside ikke strukturerede opskriftsdata, læser AI siden i stedet. Du ser altid opskriften igennem og retter den til, før den bliver gemt, og pilen øverst fører dig tilbage.
  - **Skriv selv**. Med OpenAI kan du nøjes med navnet og trykke **Udfyld resten med AI**, så foreslår AI kategori, tid, ingredienser og fremgangsmåde. Det, du selv har skrevet, bliver ikke ændret.

  Mangler en ret et billede, kan du i formularen trykke **Find et billede med AI**. AI søger efter opskrifter på retten på nettet og viser op til tre af deres billeder, som du kan vælge imellem. Billedet bliver et link til opskriftssidens billede.

  Appen advarer, hvis en ret med samme navn findes i forvejen, også hvis den ligger i arkivet.

  Arkiverede retter vises ikke under Retter. De ligger under **Indstillinger → Arkiv**, hvor I kan gendanne dem. Historikken er bevaret.
- **Opdag:** inspiration fra en samling af kendte retter. Med en OpenAI-nøgle kan appen også finde nye opskrifter på nettet fra godkendte opskriftssider. Trykker du **Gem til senere**, henter appen hele opskriften med det samme, og du kan læse den under **Gemt** (**Se opskrift**), også hvis siden senere forsvinder. Når I vælger en ret til en dag, kan I også vælge blandt de gemte (**Gemte**); så bliver den samtidig tilføjet til jeres retter. Med OpenAI tjekkes ingredienserne, og sider uden opskriftsdata læses af AI.
- **Planlæg:** en guide, der laver et forslag til flere dage ad gangen. "Hurtigt forslag" vælger blandt jeres egne retter uden AI. "Assist" (kræver OpenAI) kan også finde nye retter. Du ser forslaget igennem, låser det, du kan lide, og gemmer. **Lav om** viser de tre bedste alternativer til dagen med en kort begrundelse. Varer i køleskabet, der snart udløber, prioriteres højt.
- **Planlæggeren lærer af jer:** den kigger på dagene lige før og efter planen, så I ikke får samme slags ret to dage i træk hen over et ugeskifte eller omkring låste dage. Den finder jeres faste mønstre i historikken (f.eks. "fredag er ofte pizza", "søndag må gerne tage længere tid") og bruger dem som bløde ønsker. Når I bytter en ret ud i et forslag (**Lav om** eller et andet valg), bliver den foreslået lidt sjældnere en tid. Det går over efter to måneder. Med Assist får AI'en én chance til at rette sit forslag, hvis det brød reglerne. **Tjekket mod jeres regler** viser også, hvis samme kategori står to dage i træk.
- **Kogetilstand:** fuldskærm med ingredienser, trin, timere og skærmen tændt, mens du laver mad. Tryk på solen øverst for at slå det fra eller til (huskes på enheden, kræver HTTPS).
- **Assist:** en samtale, der kan svare og foreslå ændringer ("byt torsdag ud med noget vegetarisk"). Assist ændrer aldrig noget af sig selv: du skal selv trykke **Udfør**.
- **Familie:** kostønsker, fravalg og præferencer pr. person tages med i alle forslag.
- **Dage med god tid:** marker en dag som *God tid* i Planlæg (under "Ønsker til bestemte dage"). Den dag gælder tidsgrænsen ikke, og retten må koste lidt mere, så planlæggeren gerne vælger noget lidt mere spændende.
- **Byt en del for én:** skriv under **Indstillinger → Familien** (tryk på personen for at folde den ud), hvad en person altid spiser (f.eks. nuggets). Så må planlæggeren nogle gange bytte én del af retten for den person, f.eks. nuggets i stedet for bøf, mens resten af retten er den samme. Det er en mulighed, ikke en regel, og det sker højst på hver tredje dag. Du kan også selv gøre det under en dags handlinger (**Byt en del for én**) eller bede Assist om det ("giv Oliver nuggets i stedet på lørdag"). Indkøbslisten køber én portion mindre af det, der byttes, og tilføjer erstatningen.
- **Bedømmelser:** dagen efter spørger ugen "Hvordan var ...?". *Godt* og *Mindre godt* påvirker fremtidige forslag, og *Ikke igen* får retten til ikke at blive foreslået igen.
- **Assist husker personer:** skriv f.eks. "Emma kan ikke lide svampe", så foreslår Assist at gemme det på Emmas profil.
- **Assist kender jeres historik:** den ser de sidste fire ugers måltider, jeres bedømmelser, noter, indkøbslisten og hvor længe siden I har spist hver ret. Skriv "vi elskede lasagnen i går", så foreslår den at gemme bedømmelsen. Den kan også skrive noter på en dag, markere en dag som "ikke spist" og fjerne ekstra varer fra indkøbslisten.
- **Assist-forslag:** du kan fjerne fluebenet ved enkelte handlinger, før du trykker **Udfør**, og trykke **Fortryd** i ti minutter bagefter (så længe intet andet er ændret i mellemtiden). Svaret skrives frem, mens Assist tænker, og Assist husker, hvilke af sine forslag du har udført eller afvist.

## Installation

1. Åbn **Indstillinger → Apps → App store**.
2. Tryk på **⋮** (øverst til højre) og vælg **Repositories**.
3. Tilføj `https://github.com/clausjuul/ha-madplan` og tryk **Tilføj**.
4. Find **Madplan** i app-butikken (opdatér siden, hvis den ikke dukker op), tryk **Installer**, og derefter **Start**.
5. Slå gerne **Vis i sidebjælken** til. Madplan åbner som et panel i Home Assistant.

## Konfiguration

Indstillingerne findes under appens fane **Konfiguration**. Begge er valgfri, og appen virker uden dem.

| Indstilling | Hvad den gør |
| --- | --- |
| `openai_api_key` | Slår AI til: Assist-samtalen, "Assist"-motoren i Planlæg og at finde nye opskrifter i Opdag. Du skal selv oprette en nøgle hos OpenAI. **Brug af OpenAI koster penge** og afregnes direkte mellem dig og OpenAI efter forbrug. Appen bruger kun nøglen, når du aktivt beder om et AI-svar, og når den henter og tjekker en opskrift (f.eks. når du gemmer en ret til senere). |
| `voice_commands` | Til som standard. Opretter stemmekommandoer til Home Assistants Assist (se "Spørg med stemmen"). |
| `ha_integration` | Til som standard. Installerer Madplans integration, så indkøbslisten bliver en to-do-liste og madplanen en kalender i Home Assistant (se "Indkøbsliste og kalender i Home Assistant"). |
| `prej_api_key` | Valgfri. Henter ugens tilbud fra Netto og REMA 1000 via [Prej](https://prej.dk/api). Den gratis nøgle (25 kald i døgnet) er nok: se "Tilbud" nedenfor. |

Efter ændring af konfigurationen skal appen genstartes.

Uden OpenAI kan du stadig bruge alt andet. Hvis Home Assistant har en samtaleagent (Assist-pipeline) slået til, kan Assist-samtalen i Madplan bruge den til at svare på spørgsmål (den kan så ikke foreslå ændringer).

## Første start

Madplan starter uden retter, så det er jeres egne retter, der bliver planlagt med:

1. Åbn **Indstillinger** (tandhjulet) og tilføj familiens medlemmer med kostønsker og fravalg.
2. Vælg jeres butikker.
3. Tilføj jeres retter under **Retter → Tilføj ret**: hent opskrifter fra links, tekst og fotos, eller skriv dem selv (med OpenAI kan AI udfylde opskriften ud fra navnet). Du kan også finde idéer under **Opdag**.
4. Tryk **Planlæg** og lav et forslag til ugen.
5. Åbn **Indkøb**, når planen er gemt.

Tidligere fulgte der 24 standardretter med appen (lasagne, tacos, frikadeller og så videre). Har I brugt Madplan før version 0.24, ligger de nu under **Indstillinger → Arkiv**. Jeres tidligere uger og historik viser dem stadig, og I kan trykke **Gendan** på dem, I vil beholde.

## Flyt data fra den gamle "Meal Planner (Development)"

1. I den gamle app/dashboardet: eksportér **JSON-sikkerhedskopien**.
2. Åbn Madplan → **Indstillinger → Data → Importér**.
3. Vælg filen, kontrollér forhåndsvisningen, og bekræft.

Importen virker kun i en **tom database**, så gør det, før du begynder at bruge Madplan. Står der allerede noget i Madplan, kan du ikke importere oven i det.

## Sensorer i Home Assistant

Madplan opretter fire sensorer, som holdes opdateret automatisk (også ved midnat, når dagen skifter):

| Sensor | Værdi | Attributter |
| --- | --- | --- |
| `sensor.madplan_i_aften` | Navnet på aftenens ret, eller "Ingen ret" | `date`, `dish_id`, `prep_minutes`, `entity_picture`, `note`, `tomorrow` (morgendagens ret) |
| `sensor.madplan_indkob` | Antal varer, der mangler at blive købt | `estimated_price_dkk`, `from`, `to`, `items` (de manglende varer, højst 60) |
| `sensor.madplan_tilbud` | Antal varer på indkøbslisten, der er på tilbud | `items` (f.eks. "hakket oksekød: Netto 29,95 kr."), `attribution` |
| `sensor.madplan_tilbudsvagt` | Antal af de varer, I holder øje med, der er på tilbud | `items` (f.eks. "Kaffe: Kaffe filtermalet i REMA 1000 39,95 kr."), `watching`, `attribution` |
| `sensor.madplan_kommende` | Antal planlagte retter de næste 14 dage | `days` (liste med `date`, `weekday`, `dish`, `dish_id`, `prep_minutes`, `picture`, `note`, `skipped`), `ingress_url` |

## Tilbud

Med en Prej API-nøgle (`prej_api_key`) henter Madplan ugens tilbud fra de butikker, I har valgt under **Indstillinger → Butikker**. Opret en gratis nøgle på [prej.dk/api](https://prej.dk/api). Den gratis nøgle må kun bruges privat, hvilket passer til Madplan derhjemme.

- **Indkøbslisten** viser tilbudspris og butik på varer, der er på tilbud, og hvilken butik der er billigst på de varer, begge butikker har.
- **Indkøb → Tilbud** er en fane ved siden af listen (`#/indkob/tilbud`) med alle tilbud fra jeres butikker: søg, sortér, filtrér og læg en vare på listen.
- **Planlæggeren** giver retter med ingredienser på tilbud et lille plus og skriver det i begrundelsen. Tilbud vejer aldrig tungere end fravalg, bedømmelser eller variation.
- **Assist** kan svare på "Hvad er på tilbud, vi kan bruge?".
- **Tilbudsvagt** (øverst under **Indkøb → Tilbud**): hold øje med varer, I gerne vil vide, når de er på tilbud. Der er to slags. **Alt med et ord**: skriv f.eks. "kaffe" eller "bleer". Alle ord skal stå i begyndelsen af et ord i varens navn eller mærke, så "kaffe" finder både "Merrild kaffe" og "Kaffefløde". **En præcis vare**: mens du skriver, foreslås de varer, der er på tilbud nu (f.eks. Lurpak Smør eller Coca-Cola Zero). Du kan også trykke på klokken ved en vare i tilbudslisten. En præcis vare findes igen, når den kommer på tilbud i en af jeres butikker. Madplan tjekker listen mod de gemte tilbud hver morgen, uden ekstra kald til Prej. Varer på tilbud står øverst, og tallet på fanen **Tilbud** viser, hvor mange af dem der er på tilbud. Vil I have besked, kan en automation reagere, når `sensor.madplan_tilbudsvagt` stiger.

**Så få kald som muligt:** Prej opdaterer kun deres data om natten. Madplan henter derfor tilbuddene én gang om morgenen (efter kl. 6) og gemmer dem. Alt andet læser de gemte tilbud. En normal dag koster det 4-10 kald. Madplan bruger aldrig mere end 20 kald i døgnet (Prejs døgn følger UTC), heller ikke ved genstart eller hvis du trykker **Hent tilbud nu** flere gange. Status og forbrug står under **Indstillinger → Butikker og tilbud**. Data fra [Prej](https://prej.dk).

**Normalpriser fra REMA 1000:** Prisoverslaget på indkøbslisten bruger REMA 1000's egne hyldepriser, når varen findes der med samme navn (f.eks. "hakkede tomater", "løg", "gulerødder"), og regner i hele pakker. Det kræver ingen nøgle. Kataloget hentes cirka én gang om ugen og gemmes, og priserne har datoer, så den pris bruges, der gælder i dag. Varer, der ikke findes med præcis samme navn (f.eks. hakket oksekød eller æg), får som før et skøn. Prisen står stadig med "ca.", fordi pakkestørrelsen kan afvige fra opskriften. Status står under **Indstillinger → Butikker og tilbud**.

## Spørg med stemmen (Home Assistant Assist)

Sensorerne kan bruges af Home Assistants egen stemmeassistent, så "Hvad skal vi have i aften?" virker fra telefonen eller en højttaler.

**Med en AI-samtaleagent i Home Assistant** (f.eks. OpenAI- eller Google-integrationen): vis de tre Madplan-sensorer for Assist under **Indstillinger → Stemmeassistenter → Vis**. Så kan agenten selv læse aftenens ret, de kommende dage og indkøbslisten.

**Med den indbyggede agent** (uden AI) virker det af sig selv: Madplan opretter ved opstart seks automationer under **Indstillinger → Automationer**, der svarer på:

- "Hvad skal vi have i aften?" / "Hvad er der til aftensmad?"
- "Hvad skal vi have i morgen?"
- "Hvad mangler vi at købe?" / "Hvad står der på indkøbslisten?"
- "Hvad er på tilbud?" (kræver en Prej-nøgle)
- "Tilføj mælk og æg til indkøbslisten" / "Sæt kaffe på indkøbslisten"
- "Fjern bananer fra indkøbslisten" / "Sæt hak ved mælk"

De hedder "Madplan: ..." og opdateres automatisk, når Madplan opdateres. Vil du selv rette i én, så slet linjen "Oprettet af Madplan" i dens beskrivelse; så lader Madplan den være. Slå **Stemmekommandoer** (`voice_commands`) fra i konfigurationen, så fjerner Madplan dem igen. Det kræver, at `automations.yaml` er inkluderet i `configuration.yaml`, hvilket er standard.

**Indkøbslisten med stemmen:** flere varer kan siges i én sætning, adskilt med "og" eller komma. Varer, der allerede står på listen, tilføjes ikke igen. "Fjern" sletter dine egne varer og sætter hak ved varer, der kommer fra madplanen. Assist svarer med, hvad der blev ændret. Det virker gennem Home Assistants egne events, så Madplan-appen skal køre. Bruger du en AI-samtaleagent, så slå **Foretræk at håndtere kommandoer lokalt** til i stemmeassistenten, så sætningerne går til Madplan i stedet for Home Assistants egen indkøbsliste.

Andre ændringer (retter, planen, familien) laver du i Madplans egen Assist, hvor du altid selv trykker **Udfør**.

## Indkøbsliste og kalender i Home Assistant

Madplan følger med en lille integration, som appen selv installerer i `custom_components/madplan`. Den giver to rigtige entiteter under enheden **Madplan**:

| Entitet | Hvad den er |
| --- | --- |
| `todo.madplan_indkobsliste` ("Madplan Indkøbsliste") | Indkøbslisten som to-do-liste. Tilføj, sæt hak og slet fra To-do-kortet, Home Assistant-appen på telefonen, automationer (`todo.add_item`) og AI-samtaleagenter. Mængde og ret står i varens beskrivelse. |
| `calendar.madplan_aftensmad` ("Madplan Aftensmad") | Madplanen som kalender: én heldagsbegivenhed pr. aftensmad med tilberedningstid og note. Dage markeret "ikke spist" vises ikke. |

**Sådan slår du den til:**

1. Start eller opdatér Madplan-appen. Den lægger integrationen på plads og viser en besked i Home Assistant.
2. **Genstart Home Assistant** under **Indstillinger → System**.
3. Under **Indstillinger → Enheder og tjenester** står **Madplan** som fundet. Tryk **Tilføj**. Madplan melder selv adresse og nøgle, så der skal ikke udfyldes noget.

Ændringer slår igennem med det samme begge veje: sætter du hak i Home Assistant-appen i butikken, er varen afkrydset i Madplan og omvendt.

**Varer fra madplanen** kommer fra opskrifterne. Dem kan du sætte hak ved, men ikke omdøbe. Sletter du en, bliver den afkrydset i stedet ("Ryd fuldførte" sletter derfor kun dine egne varer). Dine egne varer opfører sig som på enhver to-do-liste.

(Entity-id'erne dannes ud fra Home Assistants sprog. På engelsk hedder de `todo.madplan_shopping_list` og `calendar.madplan_dinner`.)

**Har du også Home Assistants egen indkøbsliste** (`todo.indkobsliste`)? Så kan Madplan overtage dens plads, så dashboards, automationer og stemmen bruger Madplans liste:

1. Flyt det, der står på den gamle liste, og slet integrationen **Indkøbsliste** under **Indstillinger → Enheder og tjenester**.
2. Åbn `todo.madplan_indkobsliste`, tryk på tandhjulet, og ret entity-id'et til `todo.indkobsliste` og navnet til "Indkøbsliste".
3. Vis den for Assist under **Indstillinger → Stemmeassistenter → Vis**, hvis den gamle var vist.

Kort, der brugte `todo.indkobsliste`, viser derefter Madplans liste. "Tilføj mælk til indkøbslisten" går til Madplan uanset hvad, fordi stemmekommandoerne fra "Spørg med stemmen" fanger sætningen først.

Når Madplan-appen opdateres, opdaterer den også integrationen og beder om en genstart. Vil du selv styre integrationen (f.eks. en ændret udgave), så slet filen `.installed-by-madplan` i mappen; så lader appen den være. Slå `ha_integration` fra, hvis appen hverken skal installere eller melde integrationen. Den interne forbindelse bruger port 8100 på Home Assistants interne netværk og kan ikke nås udefra.

## Madplan-kort til dashboards

Appen installerer selv to dashboard-kort: filen lægges i `www/madplan/madplan-cards.js` i Home Assistants konfigurationsmappe (sammen med rettenes billeder) og tilføjes som ressource under **Indstillinger → Dashboards → Ressourcer**. Genindlæs browseren efter første start. Bruger du dashboards i YAML-tilstand, så tilføj ressourcen selv:

```yaml
lovelace:
  resources:
    - url: /local/madplan/madplan-cards.js
      type: module
```

Kortene findes i kortvælgeren under "Madplan".

### Kommende dages retter

```yaml
type: custom:madplan-upcoming-card
days: 7            # antal dage (højst 14)
title: Aftensmad   # tom tekst ("") skjuler overskriften
show_images: true
show_today: true   # false starter fra i morgen
hide_empty: false  # true skjuler dage uden ret
compact: false     # mindre rækker
layout: list       # list, eller tiles: billeder med teksten oven på
columns: 2         # kolonner med layout: tiles (1-4)
tile_height: 140   # billedhøjde i px med layout: tiles
aspect_ratio: 16:9 # billedformat (f.eks. 16:9, 4:3, 1); erstatter tile_height
font_size: 16      # skriftstørrelse for retternes navn i px (10-40)
```

### Hele appen i et kort

```yaml
type: custom:madplan-app-card
view: uge          # uge, indkob, retter, planlaeg eller indstillinger
height: 640px
```

Kortet viser Madplan-appen gennem Home Assistants ingress, ligesom i sidemenuen. Home Assistant tillader det kun for administratorer; andre brugere ser en besked i stedet.

### Kort på dashboardet

```yaml
type: entities
title: Madplan
entities:
  - entity: sensor.madplan_i_aften
    name: I aften
  - entity: sensor.madplan_indkob
    name: Skal købes
```

Eller et enkelt kort:

```yaml
type: tile
entity: sensor.madplan_i_aften
name: Aftensmad
icon: mdi:silverware-fork-knife
```

### Automation: besked kl. 16 om aftensmaden

```yaml
alias: Madplan - hvad skal vi have at spise
trigger:
  - platform: time
    at: "16:00:00"
condition:
  - condition: not
    conditions:
      - condition: state
        entity_id: sensor.madplan_i_aften
        state: "Ingen ret"
action:
  - service: notify.notify
    data:
      title: Aftensmad
      message: "I aften: {{ states('sensor.madplan_i_aften') }} ({{ state_attr('sensor.madplan_i_aften', 'prep_minutes') }} min.)"
```

Skift `notify.notify` til jeres egen notify-tjeneste, fx `notify.mobile_app_...`.

## Sikkerhedskopier

- Madplan tager automatisk en kopi af databasen hver dag og gemmer de **7 seneste** i `/data/backups` (inde i appen).
- Under **Indstillinger → Data** kan du også hente alt som en JSON-fil.
- Appens data indgår i Home Assistants egne sikkerhedskopier. **Tag også en fuld Home Assistant-backup**, så du kan gendanne alt, hvis lagringen går tabt.

## Privatliv

- Alle data (retter, planer, familie, indkøb) ligger lokalt i appens database i din Home Assistant. Der er ingen konto og ingen sky.
- Uden OpenAI-nøgle sendes **ingenting** ud af huset, ud over at du selv kan hente opskrifter fra et link, du indsætter, og at billeder kan hentes fra en adresse, du angiver.
- Når du henter en opskrift fra en tekst eller et foto, eller lader AI skrive en ret, sendes teksten, billederne eller rettens navn til OpenAI sammen med jeres kategorier. Har en opskriftsside ikke strukturerede data, sendes sidens tekst.
- Med en OpenAI-nøgle sendes der ved et AI-svar følgende til OpenAI: din besked eller dit ønske, ugens planlagte retter, retkataloget (navne, kategorier og ingredienser for relevante retter), køleskabets indhold, fælles fravalg og familieprofilerne (navne, kostønsker, præferencer og hvad de altid spiser). Der sendes ikke andre persondata. Opdag-søgninger sendes med websøgning slået til. Dataene sendes med `store: false`. Læs OpenAIs egne vilkår for, hvordan de behandler data.
- Sensorerne sendes kun til din egen Home Assistant.

## Fejlfinding

- **Appen starter ikke / panelet er tomt:** åbn appens fane **Log**. Genstart appen, og kontrollér, at din Home Assistant er opdateret.
- **"Assist er ikke tilgængelig":** tilføj en `openai_api_key` i konfigurationen og genstart appen.
- **AI svarer fejl:** tjek, at nøglen er gyldig, har penge på kontoen, og at modellen er tilgængelig for din konto. Log viser fejlen.
- **Madplan dukker ikke op under Enheder og tjenester:** genstart Home Assistant efter at appen er startet, og tjek appens **Log** for "Home Assistant-integrationen er installeret". Genstart derefter Madplan-appen, så den melder sig igen. Står der "Madplan afviste nøglen", så genstart også appen: den sender sin nøgle med, og opsætningen opdateres af sig selv.
- **Sensorerne mangler:** de oprettes, når appen kører med adgang til Home Assistant. Genstart appen og tjek **Udviklerværktøjer → Tilstande** for `sensor.madplan_`.
- **Forkert dato omkring midnat:** Madplan bruger Home Assistants tidszone. Tjek den under **Indstillinger → System → Generelt**.
- **Importen afvises:** databasen skal være tom. Hent først en JSON-eksport af jeres nuværende data, hvis I vil gemme dem.
- **Fejl, du ikke kan løse:** opret en sag på https://github.com/clausjuul/ha-madplan/issues og vedhæft relevante linjer fra loggen (uden API-nøgler).
