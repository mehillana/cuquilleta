// Cuquilleta · el món: una roca petita enmig del riu amb una caseta a sobre. Obres la porta i ja hi ha el riu.
import * as THREE from 'three';

const mat = (color, extra = {}) => new THREE.MeshStandardMaterial({ color, flatShading: true, roughness: 0.85, metalness: 0, ...extra });
const caixa = (w, h, d, color, x = 0, y = 0, z = 0, extra) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(color, extra)); m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; return m; };
const soroll = (x, z) => Math.sin(x * 1.7 + 1.3) * Math.cos(z * 1.3 + 0.7) * 0.5 + Math.sin(x * 3.1 + z * 2.3) * 0.25 + Math.sin(x * 7.1 - z * 5.3) * 0.08;

export const ROCA_Y = 1.05;                 // alçada de dalt de la roca
export const TERRA = ROCA_Y + 0.1;          // el terra de la caseta
export const CASA = { x: 0, z: 0, w: 4, d: 4 }; // interior de 4×4 caselles
export const PORTA_X = -0.5;                // centre de la porta (davant, z = +2)
export const LLINDAR = { x0: PORTA_X - 0.62, x1: PORTA_X + 0.62, z0: 2.1, z1: 2.95 }; // el graó de fusta damunt l'aigua

// forma de la roca: un quadrat arrodonit, més pla pel davant
function radiRoca(a, R) { const c = Math.abs(Math.cos(a)), s = Math.abs(Math.sin(a)); let r = R / Math.pow(Math.pow(c, 4) + Math.pow(s, 4), 0.25); if (Math.sin(a) > 0) r /= 1 + 0.16 * Math.sin(a); return r; }

