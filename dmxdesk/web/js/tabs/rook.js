// Rook: rookmachines op een timer. Per machine: elke hoeveel seconden, hoe lang en hoeveel rook; alle machines
// tegelijk of om de beurt. De SMOKE-knop en de rookfader werken daarnaast gewoon (hoogste waarde wint).
import { K, api, doe, esc, $, kloon, toast, laadState } from '../kern.js';

let R = null;      // bewerkbare kopie van show.rook
const vuil = () => R !== null && JSON.stringify(R) !== JSON.stringify(K.S.show.rook);
const STANDAARD = { aan: true, elke: 60, duur: 5, hoeveel: 100 };

function machines() {
  return K.S.fixtures.filter(f => (K.S.profielen[f.profiel]?.kanalen || []).some(k => k.functie === 'smoke'));
}

function teken() {
  if (R === null) R = kloon(K.S.show.rook);
  const lijst = machines();
  const el = $('#rkInhoud'); if (!el) return;
  if (!lijst.length) {
    el.innerHTML = `<div class="leeg">Geen rookmachines in je show. Voeg er een toe in de <b>Patch</b> (soort: rook / hazer).</div>`;
    return;
  }
  el.innerHTML = `
    <div class="blok"><h2>Timers</h2>
      <div class="knoppen twee"><button data-rk="aan" class="${R.aan ? 'aan' : ''}">TIMERS AAN</button>
        <button data-rk="uit" class="${R.aan ? '' : 'aan'}">UIT</button></div>
      <div class="rij"><label>Machines</label><div class="knoppen twee" style="flex:1;margin:0">
        <button data-modus="samen" class="${R.modus !== 'wisselen' ? 'aan' : ''}">Tegelijk</button>
        <button data-modus="wisselen" class="${R.modus === 'wisselen' ? 'aan' : ''}">Om de beurt</button></div></div>
      <p class="hint">${R.modus === 'wisselen'
        ? 'Om de beurt: de machines wisselen elkaar af, verdeeld over de tijd. Zo hangt er steeds wat rook, zonder dat alles tegelijk spuit.'
        : 'Tegelijk: alle machines roken op hetzelfde moment.'}
        Met de <b>SMOKE</b>-knop (of toets R) rook je daarnaast altijd meteen.</p></div>
    <div class="blok"><h2>Per machine</h2>
      <table class="tabel"><thead><tr><th>Machine</th><th>Aan</th><th>Elke (s)</th><th>Hoe lang (s)</th><th>Hoeveel rook</th><th></th></tr></thead>
      <tbody>${lijst.map(f => {
        const m = R.machines[f.id] || { ...STANDAARD };
        return `<tr data-id="${f.id}"><td><b>${esc(f.naam)}</b> <span class="rk-nu" data-nu="${f.id}"></span></td>
          <td><input type="checkbox" data-k="aan" ${m.aan ? 'checked' : ''}></td>
          <td><input type="number" min="5" max="3600" step="5" data-k="elke" value="${m.elke}" style="width:80px"></td>
          <td><input type="number" min="0.5" max="120" step="0.5" data-k="duur" value="${m.duur}" style="width:80px"></td>
          <td><input type="range" min="1" max="100" data-k="hoeveel" value="${m.hoeveel}"> <span class="waarde">${m.hoeveel}%</span></td>
          <td><button data-test="${f.id}">Nu testen</button></td></tr>`;
      }).join('')}</tbody></table>
      <p class="hint">Voorbeeld: elke 60 s, 5 s lang, 100 % = één keer per minuut een flinke stoot. Een hazer kun je beter vaker en zachter laten
        lopen (bijv. elke 30 s, 10 s lang, 40 %). Een rookmachine moet eerst opwarmen voor hij rook geeft.</p>
      <div class="rij"><span class="vul"></span><button id="rkOpslaan" class="primair" ${vuil() ? '' : 'disabled'}>Opslaan</button></div></div>`;
}

function invoer(e) {
  const i = e.target, tr = i.closest('tr[data-id]'); if (!tr || !i.dataset.k) return;
  const id = tr.dataset.id, m = (R.machines[id] ||= { ...STANDAARD });
  m[i.dataset.k] = i.type === 'checkbox' ? i.checked : Number(i.value);
  if (i.dataset.k === 'hoeveel') i.nextElementSibling.textContent = i.value + '%';
  $('#rkOpslaan').disabled = !vuil();
}

async function opslaan() {
  // machines zonder eigen instellingen krijgen de standaard mee (zo staan ze allemaal in de show)
  for (const f of machines()) R.machines[f.id] ||= { ...STANDAARD };
  try { await api('/api/rook', R); await laadState(true); R = kloon(K.S.show.rook); teken(); toast('Rook-timers opgeslagen'); }
  catch (x) { toast(x.message, true); }
}

export default {
  id: 'rook', titel: 'Rook',
  icoon: '<path d="M4 18h16"/><path d="M7 14c-2-1-2-4 1-4 0-3 4-4 6-2 2-2 6 0 5 3 2 0 2 3 0 3"/>',
  vuil,
  teken(el) {
    R = null;
    el.innerHTML = `<div class="paginakop"><h1>Rook</h1><span class="hint">Rookmachines automatisch laten roken: per machine een timer.</span></div>
      <div id="rkInhoud"></div>`;
    teken();
    el.oninput = invoer;
    el.onchange = invoer;
    el.onclick = async e => {
      const b = e.target.closest('button'); if (!b || b.disabled) return;
      if (b.dataset.rk) { R.aan = b.dataset.rk === 'aan'; await opslaan(); }
      else if (b.dataset.modus) { R.modus = b.dataset.modus; await opslaan(); }
      else if (b.dataset.test) doe('/api/rook', { actie: 'test', fixture: Number(b.dataset.test) });
      else if (b.id === 'rkOpslaan') opslaan();
    };
  },
  state() { if (!vuil()) { R = null; teken(); } },
  live(L) {
    const r = Object.fromEntries((L.v || []).map(v => [v.id, v.r]));
    document.querySelectorAll('[data-nu]').forEach(s => { const v = r[s.dataset.nu]; s.textContent = v > 0 ? `💨 ${Math.round(v * 100)}%` : ''; });
  },
};
