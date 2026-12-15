// UI-test (issue #1): uitgangen en lampen opslaan in de echte interface, en een QLC+-profiel importeren en
// via Patch → "+ Lamp toevoegen" → "In deze show" toevoegen. Gebruik: node tests/ui/opslaan.js <basis-url> <qxf-bestand>
const { chromium } = require('playwright');
const [basis, qxf] = process.argv.slice(2);
const fouten = [];
const check = (ok, tekst) => { if (!ok) fouten.push(tekst); };

(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1400, height: 900 } });
  p.on('console', m => { if (m.type() === 'error') fouten.push('console: ' + m.text()); });
  p.on('pageerror', e => fouten.push('pagina: ' + e.message));
  p.on('response', r => { if (r.url().includes('/api/') && r.status() >= 400) fouten.push(`api ${r.status()} ${r.url()}`); });
  const state = () => p.evaluate(() => fetch('/api/state').then(r => r.json()));
  const foutToasts = () => p.$$eval('.toast.fout', t => t.map(x => x.textContent));
  const ga = async tab => { await p.goto(`${basis}/desk#${tab}`); await p.waitForTimeout(900); };
  const knop = () => p.locator('.dialoog .voet button.primair');   // (de tekst hangt af van de taal)

  await p.addInitScript(() => localStorage.setItem('dmxdesk-hulp-gezien', '1'));

  // 1. Art-Net-uitgang toevoegen en opslaan
  await ga('uitgangen');
  await p.click('button[data-nieuw="artnet"]');
  const ip = p.locator('input[data-k="ip"]').last();
  await ip.fill('127.0.0.1'); await ip.dispatchEvent('input');
  await p.click('#uiOpslaan'); await p.waitForTimeout(700);
  check((await foutToasts()).length === 0, 'Uitgangen opslaan: ' + (await foutToasts()).join(' | '));
  await p.reload(); await p.waitForTimeout(800);
  const u = (await state()).uitgangen;
  check(u.some(x => x.soort === 'artnet' && x.ip === '127.0.0.1'), 'Art-Net-uitgang niet bewaard: ' + JSON.stringify(u));

  // 2. Lamp toevoegen in Patch (uit "In deze show") en opslaan
  await ga('patch');
  const voor = (await state()).fixtures.length;
  await p.click('#ptNieuw'); await p.waitForTimeout(300);
  await p.selectOption('#wzBron', 'show'); await p.dispatchEvent('#wzBron', 'change');
  await p.fill('#wzZoek', 'Dimmer + RGB'); await p.waitForTimeout(500);
  await p.locator('#wzLijst button').first().click(); await p.waitForTimeout(300);
  await knop().click(); await p.waitForTimeout(400);
  await p.waitForTimeout(500);
  if (await p.locator('#ptOpslaan').isEnabled()) { await p.click('#ptOpslaan'); await p.waitForTimeout(700); }   // (de wizard slaat zelf al op)
  check((await foutToasts()).length === 0, 'Patch opslaan: ' + (await foutToasts()).join(' | '));
  await p.reload(); await p.waitForTimeout(800);
  check((await state()).fixtures.length === voor + 1, `lamp niet bewaard (${voor} → ${(await state()).fixtures.length})`);

  // 3. QLC+-profiel importeren en via Patch toevoegen
  await ga('profielen');
  const [kiezer] = await Promise.all([p.waitForEvent('filechooser'), p.click('#pfImport')]);
  await kiezer.setFiles(qxf); await p.waitForTimeout(600);
  await knop().click(); await p.waitForTimeout(900);
  check((await foutToasts()).length === 0, 'Importeren: ' + (await foutToasts()).join(' | '));
  const prof = Object.entries((await state()).profielen).find(([, x]) => /Spot 7/.test(x.naam));
  check(!!prof, 'geïmporteerd profiel staat niet in de show');
  // na de import: "Nu toevoegen aan je show" → Patch-wizard op "In deze show" met het nieuwe profiel al gekozen
  const voor2 = (await state()).fixtures.length;
  await knop().click(); await p.waitForTimeout(1200);
  check(p.url().endsWith('#patch'), 'niet naar de Patch gegaan: ' + p.url());
  check(await p.locator('#wzBron').inputValue() === 'show', 'wizard staat niet op "In deze show"');
  const gekozen = await p.locator('#wzLijst button.aan').innerText().catch(() => '');
  check(/Spot 7/.test(gekozen), 'nieuw profiel niet voorgeselecteerd: ' + gekozen);
  await knop().click(); await p.waitForTimeout(400);
  await p.waitForTimeout(500);
  if (await p.locator('#ptOpslaan').isEnabled()) { await p.click('#ptOpslaan'); await p.waitForTimeout(700); }   // (de wizard slaat zelf al op)
  check((await foutToasts()).length === 0, 'Patch opslaan (Spot 7): ' + (await foutToasts()).join(' | '));
  await p.reload(); await p.waitForTimeout(800);
  const s = await state();
  check(s.fixtures.length === voor2 + 1 && prof && s.fixtures.some(f => f.profiel === prof[0]), 'Spot 7 niet in de show bewaard');

  await b.close();
  if (fouten.length) { console.log('FOUTEN:\n' + fouten.join('\n')); process.exit(1); }
  console.log('alles goed');
})().catch(e => { console.log('FOUT: ' + e.message); process.exit(1); });
