// De voorpagina: de tent met muziek, de speler, de telefoon, de schermen en het zoeken naar je lamp. Zonder dit bestand werkt de pagina ook, met een foto.
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const nl = () => document.documentElement.lang === 'nl', t = (en, n) => nl() ? n : en;
const klem = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), glad = x => x * x * (3 - 2 * x);
const rustig = matchMedia('(prefers-reduced-motion: reduce)').matches;

// ---------------------------------------------------------------- koppen lichten op terwijl je erlangs scrolt
if (!rustig && innerWidth > 760) for (const h of $$('.oplicht')) h.innerHTML = h.textContent.trim().split(/\s+/).map(w => `<span class="wrd">${w}</span>`).join(' ');
function koppen() {
  const H = innerHeight;
  for (const h of $$('.oplicht')) {
    const r = h.getBoundingClientRect(); if (!r.height || !h.firstElementChild || r.top > H * 1.1 || r.bottom < 0) continue;
    const p = klem((H - r.top) / (H * .3)), w = h.children; for (let i = 0; i < w.length; i++) w[i].style.setProperty('--o', (.16 + .84 * klem(p * (w.length + 1.5) - i)).toFixed(2));
  }
}

// ---------------------------------------------------------------- schermen uit het programma
const SCHERMEN = [
  ['simpel', 'Simpel', 'Simple', 'Alles wat je op een feest nodig hebt: sfeer kiezen en AUTO aan.', 'All you need at a party: pick a mood and switch AUTO on.'],
  ['live', 'Live', 'Live', 'Zelf aan de knoppen: scènes, kleuren, effecten en wat elke lamp nu doet.', 'Hands on: scenes, colours, effects and what every light is doing now.'],
  ['nummers', 'Nummers', 'Tracks', 'Sleep je muziek erin. Geel loopt op naar de drop, rood en roze is vol gas.', 'Drop in your music. Yellow builds to the drop, red and pink is full power.'],
  ['lichtplan', 'Lichtplan', 'Lighting plan', 'Je tent, zaal of wagen in 3D, met de plek van elke lamp.', 'Your tent, hall or float in 3D, with a spot for every light.'],
];
const tabs = $('.schermen .tabs'), fig = $('.schermen figure'), onder = fig.querySelector('figcaption'); let scherm = 0;
fig.insertAdjacentHTML('afterbegin', `<div class="kader" style="display:grid">${SCHERMEN.map(([k], i) => `<img data-scherm="${k}" loading="lazy" width="1440" height="900" class="${i ? '' : 'aan'}">`).join('')}</div>`);
function schermen() {
  tabs.innerHTML = SCHERMEN.map((s, i) => `<button role="tab" aria-selected="${i === scherm}" tabindex="${i === scherm ? 0 : -1}">${s[nl() ? 1 : 2]}</button>`).join('');
  $$('[data-scherm]').forEach((im, i) => { im.src = `img/${im.dataset.scherm}-${nl() ? 'nl' : 'en'}.jpg`; im.alt = i === scherm ? SCHERMEN[i][nl() ? 1 : 2] : ''; im.classList.toggle('aan', i === scherm); });
  onder.textContent = SCHERMEN[scherm][nl() ? 3 : 4];
}
tabs.onclick = e => { const i = [...tabs.children].indexOf(e.target); if (i >= 0) { scherm = i; schermen(); tabs.children[i].focus({ preventScroll: true }); } };
tabs.onkeydown = e => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d) { scherm = (scherm + d + SCHERMEN.length) % SCHERMEN.length; schermen(); tabs.children[scherm].focus(); } };

