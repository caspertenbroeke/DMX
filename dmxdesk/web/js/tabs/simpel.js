// Simpel: het startscherm voor iedereen. Eén knop voor de automatische show, sfeer, kleuren, de effectknoppen
// en helderheid. Plus de eerste-keer-hulp: kies je lampen, de app zet alles klaar en zegt welk adres op elke lamp moet.
import { K, api, doe, esc, $, afremmen, houdKnop, op, dialoog, laadState, toast } from '../kern.js';
import { Podium } from '../podium.js';
import { huidigeTaal } from '../taal.js';

let podium = null, houdAf = null;

// [sleutel, naam, uitleg, wissel elke … beats]; de sfeer zelf zit in de engine (Engine.SFEER)
const SFEREN = [
  ['rustig', 'Rustig', 'Zacht en sfeervol: langzaam, gedimd, geen strobe', 64],
  ['normaal', 'Normaal', 'Volgt de muziek, los bij een drop', 32],
  ['feest', 'Feest!', 'Alles eruit: snel, fel, strobe bij drops', 16],
];
const PALETTEN = [
  ['auto', 'Automatisch', null],
  ['rood', 'Rood', ['#ff0000']],
  ['warm', 'Warm', ['#ff0000', '#ff6600', '#ffcc00']],
  ['koel', 'Koel', ['#0000ff', '#00ffff', '#8800ff']],
  ['feest', 'Feestelijk', ['#ff0000', '#ffcc00', '#00ff00']],
  ['roze', 'Roze/paars', ['#ff00ff', '#8800ff', '#ff0088']],
  ['regenboog', 'Regenboog', ['#ff0000', '#ff8800', '#ffff00', '#00ff00', '#00ffff', '#0000ff', '#ff00ff']],
  ['wit', 'Wit', ['#ffffff']],
];
// eerste-keer-hulp: welke soorten lampen (met een standaard-type dat vaak klopt)
const SOORTEN = [
  { soort: 'par', titel: 'Kleurenlampen (par)', groep: 'Pars', std: 'drgb_4' },
  { soort: 'par', titel: 'Lijn door de zaal (voor de bal)', groep: 'Lijn', std: 'drgb_4', y: 50 },
  { soort: 'moving', titel: 'Moving heads', groep: 'Moving heads', std: 'mh_11' },
  { soort: 'bar', titel: 'LED-bars', groep: 'LED-bars', std: 'ledbar_8' },
  { soort: 'strobe', titel: 'Strobes', groep: 'Strobes', std: 'strobe_2' },
  { soort: 'laser', titel: 'Lasers', groep: 'Lasers', std: 'laser_20' },
  { soort: 'rook', titel: 'Rookmachine / hazer', groep: 'Rook', std: 'rook_1' },
];
const GROEP_EN = { 'Lijn': 'Line', 'Rook': 'Smoke' };
const DEMO = ['Par 1', 'Par 2', 'Par 3', 'Par 4', 'Moving head 1', 'Moving head 2', 'LED-bar', 'Rookmachine'];

const stuurMaster = afremmen(w => api('/api/show', { master: w }).catch(() => {}), 80);
const lampTekst = () => { const n = K.S.fixtures.length;
  return `${n} lamp${n === 1 ? '' : 'en'} ingesteld${isDemo() ? ' (voorbeeld: nog niet jouw lampen)' : ''}.`; };
const DEMO_EN = { Rookmachine: 'Smoke machine' };
const isDemo = () => K.S.fixtures.length === DEMO.length && K.S.fixtures.every((f, i) => f.naam === DEMO[i] || f.naam === DEMO_EN[DEMO[i]]);
const sfeerNu = s => s.energie.sfeer || 'normaal';
const paletNu = s => { const p = JSON.stringify(s.auto.palet || null); return (PALETTEN.find(([, , c]) => JSON.stringify(c) === p) || [''])[0]; };

