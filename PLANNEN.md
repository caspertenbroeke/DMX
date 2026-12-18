# Plannen volgende release

## Twee modi, automatisch gekozen (de basis voor alles hieronder)

LumiBeat is er voor beide groepen gebruikers en kiest zelf:

| Situatie | Modus | Herkenning |
|---|---|---|
| Spotify, Apple Music, YouTube enz. op de computer (thuis, feest, tent) | **Vertraagd:** LumiBeat hoort de muziek eerst en speelt hem een paar seconden later af. Het licht weet vooraf wat er komt. | Er speelt muziek in een app op de computer |
| DJ met Virtual DJ, rekordbox, Traktor, CDJ's | **Live, niet vertraagd:** beat via OS2L, Ableton Link of Pro DJ Link. Vooruitkijken via de song-analyse van het nummer dat op het deck staat. | Er is een DJ-koppeling verbonden |

- Automatisch: zodra er een DJ-koppeling is, gaat LumiBeat naar live. Valt die weg, dan terug naar vertraagd of meeluisteren.
- Bij Geluid zelf vast te zetten.
- De Spotify-speaker blijft bestaan voor accounts die Spotify nog toelaat, maar is geen basis meer.

## ⚠️ Spotify-speaker werkt niet voor nieuwere Spotify-accounts (hoogste prioriteit)

