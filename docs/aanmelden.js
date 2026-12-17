// Aanmelden met e-mail (wachtlijst Starter Kit en updates na het downloaden).
// De gegevens gaan naar een Google-formulier van LumiBeat (onzichtbare opslag);
// alleen Casper ziet de antwoorden, in een Google Sheet.
(function () {
  var FORMULIER = 'https://docs.google.com/forms/d/e/1FAIpQLSeRzMJknqa4LnRPVAZjbqunKgiu94K36z0zw0LkA72w2R3CSw/formResponse';
  var VELD = { type: 'entry.262551177', taal: 'entry.445858643', opmerking: 'entry.1463341295' };

  function geldig(email) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(email || '').trim());
  }

  // Stuurt de aanmelding. Google geeft (bewust) geen antwoord terug aan andere sites,
  // dus we kunnen niet zien of het gelukt is; een netwerkfout geeft wel een fout.
  function aanmelden(gegevens) {
    var d = new URLSearchParams();
    d.append('emailAddress', String(gegevens.email).trim());
    d.append(VELD.type, gegevens.type || '');
    d.append(VELD.taal, gegevens.taal || document.documentElement.lang || '');
    d.append(VELD.opmerking, gegevens.opmerking || '');
    try { if (window.goatcounter && window.goatcounter.count) window.goatcounter.count({ path: 'aanmelding-' + (gegevens.type || 'onbekend'), title: 'Aanmelding', event: true }); } catch (e) {}
    return fetch(FORMULIER, { method: 'POST', mode: 'no-cors', body: d });
  }

  window.LumiBeatAanmelden = { aanmelden: aanmelden, geldig: geldig };
})();