// ---------------------------------------------------------------- staat jouw lamp erbij?
const veld = $('#lampzoek'), uitslag = $('#lampen'); let namen = null, haalt = null;
const plat = s => s.toLowerCase().normalize('NFD').replace(/[^a-z0-9]+/g, ' ').trim();
const haal = () => haalt ||= fetch('show/lampen.json?v=fbe70117').then(r => r.json()).then(d => { namen = Object.entries(d).flatMap(([m, l]) => l.map(n => [m, n, plat(m + ' ' + n)])); zoek(); }).catch(() => { haalt = null; });
const regel = (b, s) => { const li = document.createElement('li'), x = document.createElement('b'), y = document.createElement('span'); x.textContent = b; y.textContent = s; li.append(x, y); return li; };
let bezig = 0;
function zoek(q = plat(veld.value)) {
  if (!namen) { uitslag.replaceChildren(); return; }
  const w = q.split(' ');
  if (!q) { uitslag.replaceChildren(regel(t('Type a brand or model.', 'Typ een merk of model.'), '')); return; }
  const goed = namen.filter(n => w.every(x => n[2].includes(x))).sort((a, b) => b[2].startsWith(q) - a[2].startsWith(q)), rij = goed.slice(0, 6).map(n => regel(n[1], n[0]));
  if (goed.length > 6) rij.push(regel('+ ' + (goed.length - 6), t('more', 'meer')));
  if (!goed.length) rij.push(regel(t('Not in the list yet.', 'Die staat er nog niet bij.'), t('Any light with a DMX input works: import its GDTF or QLC+ file, or make a profile from the manual.', 'Elke lamp met een DMX-ingang werkt: lees zijn GDTF- of QLC+-bestand in, of maak een profiel met de handleiding erbij.')));
  rij.forEach((li, i) => { li.style.animationDelay = i * 35 + 'ms'; }); uitslag.replaceChildren(...rij);
}
// zolang niemand typt, typt hij zelf wat voorbeelden
const VOORBEELDEN = ['Robe', 'LED par 64', 'Stairville', 'laser', 'Chauvet Intimidator', 'Eurolite bar']; let vb = 0, tik = 0;
const typ = door => { clearTimeout(bezig); if (!door) return; const woord = VOORBEELDEN[vb % VOORBEELDEN.length]; tik++; veld.placeholder = woord.slice(0, tik); if (tik < woord.length) { bezig = setTimeout(typ, 75, true); return; } if (namen) zoek(plat(woord)); vb++; tik = 0; bezig = setTimeout(typ, 3200, true); };
veld.onfocus = () => { haal(); typ(false); tik = 0; veld.placeholder = t('Brand or model', 'Merk of model'); zoek(); }; veld.oninput = () => { haal(); zoek(); };
new IntersectionObserver(([e]) => { if (e.isIntersecting) haal(); if (!rustig && document.activeElement !== veld && !veld.value) typ(e.isIntersecting); }).observe(veld);

// ---------------------------------------------------------------- de muziek is de klok: het licht loopt altijd gelijk met wat je hoort
const klok = {
  duur: 60, basis: 31, sinds: performance.now(), loopt: !rustig, ac: null, buf: null, bron: null, aan: false, vast: null,          // vast: het scrollen bepaalt waar we zijn (null = het nummer loopt gewoon door)
  nu() {
    if (this.vast !== null) return this.vast;
    if (!this.loopt) return this.basis;
    const s = this.bron ? this.ac.currentTime - this.start - (this.ac.outputLatency || 0) : (performance.now() - this.sinds) / 1000;
    return ((this.basis + Math.max(0, s)) % this.duur + this.duur) % this.duur;
  },
  naar(s) {
    this.basis = (s % this.duur + this.duur) % this.duur; this.sinds = performance.now();
    if (this.bron) { const oud = this.bron; oud.g.gain.setTargetAtTime(0, this.ac.currentTime, .03); oud.stop(this.ac.currentTime + .2); this.bron = null; }
    if (this.aan && this.loopt) {
      const b = this.ac.createBufferSource(), g = this.ac.createGain(); b.buffer = this.buf; b.loop = true; b.loopEnd = Math.min(this.duur, this.buf.duration); b.g = g;
      this.start = this.ac.currentTime + .02; g.gain.setValueAtTime(0, this.start); g.gain.linearRampToValueAtTime(.8, this.start + .04); b.connect(g).connect(this.ac.destination); b.start(this.start, this.basis); this.bron = b;
    }
  },
  vrij() { if (this.vast === null) return; const s = this.vast; this.vast = null; this.naar(s); },
  pauze(stil) { const s = this.nu(); this.vast = null; this.loopt = !stil; this.naar(s); },
  async geluid(aan) {
    if (aan && !this.buf) { this.ac = new (window.AudioContext || window.webkitAudioContext)(); await this.ac.resume(); this.buf = await this.ac.decodeAudioData(await (await fetch('show/muziek.mp3?v=6d4496ab')).arrayBuffer()); }
    if (aan) await this.ac.resume(); const s = this.nu(); this.vast = null; this.aan = aan; if (aan) this.loopt = true; this.naar(s);
  },
};

