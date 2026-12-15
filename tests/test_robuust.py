"""Reparaties uit de foutenjacht: deze dingen mogen nooit meer misgaan."""
import json
import threading
import time
import urllib.request

import pytest

from dmxdesk.bibliotheek import Bibliotheek
from dmxdesk.engine import Engine
from dmxdesk.server import App, maak_server


def test_kapotte_waarde_legt_de_show_niet_stil_en_wordt_niet_bewaard(tmp_path):
    e = Engine(str(tmp_path / "show.json"))
    e.wijzig_show({"kleur": 5, "master": "vol", "auto": 5, "intensiteit": {"snelheid": float("nan")},
                   "groepen": {"Pars": "x"}, "lagen": {"Pars": {"eigen": True, "intensiteit": {"lengte": "lang"}}}})
    e.actie("tempo", "nan")
    s = e.data["show"]
    assert isinstance(s["kleur"], dict) and s["master"] == 100 and isinstance(s["auto"], dict)
    assert s["intensiteit"]["snelheid"] == 1 and s["groepen"]["Pars"] == 100 and s["tempo_factor"] == 1
    e.render(time.time())                                    # rekent gewoon door
    e.opslaan()
    e2 = Engine(str(tmp_path / "show.json"))
    e2.render(time.time())


def test_tap_houdt_de_telling_vast_en_cuelijst_loopt_door():
    e = Engine(None)
    e.data["scenes"] = {"A": {"effecten": None, "vast": {}, "fade": 0, "kleur": ""},
                        "B": {"effecten": None, "vast": {}, "fade": 0, "kleur": ""}}
    e.data["cuelijsten"] = {"L": {"stappen": [{"scene": "A", "duur": 4, "fade": 0}, {"scene": "B", "duur": 4, "fade": 0}],
                                  "eenheid": "beats", "herhalen": True}}
    e.bpm_t0 = time.time() - 3600                               # draait al een uur
    e.cue_start("L")
    voor = e.beat(time.time())
    e.tap()
    assert abs(e.beat(time.time()) - voor) < 1.0                # de telling springt niet terug naar 0
    e.tap()                                                     # dubbel gedrukt (meteen weer): telt niet
    assert len(e.taps) == 1
    e.cue["start"] = e.beat(time.time()) + 100                  # klok sprong terug: stap begint gewoon opnieuw
    e.cue_bijwerken(time.time())
    assert 0 <= e.cue["verstreken"] < 1


def test_scene_bijwerken_met_lege_programmer_houdt_de_lampen():
    e = Engine(None)
    e.programmer = {"1": {"rood": 255}}
    e.scene_opslaan("Rood", "beide")
    e.programmer = {}
    e.scene_opslaan("Rood", "beide")                            # (knop Bijwerken / Bewaren)
    assert e.data["scenes"]["Rood"]["vast"] == {"1": {"rood": 255}}


def test_freeze_stopt_ook_de_auto_show_en_blackout_ook_de_faders():
    e = Engine(None)
    e.data["show"]["auto"]["aan"] = True
    e.bevroren = True
    voor = json.dumps(e.data["show"]["intensiteit"])
    for k in range(6):
        e.auto_stap(k * 40.0)
    assert json.dumps(e.data["show"]["intensiteit"]) == voor
    e.bevroren = False
    par = next(f for f in e.data["fixtures"] if f["naam"] == "Par 1")
    e.data["faders"] = [{"id": 2, "naam": "Dimmer", "functie": "dimmer", "fixtures": [], "waarde": 100}]
    e.data["show"]["blackout"] = True
    frame = e.render(time.time())[1]
    assert frame[par["adres"] - 1] == 0                         # dimmer: ook de fader is uit bij blackout
    e.data["show"]["blackout"] = False
    assert e.render(time.time())[1][par["adres"] - 1] == 255


def test_opslaan_met_reserve_en_halve_show_json_laadt_de_vorige(tmp_path):
    pad = str(tmp_path / "show.json")
    e = Engine(pad)
    e.zet_naam("Wagen")
    e.opslaan()
    e.zet_naam("Wagen 2")
    e.opslaan()                                                 # vorige versie blijft als .bak
    with open(pad, "w") as f:
        f.write('{"versie": 4, "naam": "Wag')                    # stroom weg tijdens het schrijven
    assert Engine(pad).data["naam"] == "Wagen"


@pytest.fixture
def server(tmp_path):
    e = Engine(str(tmp_path / "show.json"))
    app = App(e, Bibliotheek())
    srv = maak_server(app, 0)
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    yield f"http://127.0.0.1:{srv.server_address[1]}", e, app
    app.stoppen.set()
    srv.shutdown()


def stuur(url, ruw, kop=None):
    req = urllib.request.Request(url, data=ruw, headers={"Content-Type": "application/json", **(kop or {})})
    try:
        with urllib.request.urlopen(req, timeout=5) as r:
            return r.status
    except urllib.error.HTTPError as fout:
        return fout.code


