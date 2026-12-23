# Copilot på 5 minutter

En lille, frivillig læringsplatform, hvor kolleger lærer Microsoft 365 Copilot
ved at **gøre** ting – fem minutter ad gangen.

- Statisk side: ingen server, intet login, ingen tracking.
- Fremskridt og "tid sparet" gemmes kun i brugerens egen browser (localStorage).
  Du kan ikke se, hvad brugerne svarer.
- Ingen eksterne biblioteker eller skrifttyper.

## Se siden på din egen computer

Siden henter forløbene som filer, så den skal åbnes via en lille webserver
(den virker ikke, hvis du dobbeltklikker på `index.html`):

```bash
python3 -m http.server 8000
```

Åbn derefter <http://localhost:8000>.

## Læg siden på GitHub Pages

1. Gå til repoet på GitHub → **Settings** → **Pages**.
2. Under **Build and deployment** vælger du **Deploy from a branch**.
3. Vælg grenen og mappen `/ (root)`, og tryk **Save**.
4. Efter et minut eller to ligger siden på `https://<brugernavn>.github.io/<repo>/`.

## Mapperne

```
index.html                 selve siden
css/style.css              design
js/                        koden (skal du normalt ikke røre)
js/komponenter/            de genbrugelige øvelser
forloeb/oversigt.json      hvilke forløb der vises, i hvilke grupper og rækkefølge
forloeb/<navn>.json        ét forløb pr. fil
indhold/premium.json       teksten på fanen "Hvad får jeg?"
indhold/prompts.json       ekstra prompts til fanen "Prompts"
indhold/udfordringer.json  ugens udfordringer (skifter automatisk hver uge)
media/                     dine skærmoptagelser
vaerktoej/tjek.py          tjekker datafilerne for fejl
```

Når du har rettet i en datafil, så kør tjekket, før du lægger det op:

```bash
python3 vaerktoej/tjek.py
```

## Siderne

| Adresse | Indhold |
|---|---|
| `…/` | **Lær Copilot**: valg af Copilot-version, fremskridt, forløb og ugens udfordring |
| `…/#prompts` | **Prompts**: alle prompts fra forløbene og de ekstra, med søgning, stjerner og egne prompts |
| `…/#premium` | **Hvad får jeg?**: Copilot Chat mod Copilot med licens |
| `…/#genopfrisk` | Op til tre korte spørgsmål fra klarede forløb |
| `…/#<filnavn>` | Et forløb, fx `…/#teams-referat` |

Inde i et forløb er fanerne skjult, så man kan koncentrere sig om øvelsen.

### Copilot Chat eller licens

Øverst på forsiden vælger man sin version. Med **Copilot Chat** vises kun de
forløb, der virker uden licens. Et forløb mærkes som licenskrævende med
`"kraever": "licens"` øverst i forløbsfilen.

Har et forløb en anden fremgangsmåde uden licens, kan `goer-det` få et ekstra felt:
`"chat": { "trin": ["…"], "prompt": "…" }`.

Microsoft skelner mellem tre niveauer, som man kan se under sit navn på
copilot.cloud.microsoft:

| Mærke | Betyder |
|---|---|
| Copilot Chat (Basic) | Uden licens. Ingen Copilot i Word, Excel og PowerPoint |
| M365 Copilot (Basic) | Uden licens, men med begrænset Copilot i programmerne |
| M365 Copilot (Premium) | Med licens. Møder, egne filer (Work IQ) og fuld adgang |

Siden har kun to valg, "Copilot Chat" (de to første) og "Med licens". Siden lover
derfor ikke Copilot inde i programmerne uden licens: forløb om mail, Word, Excel
og PowerPoint har også en vej via Copilot Chat. Kun forløb om møder og egne filer
er mærket `"kraever": "licens"`.

Siden følger Microsofts officielle beskrivelse: Copilot i Outlook og Copilot
Chat-appen er med uden licens, mens Copilot inde i Teams-chats og -møder kræver
licens. IT kan slå funktioner fra hos jer.