function muziekTekst(st) {
  if (!st) return '';
  const sp = st.spotify, vdj = st.os2l, au = st.luister && st.luister.audio, lm = st.lichtman;
  let bron = '<i class="dot"></i> Hoort nog geen muziek. Kies LumiBeat als speaker in Spotify, start Virtual DJ, of zet bij Geluid de microfoon aan.';
  if (sp && sp.speelt) bron = `<i class="dot ok"></i> Spotify: <b>${esc(sp.nummer || 'speelt')}</b>`;
  else if (vdj && vdj.beat) bron = `<i class="dot ok"></i> Virtual DJ: <b>${vdj.bpm} BPM</b>`;
  else if (au && au.muziek) bron = '<i class="dot ok"></i> Hoort muziek via de geluidskaart';
  return `<div class="sp-bron">${bron}</div>${lm ? `<div class="sp-lm">Nu: <b>${esc(lm.naam)}</b></div>` : ''}`;
}

function teken(el) {
  const s = K.S.show, auto = s.auto.aan && s.energie.aan;
  el.innerHTML = `<div class="simpel">
    <div class="blok sp-kop"><div id="spMuziek">${muziekTekst(K.L.s || K.S.status)}</div></div>
    <div id="spPodium"></div>
    <div class="blok"><h2>Automatisch</h2>
      <button id="spAuto" class="sp-groot ${auto ? 'aan' : ''}">${auto ? 'AUTO AAN' : 'AUTO UIT'}</button>
      <p class="hint">${auto ? 'De lampen volgen de muziek vanzelf: rustig bij rustige stukken, los bij een drop. Je hoeft niets te doen.'
        : 'De lampen blijven zoals ze nu staan. Zet AUTO aan om ze de muziek te laten volgen.'}</p></div>
    <div class="blok"><h2>Sfeer</h2>
      <div class="knoppen drie">${SFEREN.map(([k, t, uitleg]) => `<button class="sp-keus ${sfeerNu(s) === k ? 'aan' : ''}" data-sfeer="${k}" title="${esc(uitleg)}">${t}</button>`).join('')}</div>
      <p class="hint">${esc((SFEREN.find(x => x[0] === sfeerNu(s)) || SFEREN[1])[2])}.</p></div>
    <div class="blok"><h2>Kleuren</h2>
      <div class="sp-paletten">${PALETTEN.map(([k, t, c]) => `<button class="sp-palet ${paletNu(s) === k ? 'aan' : ''}" data-palet="${k}">
        <span class="sp-stalen">${c ? c.map(x => `<i style="background:${x}"></i>`).join('') : '<i class="sp-auto"></i>'}</span>${t}</button>`).join('')}</div></div>
    <div class="blok"><h2>Knoppen</h2>
      <div class="houders"><button class="houd strobe">STROBE</button><button class="houd smoke">ROOK</button><button class="houd blinder">BLINDER</button></div>
      <div class="houders twee" style="margin-top:8px"><button class="houd dropknop" data-lm="drop">DROP!</button>
        <button class="houd ${s.blackout ? 'blackout aan' : 'blackout'}" id="spBlackout">${s.blackout ? 'BLACKOUT AAN' : 'BLACKOUT'}</button></div>
      <p class="hint">STROBE, ROOK en BLINDER werken zolang je drukt. DROP! = nu knallen.</p></div>
    <div class="blok"><h2>Helderheid</h2>
      <div class="rij"><input type="range" min="0" max="100" value="${s.master}" id="spMaster" style="flex:1"><b id="spMasterW" style="width:48px;text-align:right">${s.master}%</b></div></div>
    <div class="blok"><h2>Lampen</h2>
      <p class="hint" style="margin-top:0" id="spAantal">${lampTekst()}</p>
      <button id="spHulp" class="${isDemo() ? 'primair' : ''}">Lampen instellen (hulp)</button>
      <p class="hint">Meer aanpassen? In <b>Effecten</b> kies je zelf patronen en kleuren, in <b>Scènes</b> bewaar je je eigen looks.</p></div>
  </div>`;
  podium = new Podium($('#spPodium'), { modus: 'kijk', hoogte: 'min(30vh, 300px)' });
  houdKnop($('.houd.strobe', el), 'strobe'); houdKnop($('.houd.smoke', el), 'smoke'); houdKnop($('.houd.blinder', el), 'blinder');
}

