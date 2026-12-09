// Taal van het scherm. De app is in het Nederlands geschreven; in het Engels vervangt deze laag elke tekst die op het
// scherm komt (ook later: meldingen, vensters, live-status) via het woordenboek in taal-en.js.
import { EXACT, PATRONEN, WOORDEN } from './taal-en.js';

let taal = 'nl', waarnemer = null;
const SPECIAAL = /[.*+?^${}()|[\]\\]/g;
const patronen = PATRONEN.map(([nl, en]) => {
  const delen = nl.split(/\{(\d)\}/), volg = [];
  let re = '^';
  delen.forEach((d, i) => { if (i % 2) { re += '(.+?)'; volg.push(Number(d)); } else re += d.replace(SPECIAAL, '\\$&'); });
  return [new RegExp(re + '$'), volg, en];
});
const woorden = Object.entries(WOORDEN).map(([nl, en]) => [new RegExp(`(^|[^A-Za-zÀ-ÿ])${nl}(?=$|[^A-Za-zÀ-ÿ])`, 'g'), en]);

/** Vertaal één tekst (null als er niets te vertalen is). */
export function vertaal(tekst) {
  if (taal !== 'en' || !tekst) return null;
  const kern = tekst.replace(/\s+/g, ' ').trim();
  if (!kern || !/[A-Za-zÀ-ÿ]/.test(kern)) return null;
  const voor = tekst.match(/^\s*/)[0], na = tekst.match(/\s*$/)[0];
  if (Object.prototype.hasOwnProperty.call(EXACT, kern)) return voor + EXACT[kern] + na;
  for (const [re, volg, en] of patronen) {
    const m = kern.match(re);
    // {n|t}: dat stuk zelf ook vertalen (bijv. de kanaalnaam in de Monitor)
    if (m) return voor + en.replace(/\{(\d)(\|t)?\}/g, (_, k, tr) => { const d = m[volg.indexOf(Number(k)) + 1] ?? ''; return tr ? t(d) : d; }) + na;
  }
  let uit = kern, ander = false;
  for (const [re, en] of woorden) uit = uit.replace(re, (_, v) => { ander = true; return v + en; });
  return ander ? voor + uit + na : null;
}

/** Voor teksten die niet in het scherm staan (bijv. op het podium getekend): vertaald of zoals hij was. */
export const t = tekst => vertaal(tekst) ?? tekst;

const OVERSLAAN = new Set(['SCRIPT', 'STYLE', 'TEXTAREA']);
const ATTR = ['title', 'placeholder', 'aria-label'];

function tekstNode(n) {
  const p = n.parentNode;
  if (!p || OVERSLAAN.has(p.nodeName) || p.closest?.('[data-geen-vertaling]')) return;
  const v = vertaal(n.nodeValue);
  if (v !== null && v !== n.nodeValue) n.nodeValue = v;
}

function element(el) {
  if (el.nodeType !== 1 || OVERSLAAN.has(el.nodeName)) return;
  for (const a of ATTR) {
    const w = el.getAttribute(a);
    if (w) { const v = vertaal(w); if (v !== null && v !== w) el.setAttribute(a, v); }
  }
}

function boom(wortel) {
  if (wortel.nodeType === 3) return tekstNode(wortel);
  if (wortel.nodeType !== 1 && wortel.nodeType !== 9 && wortel.nodeType !== 11) return;
  if (wortel.nodeType === 1) element(wortel);
  const w = document.createTreeWalker(wortel, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
  while (w.nextNode()) { const n = w.currentNode; if (n.nodeType === 3) tekstNode(n); else element(n); }
}

export function huidigeTaal() { return taal; }

/** Taal instellen ('nl' of 'en'); in het Engels meteen alles vertalen en blijven vertalen wat erbij komt. */
export function zetTaal(nieuw) {
  nieuw = nieuw === 'en' ? 'en' : 'nl';
  try { localStorage.setItem('dmxdesk-taal', nieuw); } catch (x) { /* geen opslag */ }
  if (nieuw === taal) return false;
  const was = taal;
  taal = nieuw;
  document.documentElement.lang = taal;
  if (taal === 'en') {
    boom(document.body);
    document.title = t(document.title);
    if (!waarnemer) {
      waarnemer = new MutationObserver(lijst => {
        if (taal !== 'en') return;
        for (const m of lijst) {
          if (m.type === 'characterData') tekstNode(m.target);
          else if (m.type === 'attributes') element(m.target);
          else m.addedNodes.forEach(boom);
        }
      });
      waarnemer.observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTR });
    }
  }
  return was === 'en';     // terug naar Nederlands: de pagina moet opnieuw laden
}

// meteen de laatst gekozen taal (de app stuurt de echte instelling na het laden)
try { const bewaard = localStorage.getItem('dmxdesk-taal'); if (bewaard === 'en') queueMicrotask(() => zetTaal('en')); } catch (x) { /* geen opslag */ }
