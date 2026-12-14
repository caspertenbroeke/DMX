#!/usr/bin/env python3
"""Maakt een MSIX-pakket van de Windows-app voor de Microsoft Store (na packaging/bouw.py windows).

  python packaging/maak_msix.py

De Store ondertekent het pakket zelf; dit pakket is dus niet ondertekend en is alleen bedoeld om in te dienen
in Partner Center. Resultaat in dist/store/:
  - LumiBeat-<versie>-store.msix     → indienen in Partner Center
  - LumiBeat-<versie>-msix-test.zip  → zelf testen zonder ondertekening (zie de uitleg in TESTEN.txt in de zip)

De Store-identiteit komt uit omgevingsvariabelen (in GitHub: Settings → Secrets and variables → Actions → Variables):
  MSIX_NAAM            Package/Identity/Name           (bijv. 12345Casper.LumiBeat)
  MSIX_PUBLISHER       Package/Identity/Publisher      (bijv. CN=1A2B3C4D-....)
  MSIX_PUBLISHER_NAAM  Package/Properties/PublisherDisplayName
Zonder die variabelen wordt de identiteit van LumiBeat in Partner Center gebruikt (Store ID 9NS545SFMPGK).
"""
import glob
import os
import shutil
import subprocess
import sys
import zipfile

from PIL import Image

HIER = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HIER)
sys.path.insert(0, ROOT)
from dmxdesk import VERSIE  # noqa: E402

DIST = os.path.join(ROOT, "dist")
APP = os.path.join(DIST, "LumiBeat")
LAYOUT = os.path.join(DIST, "msix-layout")
UIT = os.path.join(DIST, "store")

LOGO_MATEN = {"StoreLogo.png": (50, 50), "Square44x44Logo.png": (44, 44),
              "Square150x150Logo.png": (150, 150), "Wide310x150Logo.png": (310, 150)}

TESTEN = """LumiBeat als MSIX testen (zonder ondertekening)
==============================================

1. Windows-instellingen -> Systeem -> Voor ontwikkelaars -> zet "Ontwikkelaarsmodus" aan.
2. Pak deze zip uit, bijvoorbeeld naar C:\\LumiBeat-msix-test
3. Open PowerShell in die map en voer uit:
       Add-AppxPackage -Register .\\AppxManifest.xml
4. Start LumiBeat via het Startmenu en test: USB-DMX, microfoon/geluidskaart, Spotify-speaker,
   telefoon via QR-code, Art-Net/sACN.
5. Weer verwijderen: Startmenu -> rechtsklik op LumiBeat -> Verwijderen.

Dit is precies hoe de app in de Microsoft Store draait (zelfde pakket, alleen niet door Microsoft ondertekend).
"""


def versie4(v):
    """Store-versie: vier getallen, het laatste moet 0 zijn."""
    delen = [int(x) for x in v.split(".")[:3]]
    delen += [0] * (3 - len(delen))
    return ".".join(str(d) for d in delen) + ".0"


def logo(bron, pad, maat):
    w, h = maat
    canvas = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    zijde = min(w, h)
    icoon = Image.open(bron).convert("RGBA").resize((zijde, zijde), Image.LANCZOS)
    canvas.paste(icoon, ((w - zijde) // 2, (h - zijde) // 2), icoon)
    canvas.save(pad)


def makeappx():
    gevonden = sorted(glob.glob(r"C:\Program Files (x86)\Windows Kits\10\bin\10.*\x64\makeappx.exe"))
    if gevonden:
        return gevonden[-1]
    return shutil.which("makeappx") or sys.exit("makeappx.exe niet gevonden (Windows SDK nodig)")


def main():
    if not os.path.isfile(os.path.join(APP, "LumiBeat.exe")):
        sys.exit("Eerst de app bouwen: python packaging/bouw.py windows")
    shutil.rmtree(LAYOUT, ignore_errors=True)
    shutil.copytree(APP, LAYOUT)
    # vlag voor de app: dit is de Store-versie, dus niet zelf naar updates zoeken (de Store werkt de app bij)
    with open(os.path.join(LAYOUT, "store.vlag"), "w", encoding="utf-8") as f:
        f.write("Microsoft Store\n")
    assets = os.path.join(LAYOUT, "Assets")
    os.makedirs(assets, exist_ok=True)
    bron = os.path.join(HIER, "icoon.png")
    if not os.path.isfile(bron):
        subprocess.run([sys.executable, os.path.join(HIER, "maak_icoon.py")], check=True)
    for naam, maat in LOGO_MATEN.items():
        logo(bron, os.path.join(assets, naam), maat)

    waarden = {
        "NAAM": os.environ.get("MSIX_NAAM") or "CaspertenBroeke.LumiBeat",
        "PUBLISHER": os.environ.get("MSIX_PUBLISHER") or "CN=951353CC-A00D-411D-BA6A-D183C62CAE9B",
        "PUBLISHER_NAAM": os.environ.get("MSIX_PUBLISHER_NAAM") or "Casper ten Broeke",
        "VERSIE": versie4(VERSIE),
    }
    with open(os.path.join(HIER, "msix", "AppxManifest.xml"), encoding="utf-8") as f:
        manifest = f.read()
    for k, v in waarden.items():
        manifest = manifest.replace("{{" + k + "}}", v)
    with open(os.path.join(LAYOUT, "AppxManifest.xml"), "w", encoding="utf-8") as f:
        f.write(manifest)
    print("MSIX-identiteit:", waarden)

    os.makedirs(UIT, exist_ok=True)
    msix = os.path.join(UIT, f"LumiBeat-{VERSIE}-store.msix")
    subprocess.run([makeappx(), "pack", "/d", LAYOUT, "/p", msix, "/o"], check=True)
    print("Klaar:", msix)

    testzip = os.path.join(UIT, f"LumiBeat-{VERSIE}-msix-test.zip")
    with zipfile.ZipFile(testzip, "w", zipfile.ZIP_DEFLATED) as z:
        for wortel, _, bestanden in os.walk(LAYOUT):
            for b in bestanden:
                pad = os.path.join(wortel, b)
                z.write(pad, os.path.relpath(pad, LAYOUT))
        z.writestr("TESTEN.txt", TESTEN)
    print("Klaar:", testzip)


if __name__ == "__main__":
    main()