// alleen bijwerken wat veranderd is (niet opnieuw tekenen: dan zou een ingedrukte STROBE loslaten)
function bijwerken() {
  const s = K.S.show, auto = s.auto.aan && s.energie.aan, b = $('#spAuto'); if (!b) return;
  b.classList.toggle('aan', auto); b.textContent = auto ? 'AUTO AAN' : 'AUTO UIT';
  b.nextElementSibling.textContent = auto ? 'De lampen volgen de muziek vanzelf: rustig bij rustige stukken, los bij een drop. Je hoeft niets te doen.'
    : 'De lampen blijven zoals ze nu staan. Zet AUTO aan om ze de muziek te laten volgen.';
  document.querySelectorAll('[data-sfeer]').forEach(x => x.classList.toggle('aan', x.dataset.sfeer === sfeerNu(s)));
  const sf = document.querySelector('[data-sfeer]').closest('.blok').querySelector('.hint');
  sf.textContent = (SFEREN.find(x => x[0] === sfeerNu(s)) || SFEREN[1])[2] + '.';
  document.querySelectorAll('[data-palet]').forEach(x => x.classList.toggle('aan', x.dataset.palet === paletNu(s)));
  const bo = $('#spBlackout'); bo.classList.toggle('aan', !!s.blackout); bo.textContent = s.blackout ? 'BLACKOUT AAN' : 'BLACKOUT';
  $('#spAantal').textContent = lampTekst(); $('#spHulp').classList.toggle('primair', isDemo());
  const m = $('#spMaster'); if (document.activeElement !== m) { m.value = s.master; $('#spMasterW').textContent = s.master + '%'; }
}

function patchHulp() {
  const prof = Object.entries(K.S.profielen);
  const demo = isDemo();
  dialoog({
    titel: 'Lampen instellen', breed: true,
    html: `<p class="hint">Vul in hoeveel lampen je hebt van elke soort. De app geeft ze adressen achter elkaar, zet ze op het
        podium en zet de automatische show aan. Daarna zie je welk adres je op elke lamp moet instellen.</p>
      <table class="sp-hulp"><tr><th>Soort</th><th>Aantal</th><th>Type lamp (kanalen)</th></tr>
      ${SOORTEN.map((s, i) => { const opties = prof.filter(([, p]) => p.soort === s.soort);
        return `<tr><td>${esc(s.titel)}</td><td><input type="number" min="0" max="64" value="0" data-aantal="${i}" style="width:70px"></td>
          <td><select data-type="${i}">${(opties.length ? opties : prof).map(([id, p]) =>
            `<option value="${esc(id)}" ${id === s.std ? 'selected' : ''}>${esc(p.naam || id)} (${p.kanalen.length})</option>`).join('')}</select></td></tr>`; }).join('')}
      </table>
      <p class="hint">Staat jouw lamp er niet tussen? Kies er een met hetzelfde aantal kanalen (staat in de handleiding van de lamp),
        of zoek hem later op in <b>Patch → + Lamp toevoegen</b>.</p>
      <label class="check"><input type="radio" name="spWat" value="nieuw" ${demo ? 'checked' : ''}> Opnieuw beginnen: vervangt de ${K.S.fixtures.length} lampen die er nu staan (scènes blijven bewaard)</label><br>
      <label class="check"><input type="radio" name="spWat" value="erbij" ${demo ? '' : 'checked'}> Erbij zetten: de lampen die er al zijn blijven zoals ze zijn</label>`,
    knoppen: [{ tekst: 'Annuleren' }, { tekst: 'Klaarzetten', klasse: 'primair', actie: async d => {
      const lampen = SOORTEN.map((s, i) => ({ profiel: d.el.querySelector(`[data-type="${i}"]`).value, aantal: Number(d.el.querySelector(`[data-aantal="${i}"]`).value) || 0,
        groep: huidigeTaal() === 'en' ? (GROEP_EN[s.groep] || s.groep) : s.groep, y: s.y })).filter(x => x.aantal > 0);
      if (!lampen.length) { toast('Vul bij minstens één soort een aantal in', true); return false; }
      try {
        const r = await api('/api/patch-hulp', { lampen, vervangen: d.el.querySelector('[name=spWat]:checked').value === 'nieuw' });
        await laadState(true);
        bijwerken();
        adressen(r.lampen);
      } catch (e) { toast(e.message, true); return false; }
    } }],
  });
}