const PLAY = 'M7 4l13 8-13 8z', PAUZE = 'M6 4h4v16H6zM14 4h4v16h-4z';
const speler = $('#speler'), kGeluid = $('#geluid'), kPauze = $('#pauze'), schuif = speler.querySelector('input'), golf = speler.querySelector('canvas'), nuTekst = $('#nu');
const NAAM = { rustig: ['Quiet part', 'Rustig stuk'], break: ['Quiet part', 'Rustig stuk'], opbouw: ['Build-up', 'Opbouw'], groove: ['On the beat', 'Op de beat'], druk: ['On the beat', 'Op de beat'], drop: ['Drop', 'Drop'], extreem: ['Drop', 'Drop'] };
let toneel = null, plan = null, secties = [];
function knoppen() {
  kGeluid.classList.toggle('aan', klok.aan); kGeluid.querySelector('.golven').style.display = klok.aan ? '' : 'none';
  kGeluid.querySelector('[data-en]').textContent = klok.aan ? 'Turn off the music' : 'Turn on the music'; kGeluid.querySelector('[data-nl]').textContent = klok.aan ? 'Zet de muziek uit' : 'Zet de muziek aan';
  kPauze.querySelector('path').setAttribute('d', klok.loopt ? PAUZE : PLAY); kPauze.setAttribute('aria-label', klok.loopt ? t('Pause', 'Pauze') : t('Play', 'Afspelen'));
  schuif.setAttribute('aria-label', t('Position in the track', 'Plek in het nummer')); kleuren();
}
kGeluid.onclick = async () => { kGeluid.disabled = true; try { await klok.geluid(!klok.aan); } catch (e) { console.warn(e); } kGeluid.disabled = false; knoppen(); };
kPauze.onclick = () => { klok.pauze(klok.loopt); knoppen(); };
schuif.oninput = () => { losVanaf(); klok.naar(Number(schuif.value)); };

function tekenGolf(nu) {
  const d = Math.min(2, devicePixelRatio || 1), W = golf.clientWidth, H = golf.clientHeight; if (!W) return;
  if (golf.width !== Math.round(W * d)) { golf.width = Math.round(W * d); golf.height = Math.round(H * d); }
  const x = golf.getContext('2d'), n = Math.min(plan.golf.length, Math.floor(W / 4)), b = W / n; x.setTransform(d, 0, 0, d, 0, 0); x.clearRect(0, 0, W, H);
  for (let i = 0; i < n; i++) {
    const j = Math.floor(i * plan.golf.length / n), s = secties[j], h = Math.max(3, plan.golf[j] * (H - 6)), geweest = i / n * klok.duur < nu;
    x.fillStyle = s === 'drop' || s === 'extreem' ? '#ff7a1a' : s === 'opbouw' ? '#ffc48f' : '#8f8b87'; x.globalAlpha = geweest ? 1 : .42; x.fillRect(i * b, (H - h) / 2, Math.max(1, b - 1.5), h);
  }
  x.globalAlpha = 1; x.fillStyle = '#fff'; x.fillRect(nu / klok.duur * W - 1, 0, 2, H);
}

