// De tent op de voorpagina. Het licht is een opname van LumiBeat zelf (show.bin, gemaakt met tools/website/show_opname.py); hier wordt het alleen getekend:
// bundels in de rook, het publiek als schaduw en een gloed eroverheen. Eén canvas achter de hele bovenkant van de pagina; scrollen stuurt de camera.
import * as T from './three.module.min.js';

const RAD = Math.PI / 180, KOPSNEL = 150, V = (x, y, z) => new T.Vector3(x, y, z);
const kans = i => { const q = Math.sin(i * 127.1 + 11.7) * 43758.5453; return q - Math.floor(q); };
const meng = (a, b, t) => a + (b - a) * t;

const RUIS = `float h3(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float ruis(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}`;

function bundelStof() {
  return new T.ShaderMaterial({
    uniforms: { kleur: { value: new T.Color(0, 0, 0) }, kracht: { value: 0 }, tijd: { value: 0 }, lengte: { value: 5 } },
    vertexShader: `varying float v;varying vec3 n,k,w;void main(){v=1.-uv.y;n=normalize(normalMatrix*normal);vec4 m=modelMatrix*vec4(position,1.);w=m.xyz;vec4 p=viewMatrix*m;k=normalize(-p.xyz);gl_Position=projectionMatrix*p;}`,
    fragmentShader: `uniform vec3 kleur;uniform float kracht,tijd,lengte;varying float v;varying vec3 n,k,w;${RUIS}
      void main(){float rand=pow(max(abs(dot(n,k))/max(length(n)*length(k),1e-4),1e-4),2.2),af=v*lengte;float dal=1./(1.+.16*af+.02*af*af)*smoothstep(1.,.72,v);
      float rook=.45+.9*ruis(w*.9+vec3(tijd*.22,-tijd*.1,tijd*.16))*(.55+.7*ruis(w*2.7-vec3(tijd*.3,0.,tijd*.2)));
      gl_FragColor=vec4(kleur*(1.+1.6*exp(-af*1.6))*kracht*rand*dal*rook,1.);}`,
    transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide,
  });
}

function vlek() {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  for (const [p, a] of [[0, 1], [.12, .72], [.3, .3], [.6, .07], [1, 0]]) g.addColorStop(p, `rgba(255,255,255,${a})`);
  x.fillStyle = g; x.fillRect(0, 0, 128, 128); return new T.CanvasTexture(c);
}

