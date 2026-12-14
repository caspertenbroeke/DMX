# Plannen volgende release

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
| **rekordbox / Serato / Traktor** | Later. Ook daar staat het bestand op de schijf, en rekordbox heeft zelf al een frase-analyse. Uitzoeken hoe je ziet wat er geladen is. | Later |
| **Eigen muziek in LumiBeat** (map of playlist afspelen) | Het bestand is er al | Ja |
| **Microfoon / line-in** (DJ die we niet kunnen uitlezen) | Vooruitkijken kan niet. Wel: grafiek van de afgelopen minuut, plus het frase-raster als voorspelling ("drop waarschijnlijk over 12 s"). Later misschien nummerherkenning. | Alleen een voorspelling |

Kan Spotify niet (geen Premium, een DJ draait), dan is **Virtual DJ** de beste route: daar zie je vooraf het hele nummer, en zelfs het volgende.

### Uitzoeken
- Werkt de Network Control-plugin van Virtual DJ op de gratis versie, en kun je ermee vragen welk bestand op welk deck staat?

## Nog open uit de bugjacht (lage prioriteit)
- Een opbouw zet soms lampen aan die een scène op dim 0 heeft staan.
- "Volgende" in de laatste 7 seconden van een nummer slaat er twee over.
- Twee keer tegelijk opstarten wordt niet voorkomen.
- Time-outs op de SSE-verbinding.