def test_server_weigert_rommel_en_vreemde_websites(server):
    basis, e, app = server
    assert stuur(basis + "/api/show", b"[]") == 400                       # geen JSON-object
    assert stuur(basis + "/api/show", b'{"master": 50}', {"Origin": "http://boos.example"}) == 403
    assert stuur(basis + "/api/show", b'{"master": 50}', {"Host": "boos.example"}) == 403
    assert stuur(basis + "/api/show", b'{"master": 50}') == 200 and e.data["show"]["master"] == 50


def test_pincode_raden_wordt_geblokkeerd(server):
    basis, e, app = server
    app.pin_fouten[:] = [time.time()] * 5                                 # al 5 keer fout in de laatste minuut
    assert stuur(basis + "/api/login", b'{"pin": "0000"}') == 429


def test_simpel_palet_en_lampen_klaarzetten():
    import random
    random.seed(2)
    e = Engine(None)
    e.data["show"]["auto"]["aan"] = True
    e.kies_palet(["#ff0000", "#ff6600"])
    for k in range(5):                                     # de auto-show houdt zich aan de gekozen kleuren
        e.auto_stap(k * 40.0)
        assert e.data["show"]["kleur"]["palet"] == ["#ff0000", "#ff6600"]
    e.kies_palet(None)
    assert e.data["show"]["auto"]["palet"] is None
    e.data["scenes"]["Mijn"] = {"effecten": None, "vast": {}, "fade": 0, "kleur": ""}
    lijst = e.maak_patch([{"profiel": "drgb_4", "aantal": 4, "groep": "Pars"},
                          {"profiel": "drgb_4", "aantal": 20, "groep": "Lijn", "y": 45},
                          {"profiel": "mh_11", "aantal": 2}, {"profiel": "rook_1", "aantal": 1},
                          {"profiel": "bestaat_niet", "aantal": 3}])
    assert [l["adres"] for l in lijst[:3]] == [1, 5, 9] and lijst[4]["adres"] == 17   # achter elkaar
    assert len(e.data["fixtures"]) == 27 and "Mijn" in e.data["scenes"]                 # scènes blijven
    rook = next(f for f in e.data["fixtures"] if f["groep"] == "Rook")
    assert not rook["effecten"]["kleur"] and e.data["show"]["auto"]["aan"]
    erbij = e.maak_patch([{"profiel": "drgb_4", "aantal": 2, "groep": "Extra"}], vervangen=False)
    assert erbij[0]["adres"] == lijst[-1]["adres"] + 1 and len(e.data["fixtures"]) == 29    # na wat er al was
    e.render(time.time())
    with pytest.raises(ValueError):
        e.maak_patch([{"profiel": "drgb_4", "aantal": 0}])


def test_taal_kiezen_en_van_de_installer(tmp_path, monkeypatch):
    from dmxdesk import paden
    e = Engine(None)
    monkeypatch.setattr(paden, "installer_taal", lambda: None)
    monkeypatch.setattr(paden, "systeem_taal", lambda: None)
    assert e.taal() == "nl"
    monkeypatch.setattr(paden, "systeem_taal", lambda: "en")        # geen installer (zip, Store): taal van Windows
    assert e.taal() == "en"
    monkeypatch.setattr(paden, "systeem_taal", lambda: "nl")
    monkeypatch.setattr(paden, "installer_taal", lambda: "en")      # in het Engels geïnstalleerd
    assert e.taal() == "en"
    e.zet_taal("nl")                                                # bij Instellingen gekozen: dat gaat vóór
    assert e.taal() == "nl"
    with pytest.raises(ValueError):
        e.zet_taal("fr")
    (tmp_path / "taal.ini").write_text("[dmxdesk]\ntaal=english\n")
    monkeypatch.setattr(paden, "pakket_map", lambda: str(tmp_path / "dmxdesk"))
    monkeypatch.undo()
    monkeypatch.setattr(paden, "pakket_map", lambda: str(tmp_path / "dmxdesk"))
    assert paden.installer_taal() == "en"


def test_namen_die_de_app_maakt_volgen_de_taal(monkeypatch):
    from dmxdesk import paden
    monkeypatch.setattr(paden, "installer_taal", lambda: "en")
    e = Engine(None)                                               # nieuwe show met de installer op Engels
    namen = [f["naam"] for f in e.data["fixtures"]]
    assert "Smoke machine" in namen and "Rookmachine" not in namen and e.data["naam"] == "My show"
    e.voeg_lijn_toe(8, "drgb_4")
    groep, scenes = e.maak_bal_cues()
    assert groep == "Line" and "Ball white" in scenes and "Ball" in e.data["cuelijsten"]
    e.zet_taal("nl")                                               # zelf gekozen taal gaat voor
    assert e.naam("Bal wit") == "Bal wit"