// ---------------------------------------------------------------- de telefoon stuurt de tent
const KLEUREN = [['Auto', 'Auto', null], ['Warm', 'Warm', ['#ff0000', '#ff6600', '#ffcc00']], ['Cool', 'Koel', ['#0010ff', '#00e5ff', '#8000ff']], ['Pink/purple', 'Roze/paars', ['#ff00d0', '#8000ff', '#ff0070']], ['Green', 'Groen', ['#00ff30', '#9dff00', '#00ffa0']], ['White', 'Wit', ['#fff2e0']]];
const vakK = $('[data-kleuren]'); let gekozen = 0;
function kleuren() { vakK.innerHTML = KLEUREN.map(([en, n, k], i) => `<button aria-pressed="${i === gekozen}" class="${i === gekozen ? 'aan' : ''}">${k ? `<i style="background:linear-gradient(90deg,${k.map((c, j) => `${c} ${j * 100 / k.length}% ${(j + 1) * 100 / k.length}%`).join()})"></i>` : ''}${nl() ? n : en}</button>`).join(''); }
vakK.onclick = e => {
  const b = e.target.closest('button'), i = [...vakK.children].indexOf(b); if (i < 0) return; gekozen = i; kleuren(); vakK.children[i].focus({ preventScroll: true });
  if (toneel) toneel.kleur = KLEUREN[i][2] && KLEUREN[i][2].map(c => new toneel.Kleur(c));
};
const zwart = $('[data-doe=blackout]');
const blackout = aan => { zwart.classList.toggle('aan', aan); zwart.setAttribute('aria-pressed', aan); if (toneel) toneel.doelDonker = aan ? 1 : 0; };
zwart.onclick = () => blackout(!zwart.classList.contains('aan'));
$('[data-doe=drop]').onclick = () => { blackout(false); if (!klok.loopt) klok.pauze(false); losVanaf(); klok.naar(29.9); knoppen(); };
$('[data-doe=rook]').onclick = () => { if (toneel) toneel.rookExtra = Math.min(2.2, toneel.rookExtra + 1.3); };

