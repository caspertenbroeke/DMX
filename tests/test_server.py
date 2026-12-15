import json
import threading
import urllib.request

import pytest

from dmxdesk.bibliotheek import Bibliotheek
from dmxdesk.engine import Engine
from dmxdesk.server import App, maak_server


@pytest.fixture
def server(tmp_path):
    e = Engine(str(tmp_path / "show.json"))
    app = App(e, Bibliotheek())
    srv = maak_server(app, 0)
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    basis = f"http://127.0.0.1:{srv.server_address[1]}"
    yield basis, e
    app.stoppen.set()
    srv.shutdown()


def get(url):
    with urllib.request.urlopen(url, timeout=5) as r:
        return r.status, r.read()


def post(url, data):
    req = urllib.request.Request(url, data=json.dumps(data).encode(), headers={"Content-Type": "application/json"})
    try:
        with urllib.request.urlopen(req, timeout=5) as r:
            return r.status, json.loads(r.read())
    except urllib.error.HTTPError as fout:
        return fout.code, json.loads(fout.read())


def test_paginas(server):
    basis, _ = server
    for pad in ("/", "/desk", "/instellingen", "/static/desk.css", "/static/js/main.js", "/static/js/tabs/live.js",
                "/manifest.webmanifest", "/static/icoon.svg"):
        assert get(basis + pad)[0] == 200, pad
    with pytest.raises(urllib.error.HTTPError):
        get(basis + "/static/../engine.py")


def test_api(server):
    basis, e = server
    status, body = get(basis + "/api/state")
    s = json.loads(body)
    assert status == 200 and s["fixtures"] and s["modi"]["kleur"]
    licht = json.loads(get(basis + "/api/state?deel=licht")[1])
    assert "fixtures" not in licht and "show" in licht
    assert post(basis + "/api/show", {"master": 40})[0] == 200
    assert e.data["show"]["master"] == 40
    assert post(basis + "/api/scene", {"actie": "opslaan", "naam": "Test", "inhoud": "effecten"})[0] == 200
    assert post(basis + "/api/scene", {"actie": "laden", "naam": "Test"})[0] == 200
    code, fout = post(basis + "/api/scene", {"actie": "laden", "naam": "Bestaat niet"})
    assert code == 400 and "bestaat niet" in fout["fout"]
    assert post(basis + "/api/hold", {"strobe": True})[0] == 200
    assert json.loads(get(basis + "/api/status")[1])["strobe"]
    code, r = post(basis + "/api/profiel-import", {"naam": "x.json", "inhoud": "geen json"})
    assert code == 400
    r = json.loads(get(basis + "/api/bibliotheek?zoek=chauvet")[1])
    assert r["totaal"] > 0
    export = json.loads(get(basis + "/api/export")[1])
    assert "Test" in export["scenes"]


def test_live_stream(server):
    basis, _ = server
    with urllib.request.urlopen(basis + "/api/live?monitor=1", timeout=5) as r:
        regel = r.readline()
    d = json.loads(regel[len(b"data: "):])
    assert "s" in d and "v" in d and len(d["f"]) == 512


def test_lijsten_opslaan_via_http(server):
    """Issue #1: Uitgangen en Patch sturen een lijst; dat gaf 'verwacht een JSON-object'."""
    basis, e = server
    uitgangen = [{"id": 1, "naam": "USB-DMX", "soort": "usb", "universe": 1, "poort": "auto", "aan": True},
                 {"id": 2, "naam": "Art-Net box", "soort": "artnet", "universe": 1, "ip": "192.168.1.50", "aan": True}]
    code, antwoord = post(basis + "/api/uitgangen", uitgangen)
    assert code == 200, antwoord
    assert [u["soort"] for u in e.data["uitgangen"]] == ["usb", "artnet"]

    fixtures = [dict(f) for f in e.data["fixtures"]]
    fixtures[0]["naam"] = "Par links"
    fixtures.append(dict(fixtures[1], id=99, naam="Nieuwe par", adres=200))
    code, antwoord = post(basis + "/api/fixtures", fixtures)
    assert code == 200, antwoord
    namen = [f["naam"] for f in e.data["fixtures"]]
    assert "Par links" in namen and "Nieuwe par" in namen

    code, antwoord = post(basis + "/api/faders", [{"id": 1, "naam": "Rook", "functie": "smoke", "fixtures": [], "waarde": 30}])
    assert code == 200, antwoord
    assert e.data["faders"][0]["waarde"] == 30

    # nog steeds streng: geen lijst, of een lijst met iets anders dan objecten → 400
    assert post(basis + "/api/uitgangen", {"soort": "usb"})[0] == 400
    assert post(basis + "/api/fixtures", [1, 2])[0] == 400
    assert post(basis + "/api/show", [1])[0] == 400


