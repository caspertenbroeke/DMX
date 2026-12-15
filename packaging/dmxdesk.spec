# PyInstaller-recept voor LumiBeat. Bouwen: python packaging/bouw.py
import os
import sys

ROOT = os.path.abspath(os.path.join(SPECPATH, ".."))
PKG = os.path.join(ROOT, "dmxdesk")
IS_MAC, IS_WIN = sys.platform == "darwin", sys.platform == "win32"
ICOON = os.path.join(SPECPATH, "icoon.ico" if IS_WIN else "icoon.png")

datas = [(os.path.join(PKG, "web"), "dmxdesk/web"), (os.path.join(PKG, "data"), "dmxdesk/data")]
# Spotify-speaker: dmxdesk-spotify (map spotify-speaker/, bouwen met: cargo build --release --locked)
SPEAKER = os.environ.get("DMXDESK_SPEAKER_BOUW") or os.path.join(
    ROOT, "spotify-speaker", "target", "release", "dmxdesk-spotify.exe" if IS_WIN else "dmxdesk-spotify")
binaries = [(SPEAKER, "dmxdesk/bin")] if os.path.isfile(SPEAKER) else []
# "Muziek op deze computer" (alleen Windows): lumibeat-opname, gebouwd in dezelfde map als de speaker
OPNAME = os.path.join(os.path.dirname(SPEAKER), "lumibeat-opname.exe")
if IS_WIN and os.path.isfile(OPNAME):
    binaries.append((OPNAME, "dmxdesk/bin"))
print("Opname (muziek op deze computer):", OPNAME if IS_WIN and os.path.isfile(OPNAME) else "niet meegenomen")
print("Spotify-speaker:", SPEAKER if binaries else "NIET gevonden - de app wordt gebouwd zonder Spotify-speaker")
verborgen = ["serial.tools.list_ports", "mido.backends.rtmidi", "qrcode.image.svg"]
try:                                   # Virtual DJ (OS2L) vindt LumiBeat via zeroconf
    from PyInstaller.utils.hooks import collect_submodules
    verborgen += collect_submodules("zeroconf") + ["ifaddr"]
except Exception:
    pass

a = Analysis(
    [os.path.join(SPECPATH, "start.py")],
    pathex=[ROOT],
    binaries=binaries,
    datas=datas,
    hiddenimports=verborgen,
    excludes=["tkinter", "PIL", "matplotlib", "PyQt5", "PyQt6", "PySide2", "PySide6", "IPython", "pytest"],
    noarchive=False,
)
pyz = PYZ(a.pure)
exe = EXE(
    pyz, a.scripts, [],
    exclude_binaries=True,
    name="LumiBeat",
    console=not (IS_MAC or IS_WIN),   # Linux: in een terminal, met de browser als scherm
    icon=ICOON,
    version=os.environ.get("DMXDESK_VERSIEBESTAND") if IS_WIN else None,   # Windows-bestandsinfo (naam + versie)
    codesign_identity=None,
)
coll = COLLECT(exe, a.binaries, a.datas, name="LumiBeat")

if IS_MAC:
    app = BUNDLE(
        coll,
        name="LumiBeat.app",
        icon=ICOON,
        bundle_identifier="nl.dmxdesk.app",
        info_plist={
            "CFBundleName": "LumiBeat",
            "CFBundleDisplayName": "LumiBeat",
            "CFBundleShortVersionString": os.environ.get("DMXDESK_VERSIE", "2.0.0"),
            "NSHighResolutionCapable": True,
            "NSMicrophoneUsageDescription": "LumiBeat luistert naar de muziek om de lichtshow op de beat te laten lopen.",
            "NSLocalNetworkUsageDescription": "LumiBeat stuurt licht via het netwerk (Art-Net/sACN), laat je telefoon "
                                              "meebedienen en verschijnt in Spotify als speaker.",
            "NSBonjourServices": ["_spotify-connect._tcp", "_os2l._tcp"],
            "LSApplicationCategoryType": "public.app-category.music",
            # geen App Nap: anders remt macOS de app op de achtergrond af en hapert/stopt de Spotify-muziek
            "NSAppSleepDisabled": True,
        },
    )