// ---------------------------------------------------------------- de camera loopt mee met het scrollen
const STAND = {                                                           // [plek, kijkt naar, hoek]
  hero: [[.5, 3.2, 8.4], [0, 2.1, -8], 47], luister: [[-2.6, 2.7, 5.5], [1.2, 2.6, -9], 46], opbouw: [[0, 2.5, 3.2], [0, 3.4, -9], 50], drop: [[0, 2.9, 4.2], [0, 3, -9], 62],
  telefoon: [[-3.2, 3.1, 6], [2.4, 2.2, -8], 50], plan: [[8.5, 12.5, 11], [0, 0, -2.6], 44], plan2: [[-4.5, 13.5, 10], [0, 0, -2.6], 44],
};
const mengStand = (a, b, q) => a.map((x, i) => Array.isArray(x) ? x.map((y, j) => y + (b[i][j] - y) * q) : x + (b[i] - x) * q);
const delen = [['.hero', 'hero'], ['#functies', 'luister'], ['#drop', 'opbouw'], ['#telefoon', 'telefoon'], ['#ophangen', 'plan']].map(([s, k]) => [$(s), STAND[k]]);
let heetNu = false, stand = STAND.hero, muis = [0, 0], muisZ = [0, 0];
addEventListener('pointermove', e => { if (e.pointerType === 'mouse') muis = [e.clientX / innerWidth - .5, e.clientY / innerHeight - .5]; }, { passive: true });
function doelStand() {
  const H = innerHeight; let s = delen[0][1];
  for (let i = 1; i < delen.length; i++) { const top = delen[i][0].getBoundingClientRect().top; if (top < H) s = mengStand(s, i === 2 && heetNu ? STAND.drop : delen[i][1], glad(klem((H - top) / H))); }
  const q = klem(-delen[4][0].getBoundingClientRect().top / H); return q > 0 ? mengStand(s, STAND.plan2, glad(q)) : s;
}
// ---------------------------------------------------------------- het scrollen is de spoelknop: omlaag vooruit, omhoog achteruit
// Bij elke plek op de pagina hoort één moment in het nummer. Zo loopt alles gelijk: het licht, de tellers, de camera en de balk onderin.
const midden = el => { const r = el.getBoundingClientRect(); return r.top + r.height / 2 + scrollY; };
function moment() {
  const H = innerHeight, y = scrollY, A = [[0, 13], [midden($('#functies h2')) - H * .5, 18.5], [midden(meter) - H * ONDER, 23.25], [midden(meter) - H * EIND, 29.95],
    [midden($('#toestel')) - H * .5, 37], [midden($('.lijst')) - H * ONDER, 43], [midden($('.lijst')) - H * EIND, 50], [$('#toneel').offsetHeight, 59]];
  for (let i = 1; i < A.length; i++) { const [y0, t0] = A[i - 1], [y1, t1] = A[i]; if (y < y1 || i === A.length - 1) return meng(t0, t1, klem((y - y0) / Math.max(1, y1 - y0))); }
}
const meng = (a, b, q) => a + (b - a) * q;
let losY = null, vorigeY = scrollY, rust = 0, laatsteGeluid = 0, boven = true;
const losVanaf = () => { klok.vast = null; losY = scrollY; };                // op een knop gedrukt: laat maar lopen, tot er weer gescrold wordt
function spoel(ms, dt) {
  const y = scrollY, bewoog = Math.abs(y - vorigeY) > .5; vorigeY = y; if (bewoog) rust = ms; if (rustig) return;
  if (losY !== null) { if (Math.abs(y - losY) < 24) return; losY = null; }
  if (y < innerHeight * .04) { if (!boven) { boven = true; if (klok.loopt && !klok.aan) { klok.vast = null; klok.naar(31); } } return; }      // helemaal bovenaan speelt de show gewoon
  const net = boven; boven = false; const doel = moment();
  if (klok.aan) { if (bewoog && ms - laatsteGeluid > 110) { laatsteGeluid = ms; klok.naar(doel); } return; }                              // met geluid: het nummer spoelt mee, en speelt verder als je stopt
  const tel = $('#toestel').getBoundingClientRect();
  if (klok.loopt && ms - rust > 900 && tel.top < innerHeight * .8 && tel.bottom > innerHeight * .25) return klok.vrij();                  // bij de telefoon mag de show lopen: daar druk je op knoppen
  const leeft = klok.loopt ? Math.sin(ms / 800) * .22 * klem((ms - rust - 200) / 900) : 0, wil = klem(doel + leeft, 0, klok.duur - .05);     // stilstaan is niet dood: de bundels zwaaien een klein beetje
  klok.vast = net || klok.vast === null ? wil : meng(klok.vast, wil, 1 - Math.exp(-dt * 14));
}