def test_elk_endpoint_met_de_body_van_de_frontend(server):
    """Bugronde: de bodies die dmxdesk/web/js echt stuurt. Geen enkele mag een serverfout (500) geven."""
    basis, e = server
    mh = next(f["id"] for f in e.data["fixtures"] if e.data["profielen"][f["profiel"]]["soort"] == "moving")
    verzoeken = [
        ("/api/actie", {"soort": "auto"}), ("/api/actie", {"soort": "blackout"}), ("/api/actie", {"soort": "blackout"}),
        ("/api/actie", {"soort": "freeze"}), ("/api/actie", {"soort": "freeze"}), ("/api/actie", {"soort": "scene_los"}),
        ("/api/actie", {"soort": "tempo", "arg": 2}), ("/api/tap", {}),
        ("/api/show", {"master": 80}), ("/api/show", {"groepen": {"Pars": 70}}), ("/api/show", {"kleur": {"modus": "regenboog"}}),
        ("/api/show", {"kleur": {"modus": "vast", "palet": ["#ff0000"]}}), ("/api/show", {"intensiteit": {"modus": "puls"}}),
        ("/api/show", {"energie": {"contrast": 65, "aan": True}}), ("/api/show", {"looks": {"modus": "wissel"}}),
        ("/api/show", {"lagen": {"Pars": {"eigen": True}}}), ("/api/show", {"lagen": {"Pars": {"kleur": {"snelheid": 2}}}}),
        ("/api/scene", {"actie": "opslaan", "naam": "Bugronde laag", "inhoud": "effecten", "laag": "Pars"}),
        ("/api/show", {"lagen": {"Pars": None}}), ("/api/show", {"max_beweging": 40}),
        ("/api/palet", {"palet": ["#ff0000", "#0000ff"]}), ("/api/palet", {"palet": None}),
        ("/api/programmer", {"fixtures": [mh], "waarden": {"pan": 30, "tilt": 40, "dim": 100}}),
        ("/api/programmer", {"actie": "wissen", "fixtures": [mh]}), ("/api/programmer", {"actie": "wissen"}),
        ("/api/beweging", {"fixture": mh, "waarden": {"pan_min": 10}}),
        ("/api/scene", {"actie": "opslaan", "naam": "Bugronde", "inhoud": "effecten"}),
        ("/api/scene", {"actie": "laden", "naam": "Bugronde"}), ("/api/scene", {"actie": "loslaten"}),
        ("/api/bal-cues", {"groep": "Pars", "beats": 16}), ("/api/cue", {"actie": "start", "naam": "Bal"}),
        ("/api/cue", {"actie": "volgende"}), ("/api/cue", {"actie": "vorige"}), ("/api/cue", {"actie": "pauze"}),
        ("/api/cue", {"actie": "stop"}), ("/api/scene", {"actie": "verwijderen", "naam": "Bugronde"}),
        ("/api/lichtman", {"actie": "opbouw"}), ("/api/lichtman", {"actie": "drop"}), ("/api/lichtman", {"actie": "vergeet"}),
        ("/api/fader", {"id": 1, "waarde": 50}), ("/api/zoek", {"fixture": mh}),
        ("/api/naam", {"naam": "Bugronde-show"}), ("/api/taal", {"taal": "en"}), ("/api/taal", {"taal": "nl"}),
        ("/api/update", {"check": False}), ("/api/update", {"check": True}), ("/api/update", {"negeer": "9.9.9"}),
        ("/api/pin", {"pin": ""}), ("/api/audio", {"aan": False, "apparaat": None}),
        ("/api/spotify", {"naam": "LumiBeat"}), ("/api/spotify", {"voorsprong": 6}),
        ("/api/midi", {"koppelingen": {}}), ("/api/lijn", {"aantal": 4, "profiel": "drgb_4", "groep": "Lijn"}),
        ("/api/patch-hulp", {"lampen": [{"soort": "par", "aantal": 2, "profiel": "drgb_4", "groep": "Pars", "y": 68}],
                             "vervangen": False}),
        ("/api/profielen", e.data["profielen"]), ("/api/cuelijsten", e.data["cuelijsten"]),
    ]
    fouten = []
    for pad, body in verzoeken:
        code, antwoord = post(basis + pad, body)
        # (in de test is er geen speaker, geluidskaart of MIDI: daar mag een 400 met uitleg komen)
        verwacht_400 = pad in ("/api/zoek", "/api/audio", "/api/spotify", "/api/midi") or body == {"actie": "vergeet"}
        if code >= 500 or (code >= 400 and not verwacht_400):
            fouten.append(f"{pad} {json.dumps(body)[:80]} → {code} {antwoord}")
    assert not fouten, "\n".join(fouten)