> Hvad der kræver licens, ændrer Microsoft jævnligt. Senest tjekket december 2026.
> Ret `"kraever"` og `indhold/premium.json`, når det ændrer sig.

### Genopfriskning

Når et forløb er klaret, dukker der efter en dag (derefter 3, 7 og 21 dage) et
spørgsmål op på forsiden. Spørgsmålene kommer fra forløbets quiz og feltet
`genopfrisk` (liste af `{ "spoergsmaal", "svar", "rigtigt", "forklaring" }`).
Vil du se det med det samme, så tilføj `?rediger` til adressen.

### Ret teksten på "Hvad får jeg?"

Al tekst ligger i `indhold/premium.json`:

- `titel` og `titelFremhaevet` – overskriften (den anden del får farve)
- `uden` og `med` – navnene på de to versioner
- `raekker` – én pr. punkt. `forloeb` er filnavnet på det forløb, "Prøv det" fører til
- `gratis` – listen "Det får du også uden licens"
- `sikkerhed`, `forbehold` og `tjekket` – nederst på siden. Opdatér datoen i
  `tjekket`, når du har gennemgået siden.

---

## Sådan tilføjer du et nyt forløb

Du skal kun lave **én ny fil** og tilføje **én linje**. Ingen kode.

### 1. Kopiér et eksisterende forløb

Kopiér fx `forloeb/teams-referat.json` til `forloeb/excel-overblik.json`.
Filnavnet bliver forløbets adresse, så brug kun små bogstaver, tal og
bindestreger (ingen æ, ø, å eller mellemrum).

### 2. Ret indholdet

Øverst i filen:

```json
{
  "titel": "Få overblik i et regneark",
  "varighed": 5,
  "program": "Excel",
  "trin": [ ... ]
}
```

`trin` er listen af skærme, brugeren går igennem – i den rækkefølge, de står.
Den faste skabelon er:

| # | Type        | Hvad brugeren ser |
|---|-------------|-------------------|
| 1 | `intro`     | Kort intro – én sætning |
| 2 | `video`     | Se det – lydløs skærmoptagelse i loop |
| 3 | `simulator`, `valg`, `byg`, `skyder`, `fejl`, `skriv`, `sorter` | Prøv det – en eller to øvelser |
| 4 | `quiz`      | Tjek dig selv – ét spørgsmål |
| 5 | `goer-det`  | Gør det nu – opgave + kopiér prompten |
| 6 | `tid` eller `slut` | Tid sparet (eller blot "klaret"). Uden et af de to bliver forløbet aldrig markeret som klaret |

