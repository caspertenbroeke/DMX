import json
import sys
import threading
import urllib.request

from dmxdesk import updates
from dmxdesk.bibliotheek import Bibliotheek
from dmxdesk.engine import Engine
from dmxdesk.server import App, maak_server
from dmxdesk.updates import UpdateCheck, is_nieuwer, versie_tuple


def test_versievergelijking():
    assert versie_tuple("v2.10.0") == (2, 10, 0) and versie_tuple("2.2.1") == (2, 2, 1)
    assert is_nieuwer("2.10.0", "2.9.1") and is_nieuwer("v2.2.1", "2.2.0") and is_nieuwer("3", "2.9.9")
    assert not is_nieuwer("2.2.1", "2.2.1") and not is_nieuwer("2.2", "2.2.0") and not is_nieuwer("v2.1.9", "2.2.0")
    assert not is_nieuwer("onzin", "2.2.0") and not is_nieuwer(None, "2.2.0") and not is_nieuwer("", "2.2.0")


def test_offline_geeft_geen_crash(monkeypatch):
    monkeypatch.setattr(updates, "URL", "http://127.0.0.1:9/geen-server")       # niemand luistert
    assert updates.nieuwste_versie(timeout=1) is None
    def kapot(*a, **k):
        raise OSError("geen internet")
    monkeypatch.setattr(urllib.request, "urlopen", kapot)
    e = Engine(None)
    u = UpdateCheck(e)
    assert u.controleer() is None and e.status_info()["update"] is None


def test_melding_wegklikken_en_uitzetten():
    e = Engine(None)
    app = App(e, Bibliotheek())
    srv = maak_server(app, 0)
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    basis = f"http://127.0.0.1:{srv.server_address[1]}"
    def post(pad, data):
        req = urllib.request.Request(basis + pad, data=json.dumps(data).encode(), headers={"Content-Type": "application/json"})
        with urllib.request.urlopen(req, timeout=5) as r:
            return r.status
    try:
        u = UpdateCheck(e, ophalen=lambda: "99.0.0")
        assert u.controleer() == "99.0.0"
        assert e.status_info()["update"]["versie"] == "99.0.0"
        assert post("/api/update", {"negeer": "99.0.0"}) == 200            # sluitknop: deze versie niet meer melden
        assert e.status_info()["update"] is None
        u.nieuw = None
        u.ophalen = lambda: "99.1.0"                                         # een nóg nieuwere versie wel weer melden
        u.controleer()
        assert e.status_info()["update"]["versie"] == "99.1.0"
        assert post("/api/update", {"check": False}) == 200                 # Instellingen → Updates: Uit
        assert e.status_info()["update"] is None
        with urllib.request.urlopen(basis + "/api/state", timeout=5) as r:
            assert json.loads(r.read())["instellingen"]["update_check"] is False
    finally:
        app.stoppen.set()
        srv.shutdown()


def test_store_versie_checkt_niet(monkeypatch, tmp_path):
    (tmp_path / updates.STORE_VLAG).write_text("Microsoft Store\n")
    monkeypatch.setattr(sys, "executable", str(tmp_path / "LumiBeat.exe"))
    monkeypatch.setenv("LUMIBEAT_STORE_TEST", "1")
    assert updates.is_store()
    gevraagd = []
    e = Engine(None)
    u = UpdateCheck(e, ophalen=lambda: gevraagd.append(1) or "99.0.0")
    assert u.controleer() is None and not gevraagd
    u.start()
    assert not any(t.name == "update-check" for t in threading.enumerate())
    assert e.status_info()["update"] is None


def test_msix_bouw_schrijft_de_store_vlag():
    from pathlib import Path
    bron = (Path(__file__).parent.parent / "packaging" / "maak_msix.py").read_text(encoding="utf-8")
    assert f'"{updates.STORE_VLAG}"' in bron
