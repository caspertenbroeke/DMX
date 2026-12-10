"""Waar bestanden staan: de show van de gebruiker, en de meegeleverde web- en databestanden."""
import os
import sys

from . import NAAM

OUDE_NAAM = "DMXDesk"            # zo heette de app eerst


def pakket_map():
    """Map van het dmxdesk-pakket, ook als de app met PyInstaller is ingepakt."""
    basis = getattr(sys, "_MEIPASS", None)
    if basis:
        return os.path.join(basis, "dmxdesk")
    return os.path.dirname(os.path.abspath(__file__))


def web_map():
    return os.path.join(pakket_map(), "web")


def data_bestand(naam):
    return os.path.join(pakket_map(), "data", naam)


def gebruikers_map():
    """Plek voor de show van deze gebruiker: %APPDATA%, ~/Library/Application Support of ~/.config."""
    def plek(naam):
        if sys.platform == "win32":
            return os.path.join(os.environ.get("APPDATA") or os.path.expanduser("~"), naam)
        if sys.platform == "darwin":
            return os.path.join(os.path.expanduser("~"), "Library", "Application Support", naam)
        basis = os.environ.get("XDG_CONFIG_HOME") or os.path.join(os.path.expanduser("~"), ".config")
        return os.path.join(basis, naam.lower())
    map_ = plek(NAAM)
    oud = plek(OUDE_NAAM)
    if not os.path.exists(map_) and os.path.isdir(oud):
        try:                       # de app heette eerst DMXDesk: show, Spotify-login en geleerde drops verhuizen mee
            os.rename(oud, map_)
        except OSError:
            map_ = oud
    os.makedirs(map_, exist_ok=True)
    return map_


def installer_taal():
    """De taal die bij het installeren gekozen is (de Windows-installer schrijft taal.ini naast de app), of None."""
    try:
        map_ = os.path.dirname(sys.executable) if getattr(sys, "frozen", False) else os.path.dirname(pakket_map())
        with open(os.path.join(map_, "taal.ini"), encoding="utf-8", errors="replace") as f:
            tekst = f.read().lower()
        return "en" if "english" in tekst else "nl" if "dutch" in tekst else None
    except OSError:
        return None


def systeem_taal():
    """De taal van het besturingssysteem: 'nl' bij Nederlands, anders 'en' (None als het niet te bepalen is)."""
    try:
        if sys.platform == "win32":
            import ctypes
            taal_id = ctypes.windll.kernel32.GetUserDefaultUILanguage()
            return "nl" if (taal_id & 0x3FF) == 0x13 else "en"      # 0x13 = Nederlands (LANG_DUTCH)
        import locale
        code = (locale.getlocale()[0] or os.environ.get("LANG") or "").lower()
        return ("nl" if code.startswith("nl") or code.startswith("dutch") else "en") if code else None
    except Exception:
        return None


def show_bestand():
    return os.environ.get("DMXDESK_SHOW") or os.path.join(gebruikers_map(), "show.json")