Alle trin kan have en `titel` og en kort `tekst` (maks. 2–3 sætninger).
Giv trinnene konkrete titler, der siger, hvad man gør (fx "Bed Copilot om et
referat") – den lille etiket over titlen siger allerede "Prøv det" osv.
I al tekst kan du skrive `**fed**`. I Copilot-svar bliver linjer, der starter
med `- `, til punkter.

### 3. Tilføj forløbet til forsiden

Åbn `forloeb/oversigt.json` og tilføj filnavnet (uden `.json`) i den gruppe,
det skal stå i. Rækkefølgen her er også rækkefølgen på forsiden, og den
bestemmer, hvilket forløb der bliver foreslået som "Næste forløb":

```json
{
  "grupper": [
    {
      "titel": "Dokumenter og tal",
      "forloeb": ["langt-dokument", "excel-overblik"]
    }
  ]
}
```

Du kan lave nye grupper eller flytte forløb mellem dem. Det første forløb får
mærket "Start her", indtil man har klaret ét forløb.

Gem, og genindlæs siden. Færdig.

> **Tip:** Får du en fejl, er der næsten altid et komma for meget eller for
> lidt i JSON-filen. Indsæt filen på <https://jsonlint.com> for at finde fejlen.

---

## Trin-typerne

### `intro`
```json
{ "type": "intro", "tekst": "Du lærer at … Det sparer dig for …" }
```

### `video` – skærmoptagelse
```json
{
  "type": "video",
  "titel": "Sådan ser det ud",
  "fil": "media/excel-overblik.mp4",
  "beskrivelse": "Hvad optagelsen skal vise (vises, indtil filen findes)."
}
```

### `simulator` – klik-simulator
`app` kan være `"teams"`, `"outlook"`, `"word"`, `"chat"` (Copilot Chat på
startsiden i Microsoft 365), `"powerpoint"` eller `"excel"`.
```json
{
  "type": "simulator",
  "app": "teams",
  "opgave": "Find Copilot-knappen i mødet, og klik på den.",
  "vindue": { ... indhold, se nedenfor ... },
  "prompts": [
    { "tekst": "Lav et kort referat af mødet", "svar": "**Referat**\n- Punkt 1\n- Punkt 2" }
  ],
  "faerdig": "Flot! …"
}
```
Hvert forslag i `prompts` kan også have `kilder` (liste af filnavne/mails, der
vises som henvisninger under svaret) og `slides` (liste af
`{ "titel", "punkter": [] }`, der vises i præsentationen, når svaret er skrevet).
`"arbejde": true` viser, at **Arbejde** er valgt øverst i Copilot.

Valgfrit: `hint` (tekst ved første forkerte klik), `opgave2` (når panelet er åbnet),
`hilsen` (Copilots første linje), `fritekstSvar` (svaret, hvis brugeren skriver selv –
ellers bruges det første prompt-svar).

Indhold i `vindue`:

- **teams:** `titel`, `deltagere` (liste af fornavne), `udskrift` (liste af `{ "navn", "tid", "tekst" }`)
- **outlook:** `titel`, `fra`, `tid`, `emne`, `tekst` (liste af afsnit), evt. `indbakke` (liste af `{ "fra", "emne" }`).
  En hel mailtråd: brug `traad` (liste af `{ "fra", "tid", "tekst" }`) i stedet for `fra`/`tid`/`tekst`.
- **word:** `titel` (filnavn), `overskrift`, `afsnit` (liste; et afsnit der starter med `## ` bliver en mellemrubrik)
- **chat:** `titel`, `hilsen` (fx "Godmorgen"), `kalender` (liste af `{ "tid", "titel" }`), `filer` (liste af filnavne)
- **powerpoint:** `titel` (filnavn), evt. `slides` – ellers vises en tom slide
- **excel:** `titel` (filnavn), `tabel`: `{ "kolonner": [...], "raekker": [[...], [...]] }`

### `valg` – vælg den bedste prompt
```json
{
  "type": "valg",
  "a": { "prompt": "Referat", "svar": "…" },
  "b": { "prompt": "Lav et kort referat i punktform …", "svar": "…" },
  "bedst": "b",
  "forklaring": "Hvorfor den ene er bedre."
}
```

### `byg` – byg prompten
Brikkerne trækkes op i prompten (eller man trykker på dem). Skriv dem i den
rækkefølge, de skal stå i den færdige prompt – på skærmen bliver de blandet.
`type` er `Hvem`, `Hvad`, `Format` eller `Tone` (styrer farven).
```json
{
  "type": "byg",
  "mail": { "fra": "Kirsten", "emne": "Forkert faktura", "tekst": ["Afsnit 1", "Afsnit 2"] },
  "brikker": [
    { "type": "Hvad", "tekst": "Skriv et svar, hvor du …" },
    { "type": "Hvem", "tekst": "Modtageren er …" },
    { "type": "Tone", "tekst": "Brug en venlig tone." },
    { "type": "Format", "tekst": "Hold svaret under seks linjer." }
  ],
  "svar": "Copilots svar, når prompten sendes.",
  "faerdig": "Flot! …"
}
```
`mail` er valgfri og vises over prompten som det, man skal svare på.

### `skyder` – før/efter
```json
{
  "type": "skyder",
  "prompt": "Gør min mail venligere og mere professionel.",
  "foer": "den rodede tekst",
  "efter": "Copilots forbedrede version",
  "faerdig": "Sådan! …"
}
```
Brug en tom linje (`\n\n`) for at lave nyt afsnit. `prompt` er valgfri.

### `fejl` – find fejlen
Copilots svar vises som sætninger. Brugeren sammenligner med kilden og trykker
på dem, der er forkerte.
```json
{
  "type": "fejl",
  "kilde": { "titel": "Mail fra Mette", "tekst": ["Afsnit 1", "Afsnit 2"] },
  "prompt": "Opsummer mailen",
  "saetninger": [
    { "tekst": "En sætning, der passer." },
    { "tekst": "En sætning med en fejl.", "forkert": true, "forklaring": "I mailen står der …" }
  ],
  "faerdig": "Godt fanget!"
}
```

### `skriv` – skriv din egen prompt
Brugeren skriver selv, og delene Hvad, Hvem, Format og Tone lyser op undervejs.
Med mindst tre dele vises det gode svar, ellers det tynde. Tjekket er simple
regler i browseren (ingen AI) og kan derfor tage fejl.
```json
{
  "type": "skriv",
  "situation": "En ny kollega starter mandag. Du vil have en **velkomstmail**.",
  "eksempel": "En god prompt, brugeren kan få vist",
  "svar": { "tyndt": "…", "godt": "…" }
}
```

### `sorter` – god idé eller tænk dig om
```json
{
  "type": "sorter",
  "ja": "God idé",
  "nej": "Tænk dig om",
  "kort": [ { "tekst": "…", "god": true, "forklaring": "…" } ]
}
```

### `quiz`
```json
{
  "type": "quiz",
  "spoergsmaal": "…?",
  "svar": ["Svar 1", "Svar 2", "Svar 3"],
  "rigtigt": 1,
  "forklaring": "…"
}
```
`rigtigt` tæller fra 0 – så `1` betyder det andet svar.
Uden `titel` bliver selve spørgsmålet overskriften (anbefalet).

### `goer-det`
`opgave` er slutningen på brugerens plan: "Når …, så **<opgave>**".
```json
{
  "type": "goer-det",
  "trin": ["Åbn …", "Klik på **Copilot**", "Sæt prompten ind"],
  "prompt": "Den prompt, der kopieres.",
  "opgave": "beder jeg Copilot om et referat af mødet"
}
```

### `tid`
```json
{ "type": "tid", "normalt": 20, "medCopilot": 5, "gangePrMaaned": 4 }
```
Besparelsen (her (20 − 5) × 4 = 60 min) lægges til brugerens samlede tal på forsiden.
Brugeren kan selv vælge antal gange om måneden, og så regnes der med det.
Den vises også på forløbets startskærm ("Kan spare dig …"), og under tallene
står, at det er et skøn. Sæt hellere tallene for lavt end for højt.
Valgfrit: `foerTekst` (i stedet for "Det tager normalt"), `normaltEtiket` og
`medEtiket` (i stedet for "Normalt" og "Med Copilot").

---

## Sådan tilføjer du en skærmoptagelse

Øvelserne på siden er forenklede og neutrale. Optagelsen er det eneste sted,
man ser **det rigtige program**, så kollegerne kan genkende knapperne, når de
selv skal gøre det. Vis derfor præcis den vej, øvelsen lærer dem – og intet andet.


1. Optag kort og lydløst – helst 10–20 sekunder, kun det vigtigste.
   (Windows: **Klippeværktøj** → **Optag**. Mac: **Cmd + Shift + 5**.)
2. Skjul rigtige navne, mails og kundedata, før du optager.
3. Gem som **mp4** (bedst) eller gif. Hold filen under ca. 3 MB, så den
   loader hurtigt på mobil.
4. Læg filen i mappen `media/` med **præcis** det filnavn, der står i
   forløbets `"fil"` – fx `media/teams-referat.mp4`.

Indtil filen findes, springer siden trinnet "Se det" over, så kollegerne ikke
ser noget, der ser ufærdigt ud. Vil du selv se, hvilke optagelser der mangler,
så tilføj `?rediger` til adressen, fx `…/andenpilot/?rediger#teams-referat`.
Så vises en stiplet pladsholder med filnavnet og en beskrivelse af, hvad
optagelsen skal vise.

## Nulstil eget fremskridt

Nederst på forsiden er der et **Start forfra**-link, når man har klaret mindst ét forløb.