let vorig = 0, raf = 0, zichtbaar = true, laatste = -1;
// De tellers zitten vast aan het scrollen: omlaag telt op, omhoog telt af, en net boven het midden van het scherm staan ze op hun eindstand.
const meter = $('#opbouw'), knal = $('.meter'), aantal = {}, TELLERS = $$('[data-tel]').map(el => ({ el, soort: el.dataset.tel, eind: Number(el.textContent) }));
const ONDER = .94, EIND = .46;
const hoever = el => { if (rustig) return 1; const r = el.getBoundingClientRect(), H = innerHeight; return klem((H * ONDER - (r.top + r.height / 2)) / (H * (ONDER - EIND))); };
function tellers() {
  const p = hoever($('.lijst')); for (const c of TELLERS) { const n = Math.round(p * c.eind); aantal[c.soort] = p > 0 ? n : c.eind; if (c.staat !== n) { c.staat = n; c.el.textContent = n; } }
  const opbouwP = hoever(meter), drop = opbouwP >= 1, tekst = drop ? 'DROP' : Math.round(klem(opbouwP / .93) * 100) + '%';
  if (meter.textContent !== tekst) { meter.textContent = tekst; knal.classList.toggle('knal', drop); }
}
function beeld(ms) {
  raf = requestAnimationFrame(beeld); const dt = Math.min(.1, (ms - vorig) / 1000 || .016); vorig = ms; spoel(ms, dt); tellers();
  const nu = klok.nu(), doel = doelStand(), z = rustig ? 1 : 1 - Math.exp(-dt * 4.5); stand = mengStand(stand, doel, z); muisZ = muisZ.map((x, i) => x + (muis[i] - x) * z);
  const adem = rustig || !klok.loopt ? 0 : ms / 1000, [p, k, h] = stand;
  const [s] = toneel.sectie(nu), heet = s === 'drop' || s === 'extreem', tel = nu * plan.bpm / 60 % 1, stoot = heet && !rustig ? Math.exp(-tel * 5) : 0;
  heetNu = heet; toneel.zetCamera([p[0] + muisZ[0] * 1.1 + Math.sin(adem * .17) * .22, p[1] - muisZ[1] * .5 + Math.sin(adem * .23) * .08, p[2]], k, h - stoot * .5);
  toneel.tel = aantal;
  toneel.teken(nu, ms / 1000, dt);
  if (!toneel.tempo(ms - (beeld.v || ms))) return stopTent(); beeld.v = ms;
  // de teksten die meelopen
  const naam = NAAM[s] || NAAM.druk, tekst = naam[nl() ? 1 : 0]; if (nuTekst.textContent !== tekst) nuTekst.textContent = tekst; nuTekst.classList.toggle('heet', heet);
  knal.style.setProperty('--knal', (1 + stoot * .045).toFixed(3));
  if (Math.abs(nu - laatste) > .1) { laatste = nu; tekenGolf(nu); if (document.activeElement !== schuif) schuif.value = nu; }
}
const loop = () => { cancelAnimationFrame(raf); raf = 0; beeld.v = 0; if (toneel && zichtbaar && !document.hidden) raf = requestAnimationFrame(beeld); };
function stopTent() { cancelAnimationFrame(raf); toneel = null; $('#decor').classList.remove('speelt'); speler.hidden = true; if (klok.aan) klok.geluid(false); }

async function tent() {
  const { Toneel, T } = await import('./show/toneel.js?v=53f69b48');
  const [p, b] = await Promise.all([fetch('show/plan.json?v=a679514f').then(r => r.json()), fetch('show/show.bin?v=71a3d624').then(r => r.arrayBuffer())]);
  plan = p; klok.duur = p.duur; schuif.max = p.duur; toneel = new Toneel($('#decor canvas'), p, new Uint8Array(b)); toneel.Kleur = T.Color;
  secties = p.golf.map((_, i) => toneel.sectie((i + .5) * p.duur / p.golf.length)[0]);
  new ResizeObserver(() => toneel?.maat()).observe($('#decor')); new IntersectionObserver(([e]) => { zichtbaar = e.isIntersecting; if (!zichtbaar && klok.aan) klok.geluid(false).then(knoppen); loop(); }).observe($('#toneel'));
  document.addEventListener('visibilitychange', loop); $('#decor canvas').addEventListener('webglcontextlost', stopTent);
  stand = doelStand(); speler.hidden = false; knoppen(); loop(); requestAnimationFrame(() => requestAnimationFrame(() => $('#decor').classList.add('speelt')));
}

const nav = $('nav.over'), scrol = () => { koppen(); tellers(); nav.classList.toggle('vast', scrollY > 40); /* zodra je scrolt een dichte balk: er schuift tekst onderdoor */ };
addEventListener('scroll', scrol, { passive: true }); addEventListener('resize', scrol); scrol();
document.addEventListener('taal', () => { schermen(); zoek(); knoppen(); scrol(); laatste = -1; }); schermen(); knoppen(); zoek();
const kan = () => { try { return !!document.createElement('canvas').getContext('webgl2'); } catch (e) { return false; } };
if (kan() && !navigator.connection?.saveData) (window.requestIdleCallback || setTimeout)(() => tent().catch(e => { console.warn(e); stopTent(); }), { timeout: 800 });