/** Acht mensen als schaduw, van achteren: met de handen omlaag, omhoog, klappend of met een telefoon. */
function mensen() {
  const c = document.createElement('canvas'), W = 256, H = 512; c.width = W * 8; c.height = H;
  const x = c.getContext('2d'); x.lineCap = x.lineJoin = 'round'; x.fillStyle = x.strokeStyle = '#fff';
  const arm = (pts, d) => { x.lineWidth = d; x.beginPath(); x.moveTo(...pts[0]); x.quadraticCurveTo(...pts[1], ...pts[2]); x.stroke(); };
  const houding = [[], [[1, 'op'], [-1, 'op']], [], [[1, 'op']], [], [[-1, 'op']], [[1, 'tel']], []];
  houding.forEach((armen, i) => {
    const s = 1 + (kans(i) - .5) * .14, o = i * W + W / 2; x.save(); x.translate(o, 0);
    x.beginPath(); x.ellipse(0, 200, 23 * s, 30 * s, 0, 0, 7); x.fill();                                              // hoofd
    if (i % 3 === 1) { x.beginPath(); x.ellipse(0, 202, 27, 34, 0, 0, 7); x.fill(); x.beginPath(); x.moveTo(-27, 202); x.quadraticCurveTo(-34, 256, -27, 280); x.lineTo(27, 278); x.quadraticCurveTo(34, 256, 27, 202); x.fill(); }      // lang haar
    if (i === 4) { x.beginPath(); x.ellipse(0, 190, 25, 23, 0, Math.PI, 0); x.fill(); x.fillRect(-25, 188, 50, 7); }                   // pet
    x.fillRect(-12, 215, 24, 34);
    const b = 62 * s; x.beginPath(); x.moveTo(-14, 236); x.quadraticCurveTo(-b, 246, -b, 292); x.lineTo(-b * .86, 512); x.lineTo(b * .86, 512); x.lineTo(b, 292); x.quadraticCurveTo(b, 246, 14, 236); x.fill();
    for (const [k, h] of armen) {
      if (h === 'op') { const q = kans(i * 5 + k) * 18, ex = k * (b + 20), ey = 206, hx = k * (b + 2 + q), hy = 128 - q; arm([[k * (b - 13), 270], [k * (b + 12), 246], [ex, ey]], 25); arm([[ex, ey], [k * (b + 18), 172], [hx, hy]], 18);
        x.lineWidth = 15; x.beginPath(); x.moveTo(hx, hy); x.lineTo(hx - k * 2, hy - 16); x.stroke(); x.lineWidth = 6; for (const v of [-7, -2, 3, 8]) { x.beginPath(); x.moveTo(hx + v * .8, hy - 14); x.lineTo(hx + v * 1.5 - k * 2, hy - 38 + Math.abs(v)); x.stroke(); } }
      if (h === 'tel') { arm([[k * (b - 12), 272], [k * (b + 14), 200], [k * 44, 120]], 24); x.save(); x.translate(k * 40, 96); x.rotate(-.1); x.fillRect(-10, -20, 21, 40); x.restore(); }
    }
    if (!armen.length) { arm([[-(b - 10), 282], [-(b + 12), 350], [-(b - 4), 430]], 26); arm([[b - 10, 282], [b + 12, 350], [b - 4, 430]], 26); }
    x.restore();
  });
  const t = new T.CanvasTexture(c); t.anisotropy = 4; return t;
}

export class Toneel {
  constructor(canvas, plan, bytes) {
    this.canvas = canvas; this.plan = plan; this.r = plan.ruimte; this.data = bytes;
    this.gl = new T.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
    this.gl.outputColorSpace = T.LinearSRGBColorSpace; this.gl.autoClear = false;
    this.scene = new T.Scene(); this.camera = new T.PerspectiveCamera(50, 1, .05, 120);
    this.vlek = vlek(); this.schaal = 1; this.duur = [];
    this.kleur = null; this.donker = 0; this.doelDonker = 0; this.rookExtra = 0; this.tel = null; this.sprong = 0; this.kleurMate = 0;
    this.gloed = new T.Color(0, 0, 0); this.kracht = 0;
    this.stap = 2; for (const l of plan.lampen) { l.op = this.stap; this.stap += l.s === 'rook' ? 1 : l.n * 3 + (l.s === 'moving' ? 4 : 0); }
    this.n = Math.floor(bytes.length / this.stap);
    this.maakZaal(); this.maakLampen(); this.maakPubliek(); this.maakNabewerking(); this.maat();
  }

  plek(x, y, z) { return V(x - this.r.b / 2, z, y - this.r.l / 2); }