export function creaMon(scene) {
  const mon = { finestres: [], sostre: [], parets: { davant: [], darrere: [], esquerra: [], dreta: [] }, socols: { davant: [], darrere: [], esquerra: [], dreta: [] }, fum: [], neu: [], fulles: [], herba: [], flors: [], ones: [], nuvols: [], flotants: [] };
  const Y = ROCA_Y;

  /* ---------- cel ---------- */
  const cel = new THREE.Mesh(new THREE.SphereGeometry(220, 32, 16), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { dalt: { value: new THREE.Color(0x5aa7e0) }, horitzo: { value: new THREE.Color(0xd4ecf6) }, sol: { value: new THREE.Vector3(0, 1, 0) }, colorSol: { value: new THREE.Color(0xfff0c0) }, nit: { value: 0 } },
    vertexShader: `varying vec3 vP;
void main() { vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `uniform vec3 dalt; uniform vec3 horitzo; uniform vec3 sol; uniform vec3 colorSol; uniform float nit; varying vec3 vP;
void main() {
  float h = clamp(vP.y, 0.0, 1.0);
  vec3 c = mix(horitzo, dalt, pow(h, 0.5));
  vec3 s = normalize(sol); float d = max(dot(vP, s), 0.0);
  float sobre = smoothstep(-0.05, 0.05, s.y);
  c += colorSol * (pow(d, 900.0) * 6.0 + pow(d, 30.0) * 0.35 + pow(d, 4.0) * 0.12) * sobre;
  c += vec3(1.0, 0.55, 0.3) * pow(1.0 - h, 6.0) * pow(d, 2.0) * 0.5 * smoothstep(0.35, 0.0, abs(s.y));
  if (vP.y < 0.0) c = horitzo;
  gl_FragColor = vec4(c, 1.0);
}`,
  }));
  scene.add(cel); mon.cel = cel;
  // estrelles i lluna
  { const g = new THREE.BufferGeometry(), p = []; for (let i = 0; i < 700; i++) { const a = Math.random() * Math.PI * 2, b = Math.asin(Math.random() * 0.92 + 0.06); p.push(Math.cos(a) * Math.cos(b) * 200, Math.sin(b) * 200, Math.sin(a) * Math.cos(b) * 200); } g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
    mon.estrelles = new THREE.Points(g, new THREE.PointsMaterial({ color: 0xffffff, size: 1.4, sizeAttenuation: false, transparent: true, opacity: 0, fog: false, depthWrite: false })); scene.add(mon.estrelles); }
  mon.lluna = new THREE.Mesh(new THREE.SphereGeometry(5, 20, 14), new THREE.MeshBasicMaterial({ color: 0xfff6dd, fog: false, transparent: true })); scene.add(mon.lluna);
  // núvols tous
  for (let i = 0; i < 9; i++) {
    const n = new THREE.Group(), m = new THREE.MeshStandardMaterial({ color: 0xffffff, flatShading: true, roughness: 1, transparent: true, opacity: 0.95 });
    const k = 3 + (i % 3);
    for (let j = 0; j < k; j++) { const b = new THREE.Mesh(new THREE.IcosahedronGeometry(2.2 + Math.sin(i * 3 + j) * 0.8, 1), m); b.position.set(j * 2.4 - k * 1.2, Math.sin(j * 2.1) * 0.6, Math.cos(j * 1.7 + i) * 1.2); b.scale.y = 0.65; n.add(b); }
    n.position.set(-120 + i * 30, 30 + (i % 4) * 6, -40 - (i * 37) % 70 + (i % 2 ? 90 : 0)); n.userData.v = 0.6 + (i % 3) * 0.25; scene.add(n); mon.nuvols.push(n);
  }

  /* ---------- el riu ---------- */
  const aiguaGeo = new THREE.PlaneGeometry(260, 160, 130, 80); aiguaGeo.rotateX(-Math.PI / 2);
  const aiguaMat = new THREE.ShaderMaterial({
    fog: true,
    uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, {
      temps: { value: 0 }, profund: { value: new THREE.Color(0x17607e) }, clar: { value: new THREE.Color(0x3a9fb2) }, sorra: { value: new THREE.Color(0x9fc9a6) },
      sol: { value: new THREE.Vector3(0, 1, 0) }, llum: { value: 1 }, cel: { value: new THREE.Color(0xbfe3f2) }, gotes: { value: 0 },
    }]),
    vertexShader: `uniform float temps; varying vec3 vW; varying vec3 vN;
#include <fog_pars_vertex>
void main() {
  vec3 p = position;
  float a = p.x * 0.35 + temps * 1.1, b = p.z * 0.45 + temps * 0.9, c = (p.x + p.z) * 0.9 + temps * 2.0;
  p.y += sin(a) * 0.06 + cos(b) * 0.05 + sin(c) * 0.02;
  vN = normalize(vec3(-cos(a) * 0.021 - cos(c) * 0.018, 1.0, sin(b) * 0.0225 - cos(c) * 0.018));
  vec4 w = modelMatrix * vec4(p, 1.0); vW = w.xyz;
  vec4 mvPosition = viewMatrix * w; gl_Position = projectionMatrix * mvPosition;
#include <fog_vertex>
}`,
    fragmentShader: `uniform float temps; uniform vec3 profund; uniform vec3 clar; uniform vec3 sorra; uniform vec3 sol; uniform float llum; uniform vec3 cel; uniform float gotes; varying vec3 vW; varying vec3 vN;
#include <fog_pars_fragment>
float h(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
float n(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
float roca(vec2 q) { if (q.y > 0.0) q.y *= 1.16; return pow(pow(abs(q.x), 4.0) + pow(abs(q.y), 4.0), 0.25); }
void main() {
  float r = roca(vW.xz);
  vec3 c = mix(clar, profund, smoothstep(3.2, 11.0, r));
  c = mix(c, sorra, smoothstep(17.0, 25.0, abs(vW.z)));
  // el corrent: ratlles suaus que baixen riu avall
  vec2 q = vec2(vW.x * 0.5 - temps * 0.55, vW.z * 1.8);
  float corr = n(q) * n(q * 1.9 + 3.1);
  c += vec3(0.035, 0.05, 0.05) * smoothstep(0.32, 0.62, corr);
  // escuma al voltant de la roca, empesa pel corrent
  vec2 e2 = vW.xz; e2.x += 0.25;
  float ve = n(vW.xz * 2.6 + vec2(-temps * 0.6, temps * 0.2)) * 0.55;
  float esc = smoothstep(3.32, 3.0, roca(e2) + ve * 0.6 - 0.06 * sin(temps * 1.6 + vW.x)) * smoothstep(0.25, 0.5, n(vW.xz * 5.0 + vec2(-temps * 0.8, 0.0)) + 0.2);
  float esc2 = smoothstep(0.22, 0.0, abs(roca(e2) - 3.75 - 0.2 * sin(temps * 0.9 + atan(vW.z, vW.x) * 5.0) + ve * 0.5)) * 0.22 * (0.6 + 0.4 * sin(temps * 1.3));
  c = mix(c, vec3(0.9, 0.96, 0.98), clamp(esc * 0.75 + esc2, 0.0, 1.0));
  // reflex del cel i del sol
  vec3 v = normalize(cameraPosition - vW); vec3 nn = normalize(vN + vec3(n(vW.xz * 4.0 + temps) - 0.5, 0.0, n(vW.zx * 4.0 - temps) - 0.5) * 0.12);
  float fres = pow(1.0 - max(dot(v, nn), 0.0), 4.0);
  c = mix(c, cel, clamp(0.12 + fres * 0.8, 0.0, 0.72));
  vec3 s = normalize(sol);
  float spec = pow(max(dot(reflect(-s, nn), v), 0.0), 220.0);
  c += vec3(1.0, 0.92, 0.75) * spec * 2.2 * smoothstep(0.0, 0.15, s.y);
  c *= mix(0.1, 1.0, llum);
  gl_FragColor = vec4(c, 1.0);
#include <fog_fragment>
}`,
  });
  const aigua = new THREE.Mesh(aiguaGeo, aiguaMat); scene.add(aigua); mon.aigua = aigua;

  // les ribes, lluny: herba, sorra, arbres, turons i muntanyes amb boira
  [-1, 1].forEach(costat => {
    const riba = new THREE.Mesh(new THREE.BoxGeometry(280, 2, 60, 90, 1, 18), mat(0x7cb85c)); riba.position.set(0, -0.7, costat * 56); riba.receiveShadow = true;
    const p = riba.geometry.attributes.position; for (let i = 0; i < p.count; i++) if (p.getY(i) > 0) { const z = Math.abs(p.getZ(i) + costat * 56 * 0) ; p.setY(i, 1 + soroll(p.getX(i) * 0.07, p.getZ(i) * 0.09) * 2.4 + Math.max(0, (costat > 0 ? p.getZ(i) : -p.getZ(i)) + 10) * 0.25); }
    riba.geometry.computeVertexNormals(); scene.add(riba); mon.herba.push(riba);
    const platja = new THREE.Mesh(new THREE.BoxGeometry(280, 0.6, 5, 60, 1, 2), mat(0xd9c494)); platja.position.set(0, -0.05, costat * 26.5); platja.receiveShadow = true; scene.add(platja);
    for (let i = 0; i < 70; i++) {
      const x = -130 + i * 3.8 + Math.sin(i * 7.3) * 1.6, z = costat * (30 + Math.abs(Math.sin(i * 3.1)) * 14);
      const a = arbre(1 + Math.abs(Math.sin(i * 1.7)) * 1.3, i); a.position.set(x, 0.25 + Math.max(0, Math.abs(z) - 46) * 0.25 + soroll(x * 0.07, (z - costat * 56) * 0.09) * 2.4, z); a.rotation.y = i; scene.add(a);
    }
    for (let i = 0; i < 9; i++) { const m = new THREE.Mesh(new THREE.ConeGeometry(18 + (i % 3) * 7, 22 + (i % 4) * 8, 7), mat(costat > 0 ? 0x6e8f86 : 0x7c9a8e)); m.position.set(-120 + i * 30 + costat * 10, 4, costat * (110 + (i % 2) * 15)); m.rotation.y = i; scene.add(m); mon.herba.push(m); }
  });
  // nenúfars i canyes a prop de la roca
  for (let i = 0; i < 9; i++) {
    const a = i * 0.72 + 2.2 + Math.sin(i) * 0.3, r = 4.6 + (i % 3) * 0.9; const x = Math.cos(a) * r, z = Math.sin(a) * r;
    if (z > 2 && Math.abs(x - PORTA_X) < 2.5) continue;
    const nf = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.03, 10, 1, false, 0.4, Math.PI * 1.75), mat(0x5aa04a)); nf.position.set(x, 0.05, z); nf.rotation.y = i; nf.userData.f = i; scene.add(nf); mon.flotants.push(nf);
    if (i % 3 === 0) { const fl = new THREE.Group(); [0, 1, 2, 3, 4].forEach(k => { const p = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.16, 4), mat(0xf6b2cf)); p.position.set(Math.cos(k * 1.26) * 0.05, 0.06, Math.sin(k * 1.26) * 0.05); p.rotation.set(Math.sin(k * 1.26) * 0.6, 0, -Math.cos(k * 1.26) * 0.6); fl.add(p); }); fl.position.set(0.06, 0.02, 0); nf.add(fl); }
  }
  [[2.9, -2.6], [3.3, -1.9], [-3.0, -2.4], [-3.4, 0.8], [2.4, 2.9]].forEach(([x, z], i) => { const g = new THREE.Group(); for (let k = 0; k < 6; k++) { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.03, 0.9 + (k % 3) * 0.3, 4), mat(0x6b9a3f)); c.position.set(Math.cos(k * 2.1) * 0.15, 0.45 + (k % 3) * 0.15, Math.sin(k * 2.1) * 0.15); c.rotation.set(Math.sin(k) * 0.15, 0, Math.cos(k) * 0.15); g.add(c); if (k % 2 === 0) { const t = new THREE.Mesh(new THREE.CapsuleGeometry(0.045, 0.16, 2, 6), mat(0x6e4a2e)); t.position.set(c.position.x, c.position.y * 2 - 0.05, c.position.z); g.add(t); } } g.position.set(x * 1.1, 0, z * 1.1); g.userData.f = i; scene.add(g); mon.herba.push(...g.children.filter((o, k) => false)); (mon.canyes = mon.canyes || []).push(g); });

  /* ---------- la roca ---------- */
  const rocaGeo = new THREE.CylinderGeometry(2.62, 3.25, Y + 1.25, 30, 6); const rp = rocaGeo.attributes.position;
  const colors = [], cRoca = new THREE.Color(0x8e857a), cFosc = new THREE.Color(0x544e47), cMolsa = new THREE.Color(0x6e9a4c), tmp = new THREE.Color();
  for (let i = 0; i < rp.count; i++) {
    const x = rp.getX(i), y = rp.getY(i), z = rp.getZ(i), r = Math.hypot(x, z), yy = y + (Y + 1.25) / 2 - 1.25; // yy: alçada real
    if (r > 0.01) {
      const a = Math.atan2(z, x), R = r * (1 + soroll(Math.cos(a) * 1.7 + yy * 0.6, Math.sin(a) * 1.7 - yy * 0.4) * 0.11);
      const nr = radiRoca(a, R); rp.setX(i, Math.cos(a) * nr); rp.setZ(i, Math.sin(a) * nr);
    }
    if (y > (Y + 1.25) / 2 - 0.01 && r > 2.1) rp.setY(i, y - 0.06 - Math.abs(soroll(x, z)) * 0.08);
    const top = y > (Y + 1.25) / 2 - 0.01 || yy > Y - 0.2;
    tmp.copy(cRoca).lerp(cFosc, THREE.MathUtils.smoothstep(0.35, -0.2, yy) * 0.85);
    tmp.offsetHSL(0, 0, soroll(x * 2.1, z * 2.3 + yy) * 0.05);
    if (top) tmp.copy(cMolsa).offsetHSL(0, 0, soroll(x * 3, z * 3) * 0.05);
    colors.push(tmp.r, tmp.g, tmp.b);
  }
  rocaGeo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3)); rocaGeo.computeVertexNormals();
  const roca = new THREE.Mesh(rocaGeo, new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.95 }));
  roca.position.y = (Y + 1.25) / 2 - 1.25; roca.castShadow = true; roca.receiveShadow = true; scene.add(roca); mon.roca = roca;
  // capa de neu damunt la roca
  { const g = new THREE.CylinderGeometry(2.6, 2.62, 0.08, 30, 1); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), r = Math.hypot(x, z); if (r > 0.01) { const a = Math.atan2(z, x), nr = radiRoca(a, r * 0.98); p.setX(i, Math.cos(a) * nr); p.setZ(i, Math.sin(a) * nr); } } g.computeVertexNormals(); const n = new THREE.Mesh(g, mat(0xf4f8fb)); n.position.y = Y - 0.03; n.receiveShadow = true; scene.add(n); mon.neu.push(n); }
  // pedres dins l'aigua
  [[3.7, -1.2, .5], [-3.7, -1.7, .38], [3.2, 2.4, .3], [-3.9, 1.0, .33], [1.2, -3.8, .42], [-2.0, 3.4, .26], [-0.9, -3.9, .3]].forEach(([x, z, s], k) => { const p = new THREE.Mesh(new THREE.DodecahedronGeometry(s, 0), mat(k % 2 ? 0x8a8178 : 0x7a7269)); p.position.set(x, s * 0.2, z); p.rotation.set(x, z, k); p.scale.y = 0.75; p.castShadow = true; p.receiveShadow = true; scene.add(p); });
  // herbetes i floretes a la vora de dalt de la roca
  for (let i = 0; i < 46; i++) {
    const a = i * 0.137 * Math.PI * 2 + Math.sin(i * 3.7) * 0.2, R = 2.42 + Math.sin(i * 5.1) * 0.08, r = radiRoca(a, R), x = Math.cos(a) * r, z = Math.sin(a) * r;
    if (z > 1.8 && Math.abs(x - PORTA_X) < 0.9) continue;
    const g = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.22 + (i % 3) * 0.08, 3), mat(0x5f9440)); g.position.set(x, Y + 0.08, z); g.rotation.set(Math.sin(i) * 0.3, i, Math.cos(i) * 0.3); g.castShadow = true; scene.add(g); mon.herba.push(g);
    if (i % 4 === 0) { const f = new THREE.Mesh(new THREE.IcosahedronGeometry(0.05, 0), mat([0xf6d743, 0xffffff, 0xf28fb5, 0xb99cf0][(i / 4) % 4])); f.position.set(x + 0.03, Y + 0.25 + (i % 3) * 0.06, z); scene.add(f); mon.flors.push(f); }
  }

  /* ---------- la caseta ---------- */
  const casa = new THREE.Group(); casa.position.set(CASA.x, Y, CASA.z); scene.add(casa); mon.casa = casa;
  const H = 2.25, G = 0.14, W2 = CASA.w / 2, D2 = CASA.d / 2;
  const fustaA = 0xeedcbc, fustaB = 0xe4cfa9, fustaFosca = 0x7f5233, marc = 0xfbf7ef;
  // sòcol de pedra i terra de taulons
  casa.add(caixa(CASA.w + 0.4, 0.3, CASA.d + 0.4, 0x8a8278, 0, -0.08, 0));
  for (let i = 0; i < 9; i++) { const t = caixa(CASA.w, 0.1, CASA.d / 9 - 0.015, i % 2 ? 0xc59c6b : 0xbb9262, 0, 0.05, -D2 + (i + 0.5) * CASA.d / 9); casa.add(t); }
  mon.terraCasa = casa.children.slice(1);
  // parets de taulons
  const paret = (costat, w, y0, y1, x, z, rotY = 0) => {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = rotY;
    const n = Math.max(1, Math.round((y1 - y0) / 0.25));
    for (let i = 0; i < n; i++) { const hh = (y1 - y0) / n; g.add(caixa(w, hh - 0.012, G, (i + Math.round(y0 / 0.25)) % 2 ? fustaA : fustaB, 0, y0 + (i + 0.5) * hh, 0)); }
    casa.add(g); mon.parets[costat].push(g); return g;
  };
  const socol = (costat, w, x, z, rotY = 0) => { const m = caixa(w, 0.26, G + 0.02, fustaB, x, 0.13, z); m.rotation.y = rotY; m.visible = false; casa.add(m); mon.socols[costat].push(m); };
  paret('darrere', CASA.w + G, 0, H, 0, -D2); socol('darrere', CASA.w + G, 0, -D2);
  paret('esquerra', CASA.d, 0, H, -W2, 0, Math.PI / 2); socol('esquerra', CASA.d, -W2, 0, Math.PI / 2);
  // davant: porta i finestra
  const pa = PORTA_X - 0.5, pb = PORTA_X + 0.5, fa = 0.55, fb = 1.5;
  paret('davant', pa + W2 + G / 2, 0, H, (-W2 - G / 2 + pa) / 2, D2); socol('davant', pa + W2 + G / 2, (-W2 - G / 2 + pa) / 2, D2);
  paret('davant', 1.0, 1.95, H, PORTA_X, D2);
  paret('davant', fa - pb, 0, H, (pb + fa) / 2, D2); socol('davant', W2 + G / 2 - pb, (pb + W2 + G / 2) / 2, D2);
  paret('davant', W2 + G / 2 - fb, 0, H, (fb + W2 + G / 2) / 2, D2);
  paret('davant', fb - fa, 0, 0.85, (fa + fb) / 2, D2); paret('davant', fb - fa, 1.8, H, (fa + fb) / 2, D2);
  // dreta: finestra
  paret('dreta', 1.4, 0, H, W2, -1.3, Math.PI / 2); paret('dreta', 1.4, 0, H, W2, 1.3, Math.PI / 2);
  paret('dreta', 1.2, 0, 0.8, W2, 0, Math.PI / 2); paret('dreta', 1.2, 1.8, H, W2, 0, Math.PI / 2); socol('dreta', CASA.d, W2, 0, Math.PI / 2);
  // pals de les cantonades
  [[-W2, -D2, 'esquerra'], [W2, -D2, 'darrere'], [-W2, D2, 'esquerra'], [W2, D2, 'davant']].forEach(([x, z, c]) => { const p = caixa(0.2, H + 0.05, 0.2, fustaFosca, x, H / 2, z); casa.add(p); mon.parets[c].push(p); });
  // vidres que s'encenen de nit, amb marcs blancs
  const vidre = new THREE.MeshStandardMaterial({ color: 0x9fd0e6, emissive: 0xffb050, emissiveIntensity: 0, roughness: 0.1, metalness: 0.2, transparent: true, opacity: 0.5 });
  mon.finestres.push(vidre);
  const finestra = (costat, cx, cy, w, h, rot) => {
    const g = new THREE.Group(); g.position.set(rot ? W2 : cx, cy, rot ? cx : D2); g.rotation.y = rot ? Math.PI / 2 : 0;
    g.add(new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.03), vidre));
    [[0, h / 2 + 0.03, w + 0.14, 0.07], [0, -h / 2 - 0.03, w + 0.22, 0.09], [-w / 2 - 0.03, 0, 0.07, h + 0.12], [w / 2 + 0.03, 0, 0.07, h + 0.12], [0, 0, w, 0.04], [0, 0, 0.04, h]].forEach(([x, y, ww, hh]) => g.add(caixa(ww, hh, 0.2, marc, x, y, 0)));
    [-1, 1].forEach(s => { const pc = caixa(0.32, h + 0.05, 0.05, 0x5f9fb8, s * (w / 2 + 0.22), 0, 0.12); g.add(pc); for (let k = 0; k < 3; k++) g.add(caixa(0.26, 0.03, 0.06, 0x4f8ba3, s * (w / 2 + 0.22), -h / 2 + 0.2 + k * (h - 0.3) / 2, 0.13)); });
    casa.add(g); mon.parets[costat].push(g);
  };
  finestra('davant', (fa + fb) / 2, 1.33, fb - fa - 0.02, 0.93, false);
  finestra('dreta', 0, 1.3, 1.18, 0.98, true);
  // jardinera amb flors sota la finestra del davant
  { const j = new THREE.Group(); j.position.set((fa + fb) / 2, 0.74, D2 + 0.2); j.add(caixa(1.05, 0.2, 0.24, fustaFosca, 0, 0, 0)); for (let k = 0; k < 7; k++) { const f = new THREE.Mesh(new THREE.IcosahedronGeometry(0.075, 0), mat([0xf28fb5, 0xf6d743, 0xe5483b, 0xffffff][k % 4])); f.position.set(-0.42 + k * 0.14, 0.18 + (k % 2) * 0.05, Math.sin(k) * 0.04); j.add(f); mon.flors.push(f); const fl = new THREE.Mesh(new THREE.IcosahedronGeometry(0.09, 0), mat(0x5e9a46)); fl.position.set(-0.42 + k * 0.14, 0.1, -0.03); j.add(fl); } casa.add(j); mon.parets.davant.push(j); }
  // marc de la porta i porta oberta cap a dins (obres la porta i hi ha el riu)
  [[pa - 0.04, 0.99, 0.1, 1.98], [pb + 0.04, 0.99, 0.1, 1.98], [PORTA_X, 2.0, 1.2, 0.1]].forEach(([x, y, w, h]) => { const m = caixa(w, h, 0.24, marc, x, y, D2); casa.add(m); mon.parets.davant.push(m); });
  const porta = new THREE.Group(); porta.position.set(pa + 0.02, 0.1, D2 - 0.13); porta.rotation.y = Math.PI - 0.08; casa.add(porta); mon.porta3d = porta;
  for (let i = 0; i < 4; i++) porta.add(caixa(0.245, 1.85, 0.07, i % 2 ? 0x5a8fa8 : 0x4f86a0, 0.13 + i * 0.245, 0.93, 0));
  porta.add(caixa(0.96, 0.1, 0.09, 0x467a92, 0.49, 0.35, -0.01)); porta.add(caixa(0.96, 0.1, 0.09, 0x467a92, 0.49, 1.5, -0.01));
  { const r = new THREE.Mesh(new THREE.CircleGeometry(0.13, 16), vidre); r.position.set(0.49, 1.22, 0.04); porta.add(r); const pom = new THREE.Mesh(new THREE.SphereGeometry(0.045, 10, 8), mat(0xe0b85a, { metalness: 0.7, roughness: 0.3, flatShading: false })); pom.position.set(0.86, 0.95, 0.06); porta.add(pom); }
  // fanal al costat de la porta
  { const f = new THREE.Group(); f.position.set(pa - 0.32, 1.72, D2 + 0.16); f.add(caixa(0.05, 0.05, 0.22, 0x333333, 0, 0.2, -0.08)); f.add(caixa(0.2, 0.04, 0.2, 0x2e2e2e, 0, 0.17, 0));
    const vid = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.24, 0.16), new THREE.MeshStandardMaterial({ color: 0xfff1c9, emissive: 0xffb048, emissiveIntensity: 0, roughness: 0.3 })); f.add(vid); f.add(caixa(0.18, 0.03, 0.18, 0x2e2e2e, 0, -0.13, 0));
    casa.add(f); mon.parets.davant.push(f); mon.fanal = vid; mon.posFanal = new THREE.Vector3(CASA.x + pa - 0.32, Y + 1.72, CASA.z + D2 + 0.4); }
  // teulada de teules a dues aigües
  const teulada = new THREE.Group(); teulada.position.y = H; casa.add(teulada); mon.sostre.push(teulada);
  const vol = 0.42, ample = W2 + vol, alt = 1.35, pend = alt / ample, baixa = pend * vol, llarg = CASA.d + 2 * vol, inc = Math.atan(pend), costat = Math.hypot(ample, alt);
  [-1, 1].forEach(s => {
    const v = new THREE.Group(); v.position.set(s * ample / 2, alt / 2 - baixa + 0.06, 0); v.rotation.z = -s * inc; teulada.add(v);
    const files = 7;
    for (let f = 0; f < files; f++) { const t = caixa(costat / files + 0.05, 0.1, llarg, f % 2 ? 0xc75f3e : 0xb9553a, 0, f * 0.012, 0); t.position.x = s * (-costat / 2 + (f + 0.5) * costat / files); v.add(t); for (let k = 0; k < 9; k++) { const tt = caixa(0.03, 0.115, 0.04, 0xa44a32, t.position.x + s * (costat / files) * 0.45, f * 0.012, -llarg / 2 + (k + 0.5) * llarg / 9); v.add(tt); } }
    const ra = caixa(0.08, 0.16, llarg + 0.02, fustaFosca, s * costat / 2, -0.05, 0); v.add(ra);
    const neu = caixa(costat * 0.92, 0.1, llarg - 0.1, 0xf6f9fc, s * 0.03, 0.1, 0); v.add(neu); mon.neu.push(neu);
  });
  teulada.add(caixa(0.26, 0.2, llarg + 0.08, 0x9b4430, 0, alt - baixa + 0.08, 0));
  const tri = new THREE.Shape(); tri.moveTo(-W2 - G / 2, 0); tri.lineTo(W2 + G / 2, 0); tri.lineTo(0, alt - baixa); tri.closePath();
  [-1, 1].forEach(s => { const fr = new THREE.Mesh(new THREE.ExtrudeGeometry(tri, { depth: G, bevelEnabled: false }), mat(fustaB)); fr.position.set(0, 0, s * D2 - G / 2); fr.castShadow = true; teulada.add(fr); if (s > 0) { const ull = new THREE.Mesh(new THREE.CircleGeometry(0.2, 18), vidre); ull.position.set(0, (alt - baixa) * 0.42, D2 + G / 2 + 0.01); teulada.add(ull); const am = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.04, 6, 18), mat(marc)); am.position.copy(ull.position); teulada.add(am); } });
  // xemeneia amb fum
  { const xh = alt - pend * 1.05 - baixa; teulada.add(caixa(0.46, 1.1, 0.46, 0x9a7a66, 1.05, xh + 0.35, -1.0)); teulada.add(caixa(0.56, 0.12, 0.56, 0x7a5e4e, 1.05, xh + 0.95, -1.0)); mon.puntFum = new THREE.Vector3(CASA.x + 1.05, Y + H + xh + 1.05, CASA.z - 1.0); }
  for (let i = 0; i < 12; i++) { const f = new THREE.Mesh(new THREE.IcosahedronGeometry(0.16, 0), new THREE.MeshStandardMaterial({ color: 0xeeeeee, transparent: true, opacity: 0.55, flatShading: true, depthWrite: false })); f.userData.fase = i / 12; scene.add(f); mon.fum.push(f); }

  /* ---------- el llindar: un graó de fusta damunt l'aigua ---------- */
  const llindar = new THREE.Group(); scene.add(llindar); mon.llindar = llindar;
  for (let i = 0; i < 5; i++) { const t = caixa(LLINDAR.x1 - LLINDAR.x0, 0.08, (LLINDAR.z1 - LLINDAR.z0) / 5 - 0.02, i % 2 ? 0xa57a4f : 0x99704a, (LLINDAR.x0 + LLINDAR.x1) / 2, Y - 0.02, LLINDAR.z0 + (i + 0.5) * (LLINDAR.z1 - LLINDAR.z0) / 5); llindar.add(t); }
  [LLINDAR.x0 + 0.08, LLINDAR.x1 - 0.08].forEach(x => { llindar.add(caixa(0.12, Y + 0.4, 0.12, 0x6e4a2e, x, (Y - 0.4) / 2 - 0.08, LLINDAR.z1 - 0.08)); });
  llindar.add(caixa(LLINDAR.x1 - LLINDAR.x0 + 0.06, 0.1, 0.1, 0x6e4a2e, (LLINDAR.x0 + LLINDAR.x1) / 2, Y - 0.1, LLINDAR.z1 - 0.05));
  // una galleda i la canya, a tocar de la porta
  const galleda = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.12, 0.26, 12, 1, true), mat(0x8797a6, { metalness: 0.5, roughness: 0.45, side: THREE.DoubleSide })); galleda.position.set(LLINDAR.x1 - 0.17, Y + 0.15, LLINDAR.z0 + 0.25); galleda.castShadow = true; llindar.add(galleda);
  mon.canyaPenjada = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.022, 1.9, 5), mat(0x8a6342)); mon.canyaPenjada.position.set(pa - 0.12, Y + 0.95, D2 + 0.14); mon.canyaPenjada.rotation.z = -0.12; scene.add(mon.canyaPenjada);
  mon.puntPesca = new THREE.Vector3(PORTA_X, 0, LLINDAR.z1 - 0.3);
  mon.surera = new THREE.Vector3(PORTA_X + 0.4, 0, LLINDAR.z1 + 1.6);
  mon.amarratge = new THREE.Vector3(LLINDAR.x1 + 0.95, 0, LLINDAR.z1 - 0.35);
  mon.portaFora = new THREE.Vector3(PORTA_X, 0, D2 + 0.4); mon.portaDins = new THREE.Vector3(PORTA_X, 0, D2 - 0.5);
  mon.suro = new THREE.Group(); { const a = new THREE.Mesh(new THREE.SphereGeometry(0.07, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), mat(0xe5483b, { flatShading: false })); const b = new THREE.Mesh(new THREE.SphereGeometry(0.07, 12, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), mat(0xffffff, { flatShading: false })); mon.suro.add(a, b); } mon.suro.visible = false; scene.add(mon.suro);
  mon.fil = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]), new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.75 })); mon.fil.visible = false; mon.fil.frustumCulled = false; scene.add(mon.fil);

  // cercles a l'aigua (gotes de pluja, peixos que salten, el suro)
  const onaMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthWrite: false });
  for (let i = 0; i < 40; i++) { const o = new THREE.Mesh(new THREE.RingGeometry(0.85, 1, 24), onaMat.clone()); o.rotation.x = -Math.PI / 2; o.visible = false; scene.add(o); mon.ones.push(o); }
  // cuques de llum (les nits sense hivern)
  { const n = 26, g = new THREE.BufferGeometry(), p = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, r = 3 + Math.random() * 4; p[i * 3] = Math.cos(a) * r; p[i * 3 + 1] = 0.5 + Math.random() * 2.5; p[i * 3 + 2] = Math.sin(a) * r; } g.setAttribute('position', new THREE.BufferAttribute(p, 3)); mon.cuques = new THREE.Points(g, new THREE.PointsMaterial({ color: 0xfff27a, size: 0.13, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending })); mon.cuquesBase = p.slice(); scene.add(mon.cuques); }
  // fulles de tardor que baixen pel riu
  for (let i = 0; i < 14; i++) { const f = new THREE.Mesh(new THREE.CircleGeometry(0.12, 5), mat([0xe0902e, 0xd2602a, 0xe8b93a][i % 3], { side: THREE.DoubleSide })); f.rotation.x = -Math.PI / 2; f.position.set(-40 + i * 6, 0.07, -8 + (i * 5.3) % 16); f.visible = false; scene.add(f); (mon.fullesRiu = mon.fullesRiu || []).push(f); }
  return mon;

  function arbre(s = 1, k = 0) {
    const a = new THREE.Group();
    const tronc = new THREE.Mesh(new THREE.CylinderGeometry(0.12 * s, 0.2 * s, 1.4 * s, 6), mat(0x7a5235)); tronc.position.y = 0.7 * s; a.add(tronc);
    if (k % 3 === 0) {
      for (let j = 0; j < 3; j++) { const c = new THREE.Mesh(new THREE.ConeGeometry((0.95 - j * 0.24) * s, 1.15 * s, 7), mat(0x3e7a4a)); c.position.y = (1.4 + j * 0.62) * s; a.add(c); c.userData.pi = true; mon.fulles.push(c); }
      const n = new THREE.Mesh(new THREE.ConeGeometry(0.34 * s, 0.48 * s, 7), mat(0xffffff)); n.position.y = 2.98 * s; a.add(n); mon.neu.push(n);
    } else {
      const c = new THREE.Mesh(new THREE.IcosahedronGeometry(0.9 * s, 0), mat(0x5a9e4c)); c.position.y = 1.85 * s; a.add(c); mon.fulles.push(c);
      const c2 = new THREE.Mesh(new THREE.IcosahedronGeometry(0.6 * s, 0), mat(0x6aab55)); c2.position.set(0.4 * s, 2.3 * s, 0.15 * s); a.add(c2); mon.fulles.push(c2);
      const n = new THREE.Mesh(new THREE.IcosahedronGeometry(0.5 * s, 0), mat(0xffffff)); n.position.set(0.3 * s, 2.55 * s, 0.1 * s); n.scale.y = 0.4; a.add(n); mon.neu.push(n);
    }
    return a;
  }
}

/* ---------- mobles ---------- */
export function creaMoble(id, def) {
  const g = new THREE.Group(), c = def.color;
  const add = (m) => { g.add(m); return m; };
  const cil = (rt, rb, h, col, x, y, z, seg = 12, ex) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat(col, ex)); m.position.set(x, y, z); return add(m); };
  switch (id) {
    case 'llit': add(caixa(2, 0.3, 0.95, 0x9a6a3e, 0, 0.17, 0)); add(caixa(1.9, 0.16, 0.9, 0xfbf8f2, 0, 0.4, 0)); add(caixa(1.25, 0.1, 0.94, c, 0.32, 0.51, 0)); add(caixa(0.22, 0.07, 0.94, 0xf2d7a8, -0.27, 0.5, 0)); add(caixa(0.42, 0.14, 0.7, 0xffffff, -0.7, 0.55, 0)); add(caixa(0.1, 0.9, 0.95, 0x9a6a3e, -1, 0.45, 0)); add(caixa(0.1, 0.55, 0.95, 0x9a6a3e, 1, 0.28, 0)); break;
    case 'taula': add(caixa(0.9, 0.07, 0.9, c, 0, 0.72, 0)); [[-.38, -.38], [.38, -.38], [-.38, .38], [.38, .38]].forEach(([x, z]) => add(caixa(0.07, 0.7, 0.07, 0x7a5535, x, 0.35, z))); add(caixa(0.55, 0.012, 0.55, 0xf4efe4, 0, 0.762, 0)); cil(0.06, 0.05, 0.1, 0xffffff, 0.15, 0.81, 0.05, 10, { flatShading: false }); cil(0.035, 0.035, 0.16, 0xfff3d0, -0.18, 0.84, -0.12, 8); break;
    case 'cadira': add(caixa(0.48, 0.06, 0.48, c, 0, 0.45, 0)); add(caixa(0.48, 0.5, 0.06, c, 0, 0.72, -0.21)); [[-.19, -.19], [.19, -.19], [-.19, .19], [.19, .19]].forEach(([x, z]) => add(caixa(0.05, 0.45, 0.05, 0x7a5535, x, 0.22, z))); add(caixa(0.4, 0.05, 0.4, 0xe5483b, 0, 0.5, 0.02)); break;
    case 'cuina': add(caixa(0.95, 0.88, 0.7, c, 0, 0.44, -0.1)); add(caixa(0.97, 0.06, 0.74, 0x8f8f8f, 0, 0.91, -0.1)); add(caixa(0.6, 0.35, 0.02, 0x9aa5ad, 0, 0.42, 0.26)); cil(0.13, 0.13, 0.03, 0x333333, -0.22, 0.95, -0.1); cil(0.13, 0.11, 0.16, 0xc0392b, -0.22, 1.04, -0.1, 12, { metalness: .3, roughness: .4 }); add(caixa(0.28, 0.05, 0.2, 0xb07a4a, 0.22, 0.95, -0.1)); break;
    case 'prestatge': add(caixa(0.9, 1.6, 0.32, c, 0, 0.8, -0.3)); [0.4, 0.85, 1.3].forEach((y, i) => { add(caixa(0.86, 0.04, 0.3, 0x7a5535, 0, y - 0.02, -0.28)); [0, 1, 2, 3].forEach(k => add(caixa(0.12, 0.3 - (k % 2) * 0.06, 0.2, [0xe5483b, 0x4aa3c7, 0xf6d743, 0x7fbf6a, 0xad7fa8][(i + k) % 5], -0.3 + k * 0.14, y + 0.15 - (k % 2) * 0.03, -0.24))); }); break;
    case 'catifa': add(caixa(1.8, 0.02, 1.8, c, 0, 0.012, 0)); add(caixa(1.5, 0.024, 1.5, 0xf2d7a8, 0, 0.016, 0)); add(caixa(1.1, 0.028, 1.1, c, 0, 0.02, 0)); break;
    case 'estora': cil(0.9, 0.9, 0.02, c, 0, 0.012, 0, 28); cil(0.6, 0.6, 0.025, 0xf7f4ee, 0, 0.016, 0, 28); cil(0.3, 0.3, 0.03, c, 0, 0.02, 0, 20); break;
    case 'planta': cil(0.2, 0.15, 0.3, 0xc4673d, 0, 0.15, 0, 10); [[0, .55, 0, .3], [.15, .75, .05, .2], [-.12, .7, -.05, .2]].forEach(([x, y, z, r]) => add(new THREE.Mesh(new THREE.IcosahedronGeometry(r, 0), mat(c))).position.set(x, y, z)); break;
    case 'lampada': add(caixa(0.05, 1.3, 0.05, 0x555555, 0, 0.65, 0)); add(new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.32, 12, 1, true), new THREE.MeshStandardMaterial({ color: c, emissive: 0xffc46b, emissiveIntensity: 0.8, side: THREE.DoubleSide, flatShading: true }))).position.y = 1.35; cil(0.2, 0.2, 0.04, 0x555555, 0, 0.02, 0); break;
    case 'quadre': add(caixa(0.8, 0.6, 0.05, 0x8a5a3a, 0, 1.45, -0.42)); add(caixa(0.68, 0.48, 0.06, 0x9fd3f0, 0, 1.45, -0.41)); add(caixa(0.68, 0.18, 0.065, c, 0, 1.28, -0.405)); add(new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.24, 4), mat(0x6f6a69))).position.set(0.12, 1.42, -0.37); break;
    case 'rellotge': { const r = cil(0.22, 0.22, 0.06, c, 0, 1.6, -0.42, 20); r.rotation.x = Math.PI / 2; add(caixa(0.02, 0.15, 0.02, 0x222222, 0, 1.65, -0.38)); add(caixa(0.11, 0.02, 0.02, 0x222222, 0.05, 1.6, -0.38)); break; }
    case 'gerro': cil(0.1, 0.16, 0.4, 0x6c8fb0, 0, 0.2, 0, 10, { roughness: .4 }); [[-.06, 0], [.06, .04], [0, -.06]].forEach(([x, z]) => add(new THREE.Mesh(new THREE.IcosahedronGeometry(0.09, 0), mat(c))).position.set(x, 0.55, z)); break;
    case 'peixera': add(caixa(0.6, 0.4, 0.35, 0x7a5535, 0, 0.2, 0)); add(new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.4, 0.3), new THREE.MeshStandardMaterial({ color: c, transparent: true, opacity: 0.5, roughness: .1 }))).position.y = 0.6; add(caixa(0.1, 0.06, 0.04, 0xf28c28, 0.05, 0.6, 0)); break;
    case 'radio': { add(caixa(0.5, 0.32, 0.25, c, 0, 0.16, 0)); const r = cil(0.08, 0.08, 0.02, 0xe8e2d0, -0.1, 0.18, 0.13); r.rotation.x = Math.PI / 2; break; }
    case 'coixi': add(caixa(0.5, 0.16, 0.5, c, 0, 0.08, 0)); break;
    case 'cistell': cil(0.25, 0.2, 0.3, c, 0, 0.15, 0); break;
    case 'tetera': add(caixa(0.4, 0.4, 0.4, 0xb07a4a, 0, 0.2, 0)); add(new THREE.Mesh(new THREE.SphereGeometry(0.13, 12, 8), mat(c, { roughness: .4, flatShading: false }))).position.y = 0.52; break;
    default: add(caixa(def.w * 0.9, 0.5, def.d * 0.9, c, 0, 0.25, 0));
  }
  g.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  return g;
}

/* ---------- personatges ---------- */
export function creaPersonatge(p) {
  const g = new THREE.Group();
  const add = (geo, color, x, y, z, ex) => { const m = new THREE.Mesh(geo, mat(color, ex)); m.position.set(x, y, z); m.castShadow = true; g.add(m); return m; };
  const cap = new THREE.Group(); g.add(cap); g.userData.cap = cap;
  const capM = (geo, color, x, y, z) => { const m = new THREE.Mesh(geo, mat(color)); m.position.set(x, y, z); m.castShadow = true; cap.add(m); return m; };
  const ull = (x, y, z, r = 0.045) => { capM(new THREE.SphereGeometry(r, 8, 6), 0x111111, x, y, z); capM(new THREE.SphereGeometry(r * 0.35, 6, 4), 0xffffff, x + r * 0.3, y + r * 0.35, z + r * 0.7); };
  if (p.tipus === 'jo') {
    add(new THREE.CylinderGeometry(0.19, 0.25, 0.55, 10), 0x5e9bd1, 0, 0.45, 0);
    add(new THREE.CylinderGeometry(0.065, 0.06, 0.25, 8), 0x4a4a4a, -0.1, 0.1, 0); add(new THREE.CylinderGeometry(0.065, 0.06, 0.25, 8), 0x4a4a4a, 0.1, 0.1, 0);
    const bE = add(new THREE.CapsuleGeometry(0.05, 0.28, 3, 6), 0x5e9bd1, -0.24, 0.5, 0); bE.rotation.z = 0.25;
    const bD = add(new THREE.CapsuleGeometry(0.05, 0.28, 3, 6), 0x5e9bd1, 0.24, 0.5, 0); bD.rotation.z = -0.25; g.userData.braç = bD;
    cap.position.y = 0.92; capM(new THREE.SphereGeometry(0.24, 14, 10), 0xf2c9a0, 0, 0, 0); capM(new THREE.SphereGeometry(0.255, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2.1), 0x5a3a28, 0, 0.03, -0.03);
    ull(-0.08, 0, 0.21, 0.035); ull(0.08, 0, 0.21, 0.035);
    capM(new THREE.SphereGeometry(0.04, 6, 4), 0xf0a090, -0.14, -0.06, 0.18); capM(new THREE.SphereGeometry(0.04, 6, 4), 0xf0a090, 0.14, -0.06, 0.18);
    add(new THREE.TorusGeometry(0.19, 0.06, 8, 14), 0xe5483b, 0, 0.72, 0).rotation.x = Math.PI / 2;
    add(new THREE.BoxGeometry(0.08, 0.25, 0.06), 0xe5483b, 0.12, 0.6, 0.18).rotation.z = 0.2;
    // canya de pescar a la mà (només quan pesques)
    const canya = new THREE.Group(); canya.position.set(0.28, 0.42, 0.12); canya.rotation.x = -0.9; g.add(canya);
    const vara = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.022, 1.7, 5), mat(0x8a6342)); vara.position.y = 0.85; canya.add(vara);
    const punta = new THREE.Object3D(); punta.position.y = 1.7; canya.add(punta); canya.visible = false; g.userData.canya = canya; g.userData.punta = punta;
    return g;
  }
  if (p.tipus === 'meh' || p.tipus === 'llana') {
    add(new THREE.IcosahedronGeometry(0.3, 1), p.llana || 0xffffff, 0, 0.35, 0).scale.set(1, 0.9, 0.85);
    [[-.15, .07], [.15, .07]].forEach(([x, y]) => add(new THREE.CylinderGeometry(0.06, 0.06, 0.22, 6), 0xb5a8a2, x, y, 0));
    [[-.3, .42], [.3, .42]].forEach(([x, y]) => { add(new THREE.CylinderGeometry(0.05, 0.05, 0.25, 6), 0xb5a8a2, x, y, 0.05).rotation.z = x < 0 ? 0.7 : -0.7; });
    cap.position.y = 0.85; capM(new THREE.IcosahedronGeometry(0.32, 1), p.cos, 0, 0, 0).scale.set(1.15, 0.9, 0.9);
    ull(-0.12, 0.02, 0.26, 0.05); ull(0.12, 0.02, 0.26, 0.05);
    if (p.tipus === 'meh') { [[-.12, .3], [.12, .3]].forEach(([x, y]) => capM(new THREE.SphereGeometry(0.11, 8, 5), p.banyes, x, y, 0).scale.set(1, 0.7, 1)); [[-.3, .22], [.3, .22]].forEach(([x, y]) => capM(new THREE.ConeGeometry(0.07, 0.12, 4), p.cos, x, y, 0)); }
    else { [-1, 1].forEach(s => { const b = capM(new THREE.TorusGeometry(0.2, 0.06, 6, 12, Math.PI * 1.3), p.banyes, s * 0.22, 0.32, 0); b.rotation.set(0, s > 0 ? 0 : Math.PI, 0.6 * s); }); capM(new THREE.IcosahedronGeometry(0.12, 0), 0xf7f4ee, 0, 0.3, 0); }
  } else {
    add(new THREE.IcosahedronGeometry(0.28, 1), p.cos, 0, 0.35, 0);
    [[-.13, .07], [.13, .07]].forEach(([x, y]) => add(new THREE.CylinderGeometry(0.06, 0.06, 0.2, 6), p.cos, x, y, 0));
    cap.position.y = 0.8; capM(new THREE.IcosahedronGeometry(0.27, 1), p.cos, 0, 0, 0);
    ull(-0.1, 0.03, 0.23); ull(0.1, 0.03, 0.23);
    if (p.tipus === 'tano') { for (let i = 0; i < 4; i++) add(new THREE.TorusGeometry(0.28, 0.03, 4, 12, Math.PI), 0x8a6f52, 0, 0.35, -0.1 + i * 0.07).rotation.y = Math.PI / 2; capM(new THREE.ConeGeometry(0.07, 0.15, 4), p.cos, -0.15, 0.25, 0); capM(new THREE.ConeGeometry(0.07, 0.15, 4), p.cos, 0.15, 0.25, 0); }
    if (p.tipus === 'rocky') { capM(new THREE.BoxGeometry(0.45, 0.1, 0.05), 0x222222, 0, 0.03, 0.22); capM(new THREE.ConeGeometry(0.08, 0.15, 4), p.cos, -0.17, 0.25, 0); capM(new THREE.ConeGeometry(0.08, 0.15, 4), p.cos, 0.17, 0.25, 0); for (let i = 0; i < 4; i++) add(new THREE.CylinderGeometry(0.08, 0.08, 0.12, 6), i % 2 ? 0x222222 : p.cos, 0, 0.2, -0.3 - i * 0.12).rotation.x = 1.2; }
    if (p.tipus === 'lola') { [-1, 1].forEach(s => { capM(new THREE.CapsuleGeometry(0.06, 0.32, 3, 6), p.cos, s * 0.1, 0.38, 0).rotation.z = -s * 0.15; }); add(new THREE.SphereGeometry(0.1, 6, 5), 0xffffff, 0, 0.3, -0.27); }
    if (p.tipus === 'dolcet') { capM(new THREE.ConeGeometry(0.22, 0.5, 10), 0xe5483b, 0, 0.4, 0); cap.children[0].material = mat(0xf7b49a); g.children[1].material = mat(0xe5483b); add(new THREE.BoxGeometry(0.3, 0.3, 0.05), 0x1f5fbf, 0, 0.33, 0.27); }
  }
  return g;
}

/* ---------- la barca de les visites ---------- */
export function creaBarca() {
  const b = new THREE.Group();
  const forma = new THREE.Shape(); forma.moveTo(-0.95, 0); forma.quadraticCurveTo(-0.9, 0.42, 0, 0.45); forma.quadraticCurveTo(0.9, 0.42, 1.05, 0); forma.quadraticCurveTo(0.9, -0.42, 0, -0.45); forma.quadraticCurveTo(-0.9, -0.42, -0.95, 0);
  const casc = new THREE.Mesh(new THREE.ExtrudeGeometry(forma, { depth: 0.32, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.04, bevelSegments: 1, curveSegments: 10 }), mat(0xa0522d)); casc.rotation.x = Math.PI / 2; casc.position.y = 0.2; casc.castShadow = true; b.add(casc);
  const dins = new THREE.Mesh(new THREE.ExtrudeGeometry(forma, { depth: 0.05, bevelEnabled: false, curveSegments: 10 }), mat(0xd9b37e)); dins.rotation.x = Math.PI / 2; dins.scale.set(0.86, 0.82, 1); dins.position.y = 0.12; b.add(dins);
  const franja = new THREE.Mesh(new THREE.ExtrudeGeometry(forma, { depth: 0.06, bevelEnabled: false, curveSegments: 10 }), mat(0xf2efe6)); franja.rotation.x = Math.PI / 2; franja.scale.set(1.035, 1.05, 1); franja.position.y = 0.17; b.add(franja);
  b.add(caixa(0.12, 0.05, 0.75, 0x8a5a3a, -0.35, 0.16, 0));
  const rem = new THREE.Group(); rem.add(caixa(0.04, 0.04, 1.4, 0x8a5a3a, 0, 0, 0)); rem.add(caixa(0.02, 0.12, 0.3, 0x8a5a3a, 0, 0, 0.75)); rem.position.set(0.15, 0.28, 0.35); rem.rotation.set(0.5, 0.4, 0); b.add(rem);
  b.traverse(o => { if (o.isMesh) o.receiveShadow = true; });
  return b;
}