Spotify geeft sinds 2024/2025 nieuwere accounts geen sleutels meer om muziek te ontsleutelen op externe speakers zoals de onze (librespot). Het gaat om alle versies van librespot, en er is geen oplossing of workaround bekend (librespot issue #1649). Spotify zegt dat deze apparaten worden uitgefaseerd: alleen accounts die het afgelopen jaar zo'n speaker gebruikten, werken nog. Oudere accounts (zoals dat van Casper) werken voorlopig nog, maar dat kan ook stoppen.

Gevolg: de speaker verbindt wel, maar Spotify slaat elk nummer over (gezien bij Philipp, M1-Mac, account uit Duitsland).

### Al gedaan (2.2.1)
- Duidelijke melding bij Geluid zodra Spotify de sleutel weigert, met het advies om mee te luisteren via de geluidskaart.

### Plan
1. **Meeluisteren naar het geluid van de computer zelf, zonder extra software.**
   - Windows: WASAPI-loopback (kan al via [Loopback]-apparaten; nog duidelijker aanbieden).
   - Mac: Core Audio "process tap" (macOS 14.2+), zodat BlackHole niet meer nodig is.
   - Eén knop: "Luister naar Spotify op deze computer".
2. **Vooruitkijken zonder Spotify-speaker: "Muziek op deze computer (met vertraging)".** Spotify (of elke andere app) speelt stil af naar LumiBeat, en LumiBeat speelt hem een paar seconden later af via de speakers. Het licht weet dan vooraf wat er komt, net als nu met de speaker. Het analyseren en vertraagd afspelen zit al in de app (Doorgever); alleen de bron is nieuw. Voorwaarde: je mag het origineel niet óók horen.
   - **Mac (macOS 14.2+):** Core Audio "process tap" vangt het geluid van één app op en dempt die app tegelijk. Geen extra software. Oudere Macs: BlackHole.
   - **Windows: GETEST op Caspers laptop (15 dec 2026) → route A2 werkt.**
     - Process loopback vangt het geluid ná het app-volume op: mute of volume 0 geeft stilte (route A valt af).
     - Spotify op 0,1 % in de volumemixer (onhoorbaar, -60 dB) komt wél volledig nauwkeurig binnen: de verhouding is exact -60,2 dB en 0 % van de samples staat op het 16-bit-raster, dus Windows mengt in float.
     - LumiBeat versterkt het opgevangen geluid ×1000 en speelt het vertraagd af. Geen extra software nodig.
     - Testprogramma: tools/audiotest.
     - **Luistertest (15 dec 2026):** opname van Spotify op 0,1 % ×1000 versterkt klinkt volgens Casper "exact hetzelfde als het origineel".
     - **Volume (18 dec 2026, 2.3.1):** de versterking is oud volume in de volumemixer ÷ 0,1 %, en het LumiBeat-volume staat neutraal (100). Daarvoor klonk het via LumiBeat ~4 dB harder en feller dan Spotify zelf (video van een gebruiker).
     - Nog regelen: het app-volume van Spotify bij het afsluiten of na een crash altijd terugzetten, en Spotify-processen die later starten ook meenemen.
   - **Windows, route A (voorkeur):** "process loopback" (Windows 10 2004+ / 11) vangt alleen Spotify op, en LumiBeat zet Spotify zelf op stil in de volumemixer. Onbekend: vangt Windows het geluid vóór of ná het app-volume op? **Eerst testen met een klein testprogramma op Caspers laptop.** Te bouwen in het Rust-hulpprogramma (bijvoorbeeld de wasapi-crate).
   - **Windows, route B (als A niet werkt):** Spotify via de volumemixer naar een andere uitgang sturen (VB-Cable, gratis, door de gebruiker zelf geïnstalleerd), met een installatiehulp.
   - **Windows, route C (afgevallen):** een eigen virtuele geluidskaart (driver); ondertekenen is te duur en te veel werk.
   - **Nadelen:** pauze en volgende nummer reageren pas na de vertraging (anders dan bij de speaker), en het is niet bruikbaar voor DJ's (die moeten live horen; voor hen meeluisteren zonder vertraging, of Virtual DJ / Ableton Link).
   - **Voordeel:** het werkt met elke app (YouTube, Apple Music, Tidal enz.) en met elk Spotify-account.
   - **Volgorde:** testprogramma voor Windows route A → Mac process tap → één knop bij Geluid → Windows route A of B.
   - **Eis van Casper: alles gaat automatisch.** Extra software mag, maar de gebruiker hoeft er zelf niets voor te doen.
     - Mac 14.2+: niets nodig. Oudere Mac: LumiBeat installeert BlackHole zelf (GPL-3, mag mee). macOS vraagt daarbij eenmalig het wachtwoord; dat is niet te omzeilen.
     - Windows route A: niets nodig (daarom eerst testen).
     - Windows route B: de installer installeert een virtuele geluidskabel mee. De installer vraagt al om beheerdersrechten.
       - VB-Cable meeleveren mag alleen met een licentie van VB-Audio (prijs uitzoeken).
       - Alternatief: een open-source virtuele audiodriver, mits ondertekend (uitzoeken welke).
     - Microsoft Store: daar mogen geen drivers geïnstalleerd worden, dus alleen route A.
3. **Song-analyse los van Spotify maken:** Virtual DJ, Ableton Link, Pro DJ Link en eigen muziek worden belangrijker (zie hieronder).
4. **Website en teksten:** eerlijk vermelden dat de Spotify-speaker alleen werkt met accounts die Spotify toelaat. Meeluisteren werkt altijd.
5. **Volgen:** librespot PR #1869 en issue #1649 in de gaten houden.

## Lichtplan

Je kiest een ruimte en zegt welke lampen je hebt. LumiBeat tekent waar ze het beste kunnen hangen en zet alles daarna klaar in de app.

### 1. Ruimte kiezen
- **Soort ruimte:** tent, carnavalswagen, zaal/café of buiten-podium.
- **Afmetingen:** lengte, breedte en hoogte.
- **Vaste punten:**
  - waar de DJ, het podium en de bar staan;
  - waar de ingang is;
  - bij een tent: de palen;
  - bij een wagen: de bovenkant en de zijkanten.

### 2. Lampen opgeven
- Per soort het aantal en, als je dat weet, het model. Modellen komen uit de profielbibliotheek.
- De soorten zijn par, LED-bar, movinghead, strobe, laser, blinder en rook.
- Een lamp die er niet tussen staat, voeg je toe met de lampenhulp.

### 3. Voorstel van LumiBeat
Regels per soort lamp:

| Soort | Waar | Waarom |
|---|---|---|
| Par | Gelijk verdeeld over de voor- en zijtruss | Alles egaal gekleurd |
| Movinghead | In paren, symmetrisch rond de DJ of op de achtertruss | Spiegelbewegingen |
| LED-bar | Op de vloer voor de DJ-booth, of als lijn | Beweging op ooghoogte |
| Lijn (bal) | Dwars of in de lengte door de tent | De bal vliegt echt door de zaal |
| Strobe en blinder | In het midden, gericht op het publiek | Maximaal effect bij een drop |
| Laser | Hoog achter de DJ | Veilig: niet op ooghoogte |
| Rook | Laag achter of naast de DJ | Bundels zichtbaar maken |

- Elke ruimtesoort krijgt zijn eigen indeling. Een wagen zet de lampen bijvoorbeeld langs de rand en bovenop, een zaal rond de dansvloer.
- Te veel lampen voor de ruimte, of geen plek voor een lamp, geeft een melding (geen koopadvies).

### 4. Aanpassen
- **Bovenaanzicht:** lampen en truss verslepen. Groepen en volgorde passen zich vanzelf aan.
- **3D-voorbeeld:**
  - de ruimte met truss en lampen;
  - lichtbundels die live meebewegen met de show;
  - het voorbeeld werkt ook zonder lampen.

### 5. Toepassen in de app
- Automatisch patchen: DMX-adressen in de volgorde waarin de kabel doorloopt.
- Het podiumscherm neemt de posities uit de plattegrond over.
- Groepen worden vanzelf gemaakt: links/rechts, voor/achter, de lijn en spiegelparen. Zo kloppen effecten zoals de bal fysiek.
- Het lichtplan wordt in de show opgeslagen.

### 6. Opbouwlijst (printen of op de telefoon)
- Per plek staat erbij welke lamp er hangt, met:
  - het DMX-adres;
  - de stand van de DIP-switch;
  - de kanaalmode.
- Daarnaast de volgorde om de DMX-kabel door te lussen.
- Afvinken tijdens het opbouwen.

### Volgorde van bouwen
1. Datamodel, voorstel-regels, bovenaanzicht en toepassen in de app.
2. Opbouwlijst.
3. 3D-voorbeeld met live bundels. Three.js wordt meegeleverd, zodat het ook offline werkt.

## Song-analyse (preview van het hele nummer)

Idee van een Duitse lichttechnicus die zijn lampen zelf met de hand bestuurt (Daslight). Hij kent de nummers niet en wil op het scherm zien wanneer de opbouw en de drop komen, zodat hij op tijd klaarstaat. LumiBeat hoeft zijn lichttafel niet aan te sturen; het is alleen een visuele preview.

### Wat je ziet
- **Energiegrafiek van het hele nummer**, met een lijn voor "nu" die meeloopt.
- **Delen benoemd** (intro, opbouw, drop, break, outro), met een aftelling naar de volgende drop.
- **Frase-raster** van 8, 16 en 32 maten: drops vallen bijna altijd op zo'n grens.
- **Preview-modus zonder DMX:** alleen visualiseren, voor technici met een eigen lichttafel (Daslight, grandMA, Chamsys en dergelijke). Ook op een tweede scherm schermvullend, en op de telefoon.
- **Bonus:** de auto-show weet dan precies waar de drops zitten.

### Waar het nummer vandaan komt

| Bron | Hoe LumiBeat het hele nummer kent | Vooraf? |
|---|---|---|
| **Spotify** (LumiBeat-speaker) | Nu 8 s vooruit. Uitzoeken of de speaker het hele nummer meteen kan ophalen en analyseren. | Ja, als dat lukt; anders 8 s |
| **Virtual DJ** | OS2L geeft alleen BPM en beat. Daarom ook uitlezen welk bestand op welk deck geladen is (via de Network Control-plugin, of het "now playing"-bestand en de database van Virtual DJ). LumiBeat analyseert dat mp3/wav-bestand zelf vanaf de schijf. | **Ja**, zodra het nummer op een deck staat, dus ook het volgende nummer |
| **CDJ's, rekordbox, Serato, Traktor, Denon** | Zie "Koppelen met alle DJ-programma's" hieronder. Met Pro DJ Link en StagelinQ zie je het nummer vooraf; bij de rest wordt dat uitgezocht. | Ja (CDJ, Denon), later de rest |
| **Eigen muziek in LumiBeat** (map of playlist afspelen) | Het bestand is er al | Ja |
| **Microfoon / line-in** (DJ die we niet kunnen uitlezen) | Vooruitkijken kan niet. Wel: grafiek van de afgelopen minuut, plus het frase-raster als voorspelling ("drop waarschijnlijk over 12 s"). Later misschien nummerherkenning. | Alleen een voorspelling |

Kan Spotify niet (geen Premium, een DJ draait), dan is **Virtual DJ** de beste route: daar zie je vooraf het hele nummer, en zelfs het volgende.

### Uitzoeken
- Werkt de Network Control-plugin van Virtual DJ op de gratis versie, en kun je ermee vragen welk bestand op welk deck staat?

## Koppelen met alle DJ-programma's

Doel: elk DJ-programma en elke DJ-set werkt. Zo goed als het programma toelaat, en anders altijd via de microfoon. LumiBeat kiest zelf de beste bron die het vindt; de gebruiker hoeft niets in te stellen.

### Lagen (van best naar basis)
1. **Directe koppeling:** exacte BPM en beat, het nummer dat speelt en het volgende nummer, met een song-analyse vooraf.
2. **Beat-koppeling:** exacte BPM en beat via het netwerk, maar zonder te weten welk nummer er speelt.
3. **Meeluisteren:** via microfoon of line-in uit de mixer. Werkt altijd, met elk programma of zelfs vinyl.

### Per programma

| Programma / apparatuur | Koppeling | Laag |
|---|---|---|
| **Virtual DJ** | OS2L (zit er al in), plus het geladen bestand uitlezen | 1 |
| **Pioneer CDJ / XDJ + rekordbox-USB** (standaard in clubs) | Pro DJ Link via het netwerk. Geeft het nummer, de BPM, de beat en rekordbox' eigen waveform en frase-analyse (intro, opbouw, drop). | 1 |
| **rekordbox** (laptop) | Ableton Link voor de beat. Uitzoeken: welk nummer geladen is (database, history-bestand of de Pro DJ Link-modus van rekordbox). | 2, later 1 |
| **Serato DJ** | Ableton Link. Uitzoeken: het "now playing"- of history-bestand voor het nummer. | 2, later 1 |
| **Traktor** | Ableton Link of MIDI clock. Uitzoeken: de "now playing"-broadcast of het history-bestand. | 2, later 1 |
| **djay Pro** | Ableton Link | 2 |
| **Mixxx** | Uitzoeken: Ableton Link of de controller-scripting | 2 |
| **Denon DJ (Engine)** | Uitzoeken: StagelinQ (netwerkprotocol van Denon, geeft nummer en beat) | 1 |
| **Ableton Live / andere muziekprogramma's** | Ableton Link | 2 |
| **Alles wat overblijft** (vinyl, onbekende software) | Microfoon / line-in | 3 |

### Volgorde van bouwen
1. **Ableton Link.** Eén koppeling, en meteen werken Traktor, Serato, rekordbox, djay en Ableton met exacte beat.
2. **Pro DJ Link**, voor CDJ's in clubs. Geeft ook de song-analyse vooraf.
3. **Per programma het geladen nummer uitlezen**, voor de song-analyse: Virtual DJ eerst, daarna rekordbox, Serato en Traktor.
4. **StagelinQ** voor Denon.

### In de app
- Een rij bij Geluid: **"Gevonden: Traktor via Ableton Link ✓"**, of "geen DJ-programma gevonden, ik luister mee via de microfoon".
- Werken er twee bronnen tegelijk, dan wint de beste. Valt de koppeling weg, dan schakelt LumiBeat vanzelf terug naar meeluisteren, zonder dat het licht stopt.

## Klaar voor professionele evenementen

Doel: LumiBeat wordt een betrouwbare assistent op pro-events. Het is geen vervanger van een grandMA, maar een slimme aanvulling.

### Rollen op een pro-event
- **Hulp voor de lichttechnicus:** song-analyse en een aftelling naar de drop, terwijl hij zelf stuurt (zie Song-analyse).
- **Automatische show** op een tweede stage, in een DJ-booth, een tent of een bar zonder lichtman.
- **Naast de grote tafel:** LumiBeat stuurt een deel van de lampen via Art-Net of sACN, de technicus de rest.

### Wat erbij moet
| Onderwerp | Wat | Waarom |
|---|---|---|
| **Zekerheid** | Back-up laptop die automatisch overneemt; waakhond die de app herstart; duidelijke meldingen als de DMX, de koppeling of de audio wegvalt. Het licht stopt nooit. | Pro's accepteren geen uitval |
| **sACN-prioriteit en merge** | Prioriteit per universe instellen (de grote tafel gaat voor), en HTP/LTP-merge met andere bronnen. | Veilig samenwerken met andere tafels |
| **Grote setups** | Testen met veel universes en honderden lampen (prestaties, 40 fps houden). | Bewijzen dat het schaalt |
| **GDTF-profielen** | GDTF-bestanden importeren, naast de Open Fixture Library. | Standaard bij pro-merken (Robe, Clay Paky, Martin enz.) |
| **Timecode** | SMPTE/LTC en MIDI timecode (MTC) ontvangen, en cues aan een tijd koppelen. | Vooraf geprogrammeerde shows op vaste nummers |
| **Pro DJ Link / Ableton Link** | Zie "Koppelen met alle DJ-programma's". | CDJ's staan in bijna elke club |
| **Vertrouwen** | Ondertekende installer (SignPath, loopt al); een handleiding; eerste gebruikers op echte events, met foto's en reacties op de website. | Pro's kiezen wat bewezen is |

### Volgorde
1. Zekerheid en meldingen, plus sACN-prioriteit (klein, maar belangrijk voor vertrouwen).
2. Pro DJ Link, samen met de song-analyse.
3. GDTF-import.
4. Testen met grote setups, dan timecode.
5. Handleiding en gebruikersverhalen op de website.

## Nog open uit de bugjacht (lage prioriteit)
- Een opbouw zet soms lampen aan die een scène op dim 0 heeft staan.
- "Volgende" in de laatste 7 seconden van een nummer slaat er twee over.
- Twee keer tegelijk opstarten wordt niet voorkomen.
- Time-outs op de SSE-verbinding.