  // ------------------------------------------------------------ wat stilstaat
  maakZaal() {
    const { b, l, h, nok, vak } = this.r, P = (...a) => this.plek(...a), g = this.zaal = new T.Group(); this.scene.add(g);
    this.vloer = new T.Mesh(new T.PlaneGeometry(b + 60, l + 60), new T.ShaderMaterial({
      uniforms: { gloed: { value: this.gloed }, maat: { value: new T.Vector2(b / 2, l / 2) } },
      vertexShader: 'varying vec3 w;void main(){vec4 m=modelMatrix*vec4(position,1.);w=m.xyz;gl_Position=projectionMatrix*viewMatrix*m;}',
      fragmentShader: `uniform vec3 gloed;uniform vec2 maat;varying vec3 w;void main(){vec2 q=abs(w.xz)-maat;float buiten=smoothstep(0.,5.,max(q.x,q.y));
        vec2 r=abs(fract(w.xz-.5)-.5)/fwidth(w.xz);float lijn=(1.-min(min(r.x,r.y),1.))*.02*(1.-buiten);
        float d=exp(-.12*length(w.xz-vec2(0.,-maat.y+3.)));gl_FragColor=vec4((vec3(.006)+gloed*.05*d)*(1.-buiten)+lijn,1.);}` }));
    this.vloer.rotation.x = -Math.PI / 2; g.add(this.vloer);
    // het zeil: vangt de kleur van de show, het meest boven het podium
    const zeil = this.zeil = new T.ShaderMaterial({ side: T.BackSide, uniforms: { gloed: { value: this.gloed }, l: { value: l } },
      vertexShader: 'varying vec3 w;void main(){vec4 m=modelMatrix*vec4(position,1.);w=m.xyz;gl_Position=projectionMatrix*viewMatrix*m;}',
      fragmentShader: `uniform vec3 gloed;uniform float l;varying vec3 w;${RUIS}void main(){float d=length(w-vec3(0.,1.5,-l*.5+2.));float plooi=.8+.2*sin(w.z*2.5+sin(w.y*1.3)*1.2)+.12*ruis(w*1.4);
        gl_FragColor=vec4(vec3(.004,.004,.005)+gloed*.05*plooi*exp(-.17*d),1.);}` });
    const vlak = pts => { const q = new T.BufferGeometry().setFromPoints(pts); g.add(new T.Mesh(q, zeil)); };
    const [a, c, e, f, t1, t2] = [P(0, 0, h), P(b, 0, h), P(0, l, h), P(b, l, h), P(b / 2, 0, nok), P(b / 2, l, nok)], [a0, c0, e0, f0] = [P(0, 0, 0), P(b, 0, 0), P(0, l, 0), P(b, l, 0)];
    vlak([a, e, t1, e, t2, t1]); vlak([c, t1, f, f, t1, t2]); vlak([a, t1, c]); vlak([a0, a, c, a0, c, c0]); vlak([a0, e0, a, e0, e, a]); vlak([c0, c, f0, f0, c, f]);
    // staal: spanten en truss, oplichtend in de kleur van de show
    this.staal = new T.LineBasicMaterial({ color: '#000' }); this.buis = new T.MeshBasicMaterial({ color: '#000' });
    const buizen = [], kruis = [], buis = (p, q, d) => buizen.push([p, q, d]);
    for (let i = 0, n = Math.round(l / vak); i <= n; i++) { const y = l * i / n; buis(P(.06, y, 0), P(.06, y, h), .1); buis(P(b - .06, y, 0), P(b - .06, y, h), .1); buis(P(.06, y, h), P(b / 2, y, nok), .08); buis(P(b - .06, y, h), P(b / 2, y, nok), .08); }
    for (const ln of this.plan.lijnen.filter(x => x.hang === 'truss')) {
      const p = P(ln.x1, ln.y1, ln.h + .2), q = P(ln.x2, ln.y2, ln.h + .2), as = q.clone().sub(p).normalize(), dw = V(-as.z, 0, as.x), lang = p.distanceTo(q), n = Math.round(lang / .45);
      const hoek = [[1, 1], [-1, 1], [-1, -1], [1, -1]].map(([s, u]) => dw.clone().multiplyScalar(s * .15).add(V(0, u * .15, 0)));
      hoek.forEach(o => buis(p.clone().add(o), q.clone().add(o), .045));
      for (let i = 0; i < n; i++) hoek.forEach((o, j) => { const w = hoek[(j + 1) % 4], A = p.clone().addScaledVector(as, i * lang / n), B = p.clone().addScaledVector(as, (i + 1) * lang / n); kruis.push(A.add(i % 2 ? o : w), B.add(i % 2 ? w : o)); });
    }
    const im = new T.InstancedMesh(new T.CylinderGeometry(.5, .5, 1, 6), this.buis, buizen.length), o = new T.Object3D();
    buizen.forEach(([p, q, d], i) => { o.position.copy(p).add(q).multiplyScalar(.5); o.quaternion.setFromUnitVectors(V(0, 1, 0), q.clone().sub(p).normalize()); o.scale.set(d, p.distanceTo(q), d); o.updateMatrix(); im.setMatrixAt(i, o.matrix); });
    im.frustumCulled = false; g.add(im); const kr = new T.LineSegments(new T.BufferGeometry().setFromPoints(kruis), this.staal); kr.frustumCulled = false; g.add(kr);
    // podium en DJ-tafel
    this.zwart = new T.MeshBasicMaterial({ color: '#020202' });
    for (const p of this.plan.punten) if (p.soort === 'podium') this.podium = p;
    const pd = this.podium, dj = this.plan.punten.find(p => p.soort === 'dj'), doos = (m, x, y, z, bx, hy, dz) => { const q = new T.Mesh(new T.BoxGeometry(bx, hy, dz), m); q.position.copy(P(x, y, z)); g.add(q); return q; };
    if (pd) { doos(this.zwart, pd.x, pd.y, .2, pd.b, .4, pd.d); this.rand = doos(this.buis, pd.x, pd.y + pd.d / 2, .4, pd.b, .03, .03); }
    if (dj) { doos(this.zwart, dj.x, dj.y + .25, .95, dj.b, 1.1, .6); doos(this.buis, dj.x, dj.y + .56, 1.5, dj.b, .025, .025); this.dj = [dj.x, dj.y - .2]; }
  }