def _pan_kanaal(e, fid):
    f = next(x for x in e.data["fixtures"] if x["id"] == fid)
    fn = [k["functie"] for k in e.data["profielen"][f["profiel"]]["kanalen"]]
    return f, fn


def test_max_bewegingssnelheid_begrenst_pan_en_tilt():
    e = Engine(None)
    f, fn = _pan_kanaal(e, 5)                                            # Moving head 1
    adres = f["adres"] - 1
    pan = lambda: e.frames[f["universe"]][adres + fn.index("pan")]
    e.data["show"]["max_beweging"] = 30
    e.programmer["5"] = {"pan": 0, "tilt": 50, "dim": 100}
    e.render(100.0)
    begin = pan()
    e.programmer["5"]["pan"] = 100                                       # in één keer naar de andere kant
    e.render(100.025)                                                    # één frame later (40 fps)
    stap = pan() - begin
    max_stap = Engine.beweging_per_seconde(30) * 0.025
    assert 0 < stap <= max_stap + 1, (stap, max_stap)
    for i in range(2, 400):                                              # komt er uiteindelijk wel
        e.render(100.0 + i * 0.025)
    assert pan() >= 250
    if "snelheid" in fn:                                                 # het snelheidskanaal van de lamp gaat mee
        assert e.frames[f["universe"]][adres + fn.index("snelheid")] >= int(0.7 * 255) - 1


def test_max_bewegingssnelheid_100_is_vrij():
    e = Engine(None)
    f, fn = _pan_kanaal(e, 5)
    adres = f["adres"] - 1
    e.programmer["5"] = {"pan": 0, "tilt": 50, "dim": 100}
    e.render(10.0)
    e.programmer["5"]["pan"] = 100
    e.render(10.025)
    assert e.frames[f["universe"]][adres + fn.index("pan")] >= 250       # standaard: meteen, zoals voorheen


def test_max_beweging_via_api_show():
    e = Engine(None)
    e.wijzig_show({"max_beweging": 40})
    assert e.data["show"]["max_beweging"] == 40


def _rook_waarde(e, fid):
    f = next(x for x in e.data["fixtures"] if x["id"] == fid)
    fn = [k["functie"] for k in e.data["profielen"][f["profiel"]]["kanalen"]]
    return e.frames[f["universe"]][f["adres"] - 1 + fn.index("smoke")]


def test_rook_timers_tegelijk_en_om_de_beurt():
    e = Engine(None)
    rook = next(f for f in e.data["fixtures"] if f["profiel"] == "rook_1")
    tweede = dict(rook, id=99, naam="Rook 2", adres=rook["adres"] + 1)
    e.zet_fixtures(e.data["fixtures"] + [tweede])
    a, b = rook["id"], 99
    m = {"aan": True, "elke": 20, "duur": 4, "hoeveel": 50}
    e.zet_rook({"aan": True, "modus": "samen", "machines": {str(a): m, str(b): m}})
    e.render(1000.0)                                                     # 1000 % 20 = 0: begin van de periode
    assert _rook_waarde(e, a) == _rook_waarde(e, b) == byte_van(50)      # tegelijk, 50 %
    e.render(1006.0)
    assert _rook_waarde(e, a) == _rook_waarde(e, b) == 0                 # na 4 s weer uit
    e.zet_rook({"aan": True, "modus": "wisselen", "machines": {str(a): m, str(b): m}})
    e.render(1000.0)
    assert _rook_waarde(e, a) > 0 and _rook_waarde(e, b) == 0            # om de beurt: eerst a ...
    e.render(1011.0)
    assert _rook_waarde(e, a) == 0 and _rook_waarde(e, b) > 0            # ... halverwege de periode b
    e.zet_rook({"aan": False, "modus": "samen", "machines": {str(a): m}})
    e.render(1000.0)
    assert _rook_waarde(e, a) == 0                                       # timers uit
    e.rook_testen(a)                                                     # 'Nu testen' werkt ook met timers uit
    import time
    e.render(time.time())
    assert _rook_waarde(e, a) == byte_van(50)


def byte_van(procent):
    from dmxdesk.engine import byte
    return byte(procent / 100 * 255)          # zelfde afronding als de engine


def test_rook_instellingen_worden_gecontroleerd():
    from dmxdesk.engine import schone_rook
    r = schone_rook({"aan": 1, "modus": "raar", "machines": {"8": {"elke": 1, "duur": 999, "hoeveel": 500}, "x": 5}})
    assert r["aan"] is True and r["modus"] == "samen"
    assert r["machines"]["8"] == {"aan": True, "elke": 5.0, "duur": 120.0, "hoeveel": 100}
    assert schone_rook(None) == {"aan": False, "modus": "samen", "machines": {}}
