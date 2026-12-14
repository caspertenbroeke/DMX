"""Tests van de echte interface in een browser (Playwright via Node). Overgeslagen als Node/Playwright ontbreekt."""
import shutil
import subprocess
import threading
from pathlib import Path

import pytest

from dmxdesk.bibliotheek import Bibliotheek
from dmxdesk.engine import Engine
from dmxdesk.server import App, maak_server
from test_bibliotheek import QXF

HIER = Path(__file__).parent


def _playwright():
    if not shutil.which("node"):
        return False
    return subprocess.run(["node", "-e", "require('playwright')"], capture_output=True).returncode == 0


pytestmark = pytest.mark.skipif(not _playwright(), reason="Node met Playwright niet beschikbaar")


@pytest.fixture
def server(tmp_path):
    e = Engine(str(tmp_path / "show.json"))
    app = App(e, Bibliotheek())
    srv = maak_server(app, 0)
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    yield f"http://127.0.0.1:{srv.server_address[1]}", e
    app.stoppen.set()
    srv.shutdown()


def test_uitgangen_lampen_en_import_opslaan(server, tmp_path):
    basis, e = server
    qxf = tmp_path / "Testmerk-Spot-7.qxf"
    qxf.write_text(QXF, encoding="utf-8")
    r = subprocess.run(["node", str(HIER / "ui" / "opslaan.js"), basis, str(qxf)], capture_output=True, text=True,
                       timeout=120)
    assert r.returncode == 0, r.stdout + r.stderr
    assert any(u["soort"] == "artnet" for u in e.data["uitgangen"])