  // ------------------------------------------------------------ de lampen
  maakLampen() {
    const huis = new T.MeshBasicMaterial({ color: '#060606' }); this.huis = huis; this.lampen = [];
    const kegel = new T.CylinderGeometry(.045, 1, 1, 40, 12, true); kegel.translate(0, -.5, 0);
    const plat = new T.PlaneGeometry(1, 1), gl = this.vlek, additief = { map: gl, transparent: true, depthWrite: false, blending: T.AdditiveBlending };
    for (const lp of this.plan.lampen) {
      const g = new T.Group(), plek = this.plek(lp.x, lp.y, lp.z), hangt = lp.z > 1.2, yaw = lp.yaw * RAD, k = lp.kantel * RAD; this.scene.add(g);
      const o = { lp, g, plek, hangt, delen: [], richting: V(Math.sin(yaw) * Math.cos(k), -Math.sin(k), Math.cos(yaw) * Math.cos(k)), dwars: V(Math.cos(yaw), 0, -Math.sin(yaw)), aan: 1 };
      this.lampen.push(o); if (lp.s === 'rook') continue;
      const deel = (vanaf, hoek, grootte) => {
        const m = new T.Mesh(kegel, bundelStof()), v = new T.Mesh(plat, new T.MeshBasicMaterial(additief)), s = new T.Sprite(new T.SpriteMaterial({ ...additief, depthTest: true }));
        m.frustumCulled = false; v.rotation.x = -Math.PI / 2; s.position.copy(vanaf); g.add(m, v, s); o.delen.push({ m, v, s, vanaf, hoek, grootte, k: new T.Color(), h: 0 });
      };
      if (lp.s === 'bar') {
        const kist = new T.Mesh(new T.BoxGeometry(1, .09, .1), huis); kist.position.copy(plek); kist.quaternion.setFromUnitVectors(V(1, 0, 0), o.dwars); g.add(kist);
        for (let i = 0; i < lp.n; i++) deel(plek.clone().addScaledVector(o.dwars, (i + .5) / lp.n - .5).addScaledVector(o.richting, .06), 7, .3);
      } else {
        const vorm = new T.CylinderGeometry(lp.s === 'moving' ? .13 : .11, .1, .28, 14); vorm.rotateX(Math.PI / 2); o.kop = new T.Mesh(vorm, huis); o.kop.position.copy(plek); g.add(o.kop);
        if (lp.s === 'moving') { const voet = new T.Mesh(new T.BoxGeometry(.34, .12, .28), huis); voet.position.copy(plek).y += hangt ? .22 : -.2; g.add(voet); }
        deel(plek.clone(), lp.s === 'moving' ? 3.1 : 12, lp.s === 'moving' ? 1 : .7);
      }
    }
  }

