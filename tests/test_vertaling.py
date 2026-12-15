"""Elke Nederlandse tekst in de interface moet een Engelse vertaling hebben (taal-en.js).
haal_teksten.py haalt de teksten uit de JS/HTML (met {0} voor ingevulde waarden), check.mjs laat ze door de
echte vertaallaag (taal.js) lopen. Overgeslagen zonder Node."""
import json
import shutil
import subprocess
import sys
from pathlib import Path

import pytest

HIER = Path(__file__).parent
WEB = HIER.parent / "dmxdesk" / "web"

# bekende valse meldingen: klassenamen, code, of teksten die bij het tonen anders opgeknipt worden (en dan wel vertaald)
TOEGESTAAN = {
    "scherm aan", "+ st.naam +", 'os2l_button "naam"', "{0} lamp{1} ingesteld{2}.",
    "Nog geen scènes. Maak ze op de computer (of via", "{0} Op deze computer zelf is nooit een pincode nodig.",
}


@pytest.mark.skipif(not shutil.which("node"), reason="Node niet beschikbaar")
def test_alle_teksten_hebben_een_engelse_vertaling(tmp_path):
    kandidaten, missend = tmp_path / "kandidaten.json", tmp_path / "missend.txt"
    subprocess.run([sys.executable, str(HIER / "vertaling" / "haal_teksten.py"), str(WEB), str(kandidaten)], check=True,
                   capture_output=True)
    r = subprocess.run(["node", str(HIER / "vertaling" / "check.mjs"), str(WEB / "js" / "taal.js"), str(kandidaten),
                        str(missend)], capture_output=True, text=True)
    assert r.returncode == 0, r.stderr
    fout = [regel for regel in missend.read_text(encoding="utf-8").splitlines()
            if regel and regel.split("\t")[1] not in TOEGESTAAN]
    assert not fout, "Onvertaald:\n" + "\n".join(fout)
    assert json.loads(kandidaten.read_text(encoding="utf-8"))       # er zijn wel teksten gevonden


# teksten die pas tijdens het tonen ontstaan (gevonden in de bugronde van 15 dec 2026)
BUGRONDE = ["AUTO-SHOW (AAN)", "(volgt het effect)", "Kanalen", "Belangrijk:", "Plek links→rechts / achter→voor",
            "Losse kanalen kun je instellen als alle gekozen lampen hetzelfde profiel hebben.",
            "Gebruikt door: geen lampen. Zet per kanaal wat het doet (zie de handleiding van de lamp).",
            "Generiek Dimmer + RGB 4 kanalen",
            "Via het netwerk naar een Art-Net-node. Leeg IP-adres = broadcast naar het hele netwerk. Art-Net-universes tellen vanaf 0.",
            "Via het netwerk (E1.31). Leeg IP-adres = multicast. sACN-universes tellen vanaf 1."]


@pytest.mark.skipif(not shutil.which("node"), reason="Node niet beschikbaar")
def test_teksten_uit_de_bugronde_vertaald(tmp_path):
    kandidaten, missend = tmp_path / "k.json", tmp_path / "m.txt"
    kandidaten.write_text(json.dumps({t: "bugronde" for t in BUGRONDE}), encoding="utf-8")
    r = subprocess.run(["node", str(HIER / "vertaling" / "check.mjs"), str(WEB / "js" / "taal.js"), str(kandidaten),
                        str(missend)], capture_output=True, text=True)
    assert r.returncode == 0, r.stderr
    assert not missend.read_text(encoding="utf-8").strip(), missend.read_text(encoding="utf-8")