function adressen(lijst) {
  const meer = lijst.some(l => l.universe > 1);
  dialoog({
    titel: 'Klaar! Zet nu op elke lamp dit adres', breed: true,
    html: `<p class="hint">Op de lamp zelf stel je het DMX-adres in, meestal met de knop MENU (het heet daar vaak <b>Addr</b>,
        <b>A001</b> of <b>d001</b>). Zet de lamp ook in de stand met het aantal kanalen dat erachter staat.${meer
          ? ' Let op: het zijn meer dan 512 kanalen, dus een deel staat op universe 2 (daarvoor heb je een tweede uitgang nodig, zie Uitgangen).' : ''}</p>
      <div class="scroll" style="max-height:50vh"><table><tr><th>Lamp</th><th>Adres</th><th>Kanalen</th></tr>
      ${lijst.map(l => `<tr><td>${esc(l.naam)}</td><td><b>${meer ? l.universe + '.' : ''}${String(l.adres).padStart(3, '0')}</b></td><td>${l.kanalen}</td></tr>`).join('')}
      </table></div>
      <p class="hint">De automatische show staat aan. Speel muziek af en de lampen doen mee.</p>`,
  });
}

export default {
  id: 'simpel', titel: 'Simpel',
  icoon: '<path d="M12 2v4M12 18v4M4.9 4.9l2.8 2.8M16.3 16.3l2.8 2.8M2 12h4M18 12h4M4.9 19.1l2.8-2.8M16.3 7.7l2.8-2.8"/><circle cx="12" cy="12" r="3"/>',
  teken(el) {
    teken(el);
    houdAf = op('houd', soorten => ['strobe', 'smoke', 'blinder'].forEach(s => {
      const b = document.querySelector(`.simpel .houd.${s}`); if (b) b.classList.toggle('aan', soorten.has(s));
    }));
    if (isDemo()) { try { if (!localStorage.getItem('dmxdesk-hulp-gezien')) { localStorage.setItem('dmxdesk-hulp-gezien', '1'); patchHulp(); } } catch (x) { /* geen opslag */ } }
    el.onclick = async e => {
      const b = e.target.closest('button'); if (!b) return;
      const s = K.S.show;
      if (b.id === 'spAuto') {
        const aan = !(s.auto.aan && s.energie.aan);
        await doe('/api/show', aan ? { auto: { aan: true }, energie: { aan: true } } : { auto: { aan: false } });
      } else if (b.dataset.sfeer) {
        const [sfeer, , , elke] = SFEREN.find(x => x[0] === b.dataset.sfeer);
        await doe('/api/show', { energie: { sfeer, contrast: 70, aan: true, flits_bij_drop: sfeer !== 'rustig', strobe: sfeer === 'feest' },
          auto: { elke } });
      } else if (b.dataset.palet) {
        await doe('/api/palet', { palet: (PALETTEN.find(x => x[0] === b.dataset.palet) || [])[2] || null });
      } else if (b.dataset.lm) return doe('/api/lichtman', { actie: b.dataset.lm });
      else if (b.id === 'spBlackout') await doe('/api/actie', { soort: 'blackout' });
      else if (b.id === 'spHulp') return patchHulp();
      else return;
      await laadState(); bijwerken();
    };
    el.oninput = e => {
      if (e.target.id !== 'spMaster') return;
      const w = Number(e.target.value); K.S.show.master = w;
      $('#spMasterW').textContent = w + '%'; stuurMaster(w);
    };
  },
  state() { if ($('.simpel')) { bijwerken(); if (podium) podium.teken(); } },
  live(L) { if (podium) podium.teken(); const m = $('#spMuziek'); if (m) m.innerHTML = muziekTekst(L.s); },
  weg() { if (podium) podium.weg(); podium = null; if (houdAf) houdAf(); houdAf = null; },
};