  maakPubliek() {
    const rijen = [], { b, l } = this.r, van = (this.podium ? this.podium.y + this.podium.d / 2 : 3) + 2.2;
    for (let y = van, r = 0; y < l - 1; y += .82, r++) for (let x = .7 + (r % 2) * .35, i = 0; x < b - .5; x += .62 + kans(r * 31 + i) * .5, i++) if (kans(r * 17 + i * 3) > .2 && y < l * .72) rijen.push([x, y + kans(i * 9 + r) * .4]);
    const n = rijen.length + 1, geo = new T.InstancedBufferGeometry().copy(new T.PlaneGeometry(1, 2)), pos = new Float32Array(n * 4), soort = new Float32Array(n * 2);
    const zet = (i, x, y, z, s, f) => { const p = this.plek(x, y, z); pos.set([p.x, p.y, p.z, s], i * 4); soort.set([f, kans(i * 5.3)], i * 2); };
    rijen.sort((p, q) => p[1] - q[1]).forEach(([x, y], i) => zet(i + 1, x, y, 0, .92 + kans(i * 2.2) * .16, Math.floor(kans(i * 3.7) * 8)));
    const dj = this.dj || [b / 2, 2]; zet(0, dj[0], dj[1], .4, 1, 4);
    geo.setAttribute('plek', new T.InstancedBufferAttribute(pos, 4)); geo.setAttribute('soort', new T.InstancedBufferAttribute(soort, 2)); geo.instanceCount = n;
    this.volk = new T.Mesh(geo, new T.ShaderMaterial({
      uniforms: { kaart: { value: mensen() }, gloed: { value: this.gloed }, tel: { value: 0 }, druk: { value: 0 }, z0: { value: -l / 2 } }, transparent: true, depthWrite: true,
      vertexShader: `attribute vec4 plek;attribute vec2 soort;uniform float tel,druk;varying vec2 u;varying float ver,hoog;void main(){u=vec2((uv.x+soort.x)/8.,uv.y);hoog=uv.y;
        vec3 c=plek.xyz;vec3 naar=normalize(vec3(cameraPosition.x-c.x,0.,cameraPosition.z-c.z));vec3 z=vec3(naar.z,0.,-naar.x);
        float f=fract(tel+soort.y*.12);float hup=druk*(.03+.1*soort.y)*4.*f*(1.-f);float zwaai=sin((tel*.5+soort.y)*6.2832)*.05*(.4+druk);
        vec3 w=c+z*(position.x*plek.w+zwaai*uv.y)+vec3(0.,(position.y+1.)*1.32*plek.w+hup,0.);
        ver=length(cameraPosition-w);gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`,
      fragmentShader: `uniform sampler2D kaart;uniform vec3 gloed;varying vec2 u;varying float ver,hoog;void main(){float a=texture2D(kaart,u).a;if(a<.5)discard;
        vec2 e=min(vec2(fwidth(u.x),fwidth(u.y))*2.2,vec2(.0012,.007));float rand=1.-min(texture2D(kaart,u+vec2(0.,e.y)).a,texture2D(kaart,u+vec2(e.x,e.y*.6)).a*texture2D(kaart,u+vec2(-e.x,e.y*.6)).a);
        gl_FragColor=vec4(vec3(.0025)+gloed*(.012*smoothstep(2.,14.,ver)+rand*.13*smoothstep(.4,.95,hoog)*smoothstep(1.,7.,ver)),1.);}` }));
    this.volk.frustumCulled = false; this.volk.renderOrder = -1; this.scene.add(this.volk);
  }

