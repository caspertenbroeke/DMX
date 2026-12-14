import struct
import uuid

from dmxdesk.uitvoer import artnet_pakket, enttec_pro_pakket, sacn_multicast, sacn_pakket


def test_artnet():
    data = bytes(range(256)) * 2
    p = artnet_pakket(0x0123, 7, data)
    assert p[:8] == b"Art-Net\0"
    assert struct.unpack("<H", p[8:10])[0] == 0x5000
    assert p[12] == 7
    assert p[14:16] == bytes([0x23, 0x01])       # SubUni, Net
    assert struct.unpack(">H", p[16:18])[0] == 512
    assert p[18:] == data


def test_sacn():
    cid = uuid.uuid4().bytes
    p = sacn_pakket(3, 9, bytes([5] * 512), cid, bron="Test")
    assert len(p) == 638
    assert p[4:16] == b"ASC-E1.17\0\0\0"
    assert struct.unpack(">H", p[16:18])[0] & 0x0FFF == 622
    assert p[22:38] == cid
    assert p[44:48] == b"Test"
    assert p[111] == 9 and struct.unpack(">H", p[113:115])[0] == 3
    assert struct.unpack(">H", p[123:125])[0] == 513
    assert p[125] == 0 and p[126:] == bytes([5] * 512)
    assert sacn_multicast(3) == "239.255.0.3" and sacn_multicast(300) == "239.255.1.44"


def test_enttec_pro():
    p = enttec_pro_pakket(bytes([1] * 512))
    assert p[0] == 0x7E and p[1] == 6 and p[-1] == 0xE7
    assert struct.unpack("<H", p[2:4])[0] == 513
    assert len(p) == 518


def _ontvang(poort, uitgang, timeout=3.0):
    """Start een UDP-luisteraar op 127.0.0.1:poort, sla `uitgang` op via de echte HTTP-API en geef het eerste
    pakket terug. Zo testen we de hele keten: Uitgangen opslaan → uitgang start → pakketten op het netwerk."""
    import json, socket, threading, time, urllib.request
    from dmxdesk.bibliotheek import Bibliotheek
    from dmxdesk.engine import Engine
    from dmxdesk.server import App, maak_server
    from dmxdesk.uitvoer import UitvoerBeheer

    luister = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
    luister.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1)
    luister.bind(("127.0.0.1", poort))
    luister.settimeout(timeout)
    e = Engine(None)
    beheer = UitvoerBeheer(e)
    app = App(e, Bibliotheek())
    srv = maak_server(app, 0)
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    try:
        e.frames = {1: bytearray(512), 2: bytearray(512)}
        e.frames[2][0], e.frames[2][1], e.frames[2][511] = 255, 128, 7       # herkenbare waarden in universe 2
        req = urllib.request.Request(f"http://127.0.0.1:{srv.server_address[1]}/api/uitgangen",
                                     data=json.dumps([uitgang]).encode(), headers={"Content-Type": "application/json"})
        with urllib.request.urlopen(req, timeout=5) as r:
            assert r.status == 200
        einde = time.time() + timeout
        while time.time() < einde:
            pakket, _ = luister.recvfrom(2048)
            if pakket:
                return pakket
    finally:
        beheer.stop()
        app.stoppen.set()
        srv.shutdown()
        luister.close()


def test_artnet_end_to_end():
    p = _ontvang(6454, {"id": 1, "naam": "Art-Net", "soort": "artnet", "universe": 2, "ip": "127.0.0.1",
                        "net_universe": 5, "aan": True})
    assert p[:8] == b"Art-Net\0" and struct.unpack("<H", p[8:10])[0] == 0x5000
    assert p[14:16] == bytes([5, 0])                                   # Art-Net-universe 5
    assert p[18] == 255 and p[19] == 128 and p[18 + 511] == 7          # kanaalwaarden van universe 2


def test_sacn_end_to_end_unicast():
    p = _ontvang(5568, {"id": 1, "naam": "sACN", "soort": "sacn", "universe": 2, "ip": "127.0.0.1",
                        "net_universe": 9, "aan": True})
    assert p[4:16] == b"ASC-E1.17\0\0\0"
    assert struct.unpack(">H", p[113:115])[0] == 9                     # sACN-universe 9
    assert p[125] == 0 and p[126] == 255 and p[127] == 128 and p[126 + 511] == 7
