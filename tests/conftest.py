import pytest

from dmxdesk import paden


@pytest.fixture(autouse=True)
def nederlands(monkeypatch):
    """Tests verwachten Nederlandse namen, ongeacht de taal van de machine waarop ze draaien."""
    monkeypatch.setattr(paden, "systeem_taal", lambda: None)
    monkeypatch.setattr(paden, "installer_taal", lambda: None)