  // ------------------------------------------------------------ gloed, contrast en korrel
  maakNabewerking() {
    const vs = 'varying vec2 u;void main(){u=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}', geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
    const maak = (fs, un) => { const m = new T.Mesh(geo, new T.ShaderMaterial({ vertexShader: vs, fragmentShader: fs, uniforms: un, depthTest: false, depthWrite: false })), s = new T.Scene(); m.frustumCulled = false; s.add(m); return { s, u: un }; };
    this.kam = new T.Camera();
    this.waas = maak('uniform sampler2D t;uniform vec2 d;uniform float drempel;varying vec2 u;void main(){vec3 c=vec3(0.);float w[5];w[0]=.227;w[1]=.194;w[2]=.121;w[3]=.054;w[4]=.016;for(int i=-4;i<=4;i++){vec3 q=texture2D(t,u+d*float(i)).rgb;if(!(q.r<60.&&q.g<60.&&q.b<60.))q=vec3(0.);c+=max(q-drempel,0.)*w[i<0?-i:i];}gl_FragColor=vec4(c,1.);}', { t: { value: null }, d: { value: new T.Vector2() }, drempel: { value: 0 } });
    this.slot = maak(`uniform sampler2D t,a,b;uniform float tijd,licht;varying vec2 u;float r(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233))+tijd)*43758.5453);}
      void main(){vec3 c=texture2D(t,u).rgb;if(!(c.r+c.g+c.b<400.))c=vec3(1.);c+=texture2D(a,u).rgb*.55+texture2D(b,u).rgb*.75;c*=licht;c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14);c=pow(clamp(c,0.,1.),vec3(1./2.2));
      vec2 q=u-.5;c*=1.-dot(q,q)*.7;c+=(r(gl_FragCoord.xy)-.5)*.022;gl_FragColor=vec4(c,1.);}`, { t: { value: null }, a: { value: null }, b: { value: null }, tijd: { value: 0 }, licht: { value: 1 } });
    const doek = (s = 0) => new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, samples: s, depthBuffer: s > 0 });
    this.beeld = doek(2); this.k1 = doek(); this.k2 = doek(); this.g1 = doek(); this.g2 = doek();
  }

  maat() {
    const w = this.canvas.clientWidth, h = this.canvas.clientHeight; if (!w || !h) return;
    const dpr = Math.min(1.25, window.devicePixelRatio || 1) * this.schaal * Math.min(1, Math.sqrt(2.2e6 / (w * h * Math.min(1.25, window.devicePixelRatio || 1) ** 2))), W = Math.round(w * dpr), H = Math.round(h * dpr);
    this.gl.setSize(W, H, false); this.beeld.setSize(W, H); const q = (d, n) => d.setSize(Math.max(2, W / n | 0), Math.max(2, H / n | 0)); q(this.k1, 4); q(this.k2, 4); q(this.g1, 16); q(this.g2, 16);
    this.W = W; this.H = H; this.verhouding = w / h; this.camera.aspect = this.verhouding;
  }

  /** Een trage computer krijgt een grover beeld, tot het vlot loopt. Geeft false als zelfs dat niet helpt. */
  tempo(ms) {
    if (ms > 500) return true; this.duur.push(ms); if (this.duur.length < 14) return true;
    const g = this.duur.sort((a, b) => a - b)[7]; this.duur = [];
    if (g > 24 && this.schaal > .35) { this.schaal = Math.max(.35, this.schaal * .7); this.maat(); return true; }
    return g < 60 || this.schaal > .36;
  }

  zetCamera(p, naar, hoek) {
    this.camera.position.set(...p); this.camera.lookAt(...naar);
    this.camera.fov = this.verhouding < 1 ? Math.min(82, hoek * (1 + (1 - this.verhouding) * .75)) : hoek; this.camera.updateProjectionMatrix();
  }

  sectie(t) { const i = Math.floor(t * this.plan.fps) % this.n * this.stap; return [this.plan.secties[this.data[i]], this.data[i + 1] / 255]; }

  bereik(van, d) {
    const { b, l, h, nok } = this.r; let t = 40, vloer = false;
    if (d.y < -.01) { const q = -van.y / d.y; if (q < t) { t = q; vloer = true; } }
    for (const [p, r, g] of [[van.x, d.x, b / 2], [van.z, d.z, l / 2]]) if (Math.abs(r) > .001) { const q = ((r > 0 ? g : -g) - p) / r; if (q > 0 && q < t) { t = q; vloer = false; } }
    if (d.y > .01) { const q = ((h + nok) / 2 - van.y) / d.y; if (q > 0 && q < t) { t = q; vloer = false; } }
    return [Math.max(.3, t), vloer];
  }

  /** t = plek in de muziek (s), klok = gewone tijd (s), dt = sinds het vorige beeld. */
  teken(t, klok, dt) {
    const D = this.data, f = (t * this.plan.fps % this.n + this.n) % this.n, i0 = Math.floor(f), a = i0 * this.stap, b = (i0 + 1) % this.n * this.stap, m = f - i0;
    const naar = V(0, 0, 0), k = new T.Color(), som = [0, 0, 0], z = V(0, 0, 1), omlaag = V(0, -1, 0), oog = this.camera.position, zacht = 1 - Math.exp(-dt * 7), na = 1 - Math.exp(-dt * (15 - 10 * this.sprong)); this.sprong = Math.max(0, this.sprong - dt / .9);
    this.donker += (this.doelDonker - this.donker) * (1 - Math.exp(-dt * 18));
    this.kleurMate += ((this.kleur ? 1 : 0) - this.kleurMate) * zacht; if (this.kleur) this.kleurNu = this.kleur;
    const helder = 1 - this.donker, nr = {};
    for (const o of this.lampen) {
      const { lp } = o, doel = (nr[lp.s] = (nr[lp.s] || 0) + 1) <= (this.tel?.[lp.s] ?? 99) ? 1 : 0;      // tel: zoveel van elke soort hangen er al
       o.aan += (doel - o.aan) * (1 - Math.exp(-dt * 9)); o.g.visible = o.aan > .01; if (!o.g.visible || lp.s === 'rook') continue;
      const q = lp.op, d = o.kop || o.delen[0]; naar.copy(o.richting);
      if (lp.s === 'moving') {
        const lees = (p, w) => (D[p + w] | D[p + w + 1] << 8) / 65535, w = q + lp.n * 3, pan = lp.yaw * RAD + (meng(lees(a, w), lees(b, w), m) - .5) * 540 * RAD, tilt = (meng(lees(a, w + 2), lees(b, w + 2), m) - .5) * 270 * RAD;
        naar.set(Math.sin(pan) * Math.sin(tilt), (o.hangt ? -1 : 1) * Math.cos(tilt), Math.cos(pan) * Math.sin(tilt));
        // een kop draait nooit sneller dan een echte (KOPSNEL graden per seconde), ook niet bij een sprong in het nummer
        if (o.naar) { const hoek = o.naar.angleTo(naar), stap = Math.min(1 - Math.exp(-dt * 16), dt * KOPSNEL * RAD * (1 - .45 * this.sprong) / Math.max(hoek, 1e-4)); if (hoek > 3) naar.x += .05; naar.copy(o.naar.lerp(naar, stap).normalize()); } else o.naar = naar.clone();
      }
      if (o.kop) { o.kop.quaternion.setFromUnitVectors(z, naar); o.g.scale.setScalar(1); }
      o.delen.forEach((x, j) => {
        const p = q + j * 3; k.setRGB(meng(D[a + p], D[b + p], m) / 255, meng(D[a + p + 1], D[b + p + 1], m) / 255, meng(D[a + p + 2], D[b + p + 2], m) / 255);
        let h = Math.max(k.r, k.g, k.b); if (h > 0) k.setRGB(h * Math.pow(k.r / h, 2), h * Math.pow(k.g / h, 2), h * Math.pow(k.b / h, 2));      // schermkleur naar lichtkleur
        if (this.kleurMate > .001 && h > .001) { const e = this.kleurNu[(lp.id + (lp.s === 'bar' ? j >> 1 : 0)) % this.kleurNu.length]; k.r = meng(k.r, e.r * h, this.kleurMate); k.g = meng(k.g, e.g * h, this.kleurMate); k.b = meng(k.b, e.b * h, this.kleurMate); }
        k.multiplyScalar(helder * o.aan);
        x.k.lerp(k, na); h = Math.max(x.k.r, x.k.g, x.k.b); som[0] += x.k.r / lp.n; som[1] += x.k.g / lp.n; som[2] += x.k.b / lp.n;
        x.m.visible = x.v.visible = x.s.visible = h > .012; if (!x.m.visible) return;
        const [r, vloer] = this.bereik(x.vanaf, naar), breed = Math.tan(x.hoek * RAD) * r, u = x.m.material.uniforms, soort = lp.s === 'moving' ? 3.4 : lp.s === 'bar' ? .3 : .42;
        x.m.position.copy(x.vanaf); x.m.scale.set(breed, r, breed); x.m.quaternion.setFromUnitVectors(omlaag, naar);
        u.kleur.value.copy(x.k); u.kracht.value = soort * (1 + this.rookExtra); u.tijd.value = klok; u.lengte.value = r;
        // recht in de lens kijken is veel feller dan van opzij
        const kijk = V(oog.x - x.vanaf.x, oog.y - x.vanaf.y, oog.z - x.vanaf.z), ver = kijk.length(), recht = Math.max(0, kijk.dot(naar) / ver), fel = .5 + 4.5 * Math.pow(recht, lp.s === 'moving' ? 26 : 5);
        x.s.scale.setScalar(x.grootte * (.45 + .32 * fel)); x.s.position.copy(x.vanaf).addScaledVector(naar, .16); x.s.material.color.copy(x.k).multiplyScalar(fel).addScalar(h * fel * .22);
        x.v.visible = vloer; if (vloer) { const s = Math.min(9, breed * 3.4 / Math.max(.35, Math.sqrt(-naar.y))); x.v.position.set(x.vanaf.x + naar.x * r, .012 + (j % 5) * .002, x.vanaf.z + naar.z * r); x.v.scale.set(s, s, 1); x.v.material.color.copy(x.k).multiplyScalar(lp.s === 'moving' ? .55 : .1); }
      });
    }
    const top = Math.max(...som); this.kracht += (Math.min(1, top / 9) - this.kracht) * na; k.setRGB(...som).multiplyScalar(top > 0 ? Math.min(1, top / 9) * 3 / top : 0); this.gloed.lerp(k, 1 - Math.exp(-dt * 12));
    const st = (b1, g1) => new T.Color(b1 + this.gloed.r * g1, b1 + this.gloed.g * g1, b1 + this.gloed.b * g1); this.buis.color.copy(st(.012, .05)); this.staal.color.copy(st(.014, .055)); this.huis.color.copy(st(.004, .008));
    const v = this.volk.material.uniforms; v.tel.value = t * this.plan.bpm / 60; const [s] = this.sectie(t), druk = { rustig: .15, break: .1, opbouw: .45, groove: .6, druk: .8, drop: 1, extreem: 1 }[s] ?? .2; v.druk.value += (druk - v.druk.value) * (1 - Math.exp(-dt * 3));
    this.rookExtra *= Math.exp(-dt * .25);
    const g = this.gl, veeg = (bron, doel, dx, dy, dr) => { const u = this.waas.u; u.t.value = bron.texture; u.d.value.set(dx, dy); u.drempel.value = dr; g.setRenderTarget(doel); g.render(this.waas.s, this.kam); };
    g.setRenderTarget(this.beeld); g.setClearColor(0x000000, 1); g.clear(); g.render(this.scene, this.camera);
    const x4 = 4 / this.W, y4 = 4 / this.H; veeg(this.beeld, this.k1, x4, 0, .35); veeg(this.k1, this.k2, 0, y4, 0); veeg(this.k2, this.g1, x4 * 4, 0, 0); veeg(this.g1, this.g2, 0, y4 * 4, 0); veeg(this.g2, this.g1, x4 * 6, 0, 0); veeg(this.g1, this.g2, 0, y4 * 6, 0);
    const u = this.slot.u; u.t.value = this.beeld.texture; u.a.value = this.k2.texture; u.b.value = this.g2.texture; u.tijd.value = klok % 10; g.setRenderTarget(null); g.render(this.slot.s, this.kam);
  }
}
export { T };
