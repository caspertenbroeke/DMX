#!/usr/bin/env python3
"""Bouwt de downloadbare LumiBeat-app voor dit besturingssysteem.

  pip install -r packaging/requirements-app.txt pyinstaller pillow
  python packaging/bouw.py [naam]

Het resultaat komt in dist/uitvoer/: een .zip (Windows), .dmg (macOS) of .tar.gz (Linux).
"""
import os
import platform
import shutil
import subprocess
import sys
import tarfile
import time
import zipfile

HIER = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HIER)
sys.path.insert(0, ROOT)
from dmxdesk import VERSIE  # noqa: E402

DIST = os.path.join(ROOT, "dist")
UIT = os.path.join(DIST, "uitvoer")


def run(*cmd, **kw):
    print("+", " ".join(cmd), flush=True)
    subprocess.run(cmd, check=True, **kw)


def versiebestand():
    """Windows-bestandsinfo voor LumiBeat.exe: productnaam en versie (nodig voor code signing via SignPath)."""
    d = [int(x) for x in (VERSIE.split(".") + ["0", "0", "0"])[:4]]
    pad = os.path.join(ROOT, "build", "versie-info.txt")
    os.makedirs(os.path.dirname(pad), exist_ok=True)
    tekst = f"""VSVersionInfo(
  ffi=FixedFileInfo(filevers={tuple(d)}, prodvers={tuple(d)}, mask=0x3f, flags=0x0, OS=0x40004, fileType=0x1, subtype=0x0, date=(0, 0)),
  kids=[
    StringFileInfo([StringTable('040904B0', [
      StringStruct('CompanyName', 'LumiBeat'),
      StringStruct('FileDescription', 'LumiBeat'),
      StringStruct('FileVersion', '{VERSIE}'),
      StringStruct('InternalName', 'LumiBeat'),
      StringStruct('LegalCopyright', '(c) 2026 Casper ten Broeke - MIT License'),
      StringStruct('OriginalFilename', 'LumiBeat.exe'),
      StringStruct('ProductName', 'LumiBeat'),
      StringStruct('ProductVersion', '{VERSIE}')])]),
    VarFileInfo([VarStruct('Translation', [1033, 1200])])
  ]
)
"""
    with open(pad, "w", encoding="utf-8") as f:
        f.write(tekst)
    return pad


def main():
    naam = sys.argv[1] if len(sys.argv) > 1 else f"{sys.platform}-{platform.machine().lower()}"
    run(sys.executable, os.path.join(HIER, "maak_icoon.py"))
    os.environ["DMXDESK_VERSIE"] = VERSIE
    if sys.platform == "win32":
        os.environ["DMXDESK_VERSIEBESTAND"] = versiebestand()
    run(sys.executable, "-m", "PyInstaller", "--noconfirm", "--clean", "--distpath", DIST,
        "--workpath", os.path.join(ROOT, "build"), os.path.join(HIER, "dmxdesk.spec"))
    os.makedirs(UIT, exist_ok=True)
    basis = os.path.join(UIT, f"LumiBeat-{VERSIE}-{naam}")
    if sys.platform == "darwin":
        app = os.path.join(DIST, "LumiBeat.app")
        # ad-hoc ondertekenen: zonder handtekening meldt macOS dat de app 'beschadigd' is
        run("codesign", "--force", "--deep", "--sign", "-", app)
        dmg = basis + ".dmg"
        map_ = os.path.join(DIST, "dmg")
        shutil.rmtree(map_, ignore_errors=True)
        os.makedirs(map_)
        run("ditto", app, os.path.join(map_, "LumiBeat.app"))
        os.symlink("/Applications", os.path.join(map_, "Programma's"))
        for poging in range(4):      # hdiutil faalt soms met 'Resource busy'; dan even wachten en opnieuw
            try:
                run("hdiutil", "create", "-volname", "LumiBeat", "-srcfolder", map_, "-ov", "-format", "UDZO", dmg)
                break
            except subprocess.CalledProcessError:
                if poging == 3:
                    raise
                time.sleep(5)
        print("Klaar:", dmg)
    elif sys.platform == "win32":
        zipnaam = basis + ".zip"
        with zipfile.ZipFile(zipnaam, "w", zipfile.ZIP_DEFLATED) as z:
            for wortel, _, bestanden in os.walk(os.path.join(DIST, "LumiBeat")):
                for b in bestanden:
                    pad = os.path.join(wortel, b)
                    z.write(pad, os.path.relpath(pad, DIST))
        print("Klaar:", zipnaam)
    else:
        tarnaam = basis + ".tar.gz"
        with tarfile.open(tarnaam, "w:gz") as t:
            t.add(os.path.join(DIST, "LumiBeat"), arcname="LumiBeat")
        print("Klaar:", tarnaam)


if __name__ == "__main__":
    main()
