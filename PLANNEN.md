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

## Nog open uit de bugjacht (lage prioriteit)
- Een opbouw zet soms lampen aan die een scène op dim 0 heeft staan.
- "Volgende" in de laatste 7 seconden van een nummer slaat er twee over.
- Twee keer tegelijk opstarten wordt niet voorkomen.
- Time-outs op de SSE-verbinding.
