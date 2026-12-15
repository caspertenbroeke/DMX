globalThis.localStorage = { setItem() {}, getItem() { return null; } };
globalThis.document = { documentElement: {}, body: { nodeType: 1, getAttribute() { return null; } }, title: '',
  createTreeWalker: () => ({ nextNode: () => false }) };
globalThis.NodeFilter = { SHOW_TEXT: 4, SHOW_ELEMENT: 1 };
globalThis.MutationObserver = class { observe() {} };
const fs = await import('fs');
// Gebruik: node check.mjs <pad naar taal.js> <kandidaten.json> <uitvoer.txt>
const { zetTaal, vertaal } = await import(process.argv[2]);
zetTaal('en');
const kand = JSON.parse(fs.readFileSync(process.argv[3], 'utf8'));
const NL = /\b(aan|uit|het|een|van|voor|met|niet|geen|je|naar|op|bij|als|ook|nog|dan|maar|kies|klik|zet|staat|lampen|kleur|kanaal|kanalen|muziek|nummer|geluid|alleen|eerst|hier|zelf|wat|waar|hoe|mee|laden|opslaan|verwijderen|toevoegen|wacht|hoort|invoer|apparaat|leren|koppeling|standaard|nieuwe|scène|alle|keer|seconden|knop|deze|dit|kun|kunt|moet|worden|wordt|vanzelf|elke|welke|zonder|groep|naam|opnieuw|verbonden|luisteren|afspelen|vooruit|gebruik|klaar|fout|telefoon)\b/i;
const mis = [];
for (const [tekst, bestand] of Object.entries(kand)) {
  const opties = /\{\d\}/.test(tekst) ? ['7', '', ' (AAN)', ': x', 'en'] : [null];
  const goed = opties.some(w => { const v = vertaal(w === null ? tekst : tekst.replace(/\{\d\}/g, w)); return v !== null && !NL.test(v); });
  if (!goed) mis.push(`${bestand}\t${tekst}`);
}
fs.writeFileSync(process.argv[4], mis.join('\n'));
console.log(mis.length, 'van', Object.keys(kand).length);
