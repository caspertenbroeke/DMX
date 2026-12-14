"""Melding bij een nieuwe versie: bij de start en daarna elke 24 uur vraagt LumiBeat op de achtergrond bij GitHub
welke versie de nieuwste is. Fouten (offline, GitHub traag) worden stil genegeerd en de start wacht er nooit op.

Uit te zetten bij Instellingen. In de Microsoft Store-versie gebeurt het nooit (de Store werkt de app zelf bij)."""
import json
import os
import re
import sys
import threading
import urllib.request

from . import NAAM, VERSIE

URL = "https://api.github.com/repos/caspertenbroeke/DMX/releases/latest"
DOWNLOAD = "https://lumibeat.nl"
ELKE = 24 * 3600
STORE_VLAG = "store.vlag"        # dit bestand zet packaging/maak_msix.py naast LumiBeat.exe in het Store-pakket


def versie_tuple(tekst):
    """'v2.10.0' → (2, 10, 0). Alles wat geen getal is, telt niet mee; onleesbaar → ()."""
    m = re.match(r"\s*[vV]?(\d+(?:\.\d+)*)", str(tekst or ""))
    return tuple(int(x) for x in m.group(1).split(".")) if m else ()


def is_nieuwer(nieuw, huidig=VERSIE):
    a, b = versie_tuple(nieuw), versie_tuple(huidig)
    if not a or not b:
        return False
    n = max(len(a), len(b))
    return a + (0,) * (n - len(a)) > b + (0,) * (n - len(b))


def is_store():
    """Draait dit de Microsoft Store-versie (MSIX)? Dan nooit zelf naar updates zoeken."""
    if sys.platform != "win32" and not os.environ.get("LUMIBEAT_STORE_TEST"):
        return False
    map_ = os.path.dirname(os.path.abspath(sys.executable))
    return os.path.isfile(os.path.join(map_, STORE_VLAG)) or "\\windowsapps\\" in map_.lower()


def nieuwste_versie(timeout=5.0):
    """Het versienummer van de nieuwste release op GitHub, of None (offline, fout, geen release)."""
    try:
        req = urllib.request.Request(URL, headers={"User-Agent": f"{NAAM}/{VERSIE}",
                                                   "Accept": "application/vnd.github+json"})
        with urllib.request.urlopen(req, timeout=timeout) as r:
            tag = json.loads(r.read().decode("utf-8")).get("tag_name")
        return str(tag).lstrip("vV") if tag and versie_tuple(tag) else None
    except Exception:
        return None


class UpdateCheck:
    def __init__(self, engine, ophalen=nieuwste_versie):
        self.engine, self.ophalen = engine, ophalen
        self.nieuw = None
        self.stoppen = threading.Event()
        engine.extra_status["update"] = self.status

    def aan(self):
        return not is_store() and self.engine.data["instellingen"].get("update_check", True) is not False

    def controleer(self):
        if not self.aan():
            return None
        v = self.ophalen()
        if v and is_nieuwer(v):
            self.nieuw = v
        return self.nieuw

    def status(self):
        """Voor de balk bovenin: de nieuwe versie, tenzij die al weggeklikt is of de check uit staat."""
        if not self.nieuw or not self.aan():
            return None
        if self.engine.data["instellingen"].get("update_genegeerd") == self.nieuw:
            return None
        return {"versie": self.nieuw, "url": DOWNLOAD}

    def start(self):
        if is_store():
            return self
        threading.Thread(target=self._lus, daemon=True, name="update-check").start()
        return self

    def _lus(self):
        while not self.stoppen.is_set():
            try:
                self.controleer()
            except Exception:
                pass
            self.stoppen.wait(ELKE)
