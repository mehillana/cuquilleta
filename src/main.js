// Cuquilleta · un joc tranquil: una caseta damunt d'una roca enmig del riu. Obres la porta i hi ha el riu.
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { creaMon, creaMoble, creaPersonatge, creaBarca, CASA, TERRA, ROCA_Y, PORTA_X, LLINDAR } from './mon.js';
import { PEIXOS, RECEPTES, MOBLES, PERSONATGES } from './dades.js';

const $ = s => document.querySelector(s);
const el = (t, a = {}, ...f) => { const e = document.createElement(t); for (const [k, v] of Object.entries(a)) { if (v == null || v === false) continue; if (k === 'text') e.textContent = v; else if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else e.setAttribute(k, v === true ? '' : v); } f.flat().forEach(x => x != null && e.append(x)); return e; };
const avui = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const diesEntre = (a, b) => Math.round((new Date(b + 'T12:00') - new Date(a + 'T12:00')) / 864e5);
const hash = s => { let h = 2166136261; for (const c of s) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return (h >>> 0) / 4294967296; };
const tria = (ll, r) => ll[Math.floor(r * ll.length) % ll.length];
const V = (x, y, z) => new THREE.Vector3(x, y, z);

/* ================= estat i desat ================= */
const CLAU = 'cuquilleta-v1';
const NOU = () => ({
  dia: avui(), inv: { peix: {}, plats: {} },
  mobles: [{ id: 'llit', x: 0, z: 0, r: 0 }, { id: 'cuina', x: 3, z: 0, r: 0 }, { id: 'taula', x: 2, z: 2, r: 0 }, { id: 'cadira', x: 3, z: 2, r: 1 }, { id: 'catifa', x: 0, z: 2, r: 0 }, { id: 'prestatge', x: 2, z: 0, r: 0 }, { id: 'planta', x: 3, z: 3, r: 0 }],
  magatzem: [], embrutat: [], fets: {}, visita: null, regals: [], benvinguda: false,
});
let E; try { E = Object.assign(NOU(), JSON.parse(localStorage.getItem(CLAU)) || {}); } catch (e) { E = NOU(); }
delete E.parceles; if (E.inv.verdura) delete E.inv.verdura; E.inv.peix = E.inv.peix || {}; E.inv.plats = E.inv.plats || {};
const desa = () => { try { localStorage.setItem(CLAU, JSON.stringify(E)); } catch (e) {} };

/* ================= escena i llums ================= */
const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' });
const PR = Math.min(1.75, devicePixelRatio || 1);
renderer.setPixelRatio(PR); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
$('#joc').append(renderer.domElement);
const scene = new THREE.Scene();
scene.fog = new THREE.Fog(0xcfe9f5, 40, 175);
const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 500);
const hemi = new THREE.HemisphereLight(0xdff0ff, 0x6b7f55, 1.0); scene.add(hemi);
const sol = new THREE.DirectionalLight(0xffffff, 2.2); sol.castShadow = true; sol.shadow.mapSize.set(2048, 2048);
sol.shadow.bias = -0.0004; sol.shadow.normalBias = 0.025; sol.shadow.radius = 3;
Object.assign(sol.shadow.camera, { left: -7, right: 7, top: 7, bottom: -7, near: 1, far: 70 }); scene.add(sol, sol.target);
const llumCasa = new THREE.PointLight(0xffb866, 0, 6.5, 1.4); llumCasa.position.set(CASA.x + 0.4, TERRA + 1.6, CASA.z - 0.2); scene.add(llumCasa);
const llumFanal = new THREE.PointLight(0xffb048, 0, 5, 1.6); scene.add(llumFanal);
const mon = creaMon(scene);
llumFanal.position.copy(mon.posFanal);

const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4 }));
composer.addPass(new RenderPass(scene, camera));
const bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.32, 0.55, 0.92); composer.addPass(bloom);
composer.addPass(new OutputPass());

// pluja o neu
const precip = (() => { const n = 1100, g = new THREE.BufferGeometry(), p = new Float32Array(n * 3); for (let i = 0; i < n; i++) { p[i * 3] = (Math.random() - .5) * 26; p[i * 3 + 1] = Math.random() * 14; p[i * 3 + 2] = (Math.random() - .5) * 26; } g.setAttribute('position', new THREE.BufferAttribute(p, 3)); const m = new THREE.Points(g, new THREE.PointsMaterial({ color: 0xcfe6ff, size: 0.07, transparent: true, opacity: 0.75, depthWrite: false })); m.visible = false; m.frustumCulled = false; scene.add(m); return m; })();

// tu
const jo = creaPersonatge({ tipus: 'jo' }); jo.position.set(PORTA_X, TERRA, 0.9); jo.rotation.y = Math.PI; scene.add(jo);
let desti = [], accioPendent = null;

/* ================= temps: dia i nit reals, estacions i temps ================= */
const ESTACIO = m => m === 11 || m <= 1 ? 'hivern' : m <= 4 ? 'primavera' : m <= 7 ? 'estiu' : 'tardor';
const NOM_ESTACIO = { hivern: 'Hivern', primavera: 'Primavera', estiu: 'Estiu', tardor: 'Tardor' };
function tempsDelDia(d = avui()) {
  const r = hash('temps' + d), e = ESTACIO(new Date(d + 'T12:00').getMonth());
  const opcions = { hivern: ['sol', 'sol', 'nuvol', 'nuvol', 'neu', 'boira', 'pluja'], primavera: ['sol', 'sol', 'sol', 'nuvol', 'pluja', 'pluja'], estiu: ['sol', 'sol', 'sol', 'sol', 'nuvol', 'pluja'], tardor: ['sol', 'nuvol', 'nuvol', 'pluja', 'pluja', 'boira'] }[e];
  return tria(opcions, r);
}
const NOM_TEMPS = { sol: '☀️ Fa sol', nuvol: '☁️ Ennuvolat', pluja: '🌧️ Plou', neu: '❄️ Neva', boira: '🌫️ Boira' };
const COLORS_HERBA = { hivern: 0x9fbb8e, primavera: 0x86c95c, estiu: 0x9cc35a, tardor: 0xb5ab56 };
const COLORS_FULLA = { hivern: 0x55775a, primavera: 0x62bf58, estiu: 0x4f9a4a, tardor: 0xd9822b };
let estacio, temps, horaForcada = null, nevat = false;
const gris = () => temps === 'nuvol' || temps === 'pluja' || temps === 'boira' || temps === 'neu';
function aplicaEstacio() {
  estacio = ESTACIO(new Date().getMonth()); temps = tempsForcat || tempsDelDia();
  nevat = estacio === 'hivern' && (temps === 'neu' || hash('n' + avui()) < .5);
  mon.herba.forEach(m => { const p = m.geometry.parameters; if (p.radius && p.radius > 2) return; m.material.color.setHex(nevat && p.width ? 0xe9eff2 : COLORS_HERBA[estacio]); if (!p.width) m.material.color.offsetHSL(0, 0, -0.08); });
  mon.fulles.forEach((f, i) => f.material.color.setHex(f.userData.pi ? (estacio === 'hivern' ? 0x3a6a48 : 0x3e7a4a) : estacio === 'tardor' && i % 3 === 0 ? 0xe5b93a : COLORS_FULLA[estacio]));
  mon.flors.forEach(f => { f.visible = estacio !== 'hivern'; });
  mon.neu.forEach(n => { n.visible = nevat; });
  mon.fullesRiu.forEach(f => { f.visible = estacio === 'tardor'; });
  precip.visible = temps === 'pluja' || temps === 'neu';
  precip.material.color.setHex(temps === 'neu' ? 0xffffff : 0xbcd6f0); precip.material.size = temps === 'neu' ? 0.12 : 0.06;
  scene.fog.near = temps === 'boira' ? 6 : 40; scene.fog.far = temps === 'boira' ? 48 : 175;
}
let tempsForcat = null;
// colors del cel durant el dia: [hora, dalt, horitzó]
const CEL = [[0, 0x050b1f, 0x16203f], [5, 0x0b1636, 0x2a3560], [6.4, 0x3b5a92, 0xf3a47c], [7.6, 0x4c95d6, 0xcfe4ef], [12, 0x3f92dc, 0xd6ecf6], [17.4, 0x4a90d2, 0xd8e6ea], [19.2, 0x3e5e9a, 0xf49268], [20.4, 0x1a2652, 0x55406a], [22, 0x070e28, 0x1a2244], [24, 0x050b1f, 0x16203f]];
function colorsCel(h) { for (let i = 0; i < CEL.length - 1; i++) if (h >= CEL[i][0] && h <= CEL[i + 1][0]) { const t = (h - CEL[i][0]) / (CEL[i + 1][0] - CEL[i][0]); return [new THREE.Color(CEL[i][1]).lerp(new THREE.Color(CEL[i + 1][1]), t), new THREE.Color(CEL[i][2]).lerp(new THREE.Color(CEL[i + 1][2]), t)]; } return [new THREE.Color(CEL[0][1]), new THREE.Color(CEL[0][2])]; }
const hora = () => { if (horaForcada != null) return horaForcada; const d = new Date(); return d.getHours() + d.getMinutes() / 60 + d.getSeconds() / 3600; };
let esNit = false, llumDia = 1;
function actualitzaCel() {
  const h = hora();
  const dia = Math.max(0, Math.sin((h - 6.2) / 13 * Math.PI)); llumDia = dia;
  const [dalt, hor] = colorsCel(h);
  if (gris()) { const g = new THREE.Color(0x9ca7b2).multiplyScalar(0.25 + dia * 0.75); dalt.lerp(g, 0.6); hor.lerp(g.clone().multiplyScalar(1.1), 0.55); }
  const u = mon.cel.material.uniforms; u.dalt.value.copy(dalt); u.horitzo.value.copy(hor);
  const ang = (h - 6.2) / 13 * Math.PI, dir = V(Math.cos(ang) * 0.8, Math.sin(ang), 0.45).normalize();
  u.sol.value.copy(dir); u.colorSol.value.setHex(gris() ? 0x000000 : h < 8.5 || h > 17 ? 0xffb37a : 0xfff0c0);
  scene.fog.color.copy(hor);
  sol.position.copy(dir.y > 0.08 ? dir : V(-dir.x, Math.max(0.3, -dir.y), dir.z)).multiplyScalar(30); sol.target.position.set(0, 0, 0);
  const lluna = dir.y <= 0.08;
  sol.intensity = lluna ? 0.35 : (gris() ? 0.8 : 2.4) * Math.min(1, dia * 1.6) + 0.05;
  sol.color.setHex(lluna ? 0x9fb4e8 : h < 8.5 || h > 17 ? 0xffc08a : 0xfff6e8);
  hemi.intensity = 0.2 + dia * 0.9; hemi.color.copy(hor).lerp(new THREE.Color(0xffffff), 0.4); hemi.groundColor.setHex(lluna ? 0x1c2333 : 0x6b7a55);
  esNit = dia < 0.12 || h > 19.6 || h < 6.6;
  mon.estrelles.material.opacity = esNit && !gris() ? Math.min(1, (0.15 - dia) * 8) : 0;
  mon.lluna.position.copy(dir).multiplyScalar(-180); mon.lluna.visible = !gris() && mon.lluna.position.y > 0; mon.lluna.material.opacity = Math.min(1, mon.lluna.position.y / 30);
  const vespre = esNit || h > 18.8;
  mon.finestres.forEach(v => { v.emissiveIntensity = vespre ? 1.6 : 0; v.opacity = vespre ? 0.85 : 0.5; });
  mon.fanal.material.emissiveIntensity = vespre ? 3 : 0; llumFanal.intensity = vespre ? 2.2 : 0;
  llumCasa.intensity = vespre ? 5 : dinsCasa() ? 0.8 : 0;
  const w = mon.aigua.material.uniforms; w.sol.value.copy(dir); w.llum.value = Math.max(0.0, Math.min(1, dia * 1.5)); w.cel.value.copy(hor).lerp(dalt, 0.3);
  renderer.toneMappingExposure = vespre ? 1.15 : 1.05;
  mon.nuvols.forEach(n => n.children.forEach(b => { b.material.color.copy(hor).lerp(new THREE.Color(0xffffff), dia * 0.7).multiplyScalar(gris() ? 0.85 : 1); }));
  return { h, nit: esNit };
}

/* ================= càmera ================= */
let yaw = 0.5, dist = 12, pitch = 0.72, distBase = 12;
const camPos = V(0, 0, 0), mira = V(0, TERRA + 0.5, 0);
function mouCamera(dt) {
  const dins = dinsCasa();
  const t = dins ? V(CASA.x, TERRA + 0.55, CASA.z).lerp(V(jo.position.x, TERRA + 0.55, jo.position.z), 0.35) : V(jo.position.x * 0.6, jo.position.y + 0.6, jo.position.z * 0.6);
  if (pescant) t.lerp(pescant.desti, 0.45); else if (barca && visitant && alLlindar(jo.position)) t.lerp(barca.position, 0.35);
  mira.lerp(t, Math.min(1, dt * 3));
  const d = dist;
  camPos.set(mira.x + Math.sin(yaw) * Math.cos(pitch) * d, mira.y + Math.sin(pitch) * d, mira.z + Math.cos(yaw) * Math.cos(pitch) * d);
  camera.position.lerp(camPos, Math.min(1, dt * 4)); camera.lookAt(mira);
}
function mida() { const w = innerWidth, h = innerHeight; renderer.setSize(w, h); composer.setSize(w, h); composer.setPixelRatio(PR); bloom.resolution.set(w / 2, h / 2); camera.aspect = w / h; camera.updateProjectionMatrix(); distBase = w < h ? 19 + Math.min(4, (h / w - 1.4) * 6) : 11.5; dist = distBase; }
addEventListener('resize', mida); mida();

/* ================= la caseta: caselles, mobles, pols ================= */
const MIG = 1.72; // fins on pots caminar dins (la paret és a 2)
const dinsCasa = (p = jo.position) => Math.abs(p.x - CASA.x) < CASA.w / 2 && Math.abs(p.z - CASA.z) < CASA.d / 2;
const alLlindar = p => p.x > LLINDAR.x0 + 0.15 && p.x < LLINDAR.x1 - 0.15 && p.z > CASA.d / 2 + 0.1 && p.z < LLINDAR.z1 - 0.1;
const centre = (x, z) => V(CASA.x - CASA.w / 2 + x + 0.5, TERRA, CASA.z - CASA.d / 2 + z + 0.5);
const aCasella = p => [Math.max(0, Math.min(3, Math.floor(p.x - (CASA.x - CASA.w / 2)))), Math.max(0, Math.min(3, Math.floor(p.z - (CASA.z - CASA.d / 2))))];
const PORTA_C = aCasella(V(PORTA_X, 0, 1.5)); // la casella de davant la porta
let mobleMesh = [];
function midaMoble(m) { const d = MOBLES[m.id]; return m.r % 2 ? [d.d, d.w] : [d.w, d.d]; }
function ocupada(x, z, excepte) { return E.mobles.some(m => { if (m === excepte || MOBLES[m.id].terra || MOBLES[m.id].paret) return false; const [w, d] = midaMoble(m); return x >= m.x && x < m.x + w && z >= m.z && z < m.z + d; }); }
const lliure = (x, z) => x >= 0 && z >= 0 && x < 4 && z < 4 && ((x === PORTA_C[0] && z === PORTA_C[1]) || !ocupada(x, z));
function pintaMobles() {
  mobleMesh.forEach(m => scene.remove(m)); mobleMesh = [];
  E.mobles.forEach(m => {
    const def = MOBLES[m.id], g = creaMoble(m.id, def), [w, d] = midaMoble(m);
    g.position.copy(centre(m.x + (w - 1) / 2, m.z + (d - 1) / 2)); g.rotation.y = -m.r * Math.PI / 2;
    g.traverse(o => { if (o.isMesh) o.userData = { accio: 'moble', moble: m }; }); scene.add(g); mobleMesh.push(g);
    if (seleccionat === m) { const marc = new THREE.Mesh(new THREE.BoxGeometry(w - 0.05, 0.03, d - 0.05), new THREE.MeshBasicMaterial({ color: 0xffc46b, transparent: true, opacity: 0.55 })); marc.position.set(g.position.x, TERRA + 0.04, g.position.z); scene.add(marc); mobleMesh.push(marc); }
  });
}
let brutMesh = [];
function pintaBrutícia() {
  brutMesh.forEach(m => scene.remove(m)); brutMesh = [];
  E.embrutat.forEach((b, i) => {
    let m;
    if (b.tipus === 'pols') { m = new THREE.Group(); for (let k = 0; k < 5; k++) { const c = new THREE.Mesh(new THREE.CircleGeometry(0.12 + (k % 2) * 0.06, 7), new THREE.MeshStandardMaterial({ color: 0x9c8a74, transparent: true, opacity: 0.55, flatShading: true, depthWrite: false })); c.rotation.x = -Math.PI / 2; c.position.set(Math.cos(k * 2.4) * 0.18, 0.012 + k * 0.001, Math.sin(k * 2.4) * 0.18); m.add(c); } }
    else { m = new THREE.Group(); [[0xe5483b, 0], [0x4aa3c7, .12], [0xf6d743, .24]].forEach(([c, y], k) => { const l = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.07, 0.22), new THREE.MeshStandardMaterial({ color: c, flatShading: true })); l.position.set(k * .05, y * .5 + 0.04, 0); l.rotation.y = k; l.castShadow = true; m.add(l); }); }
    m.position.copy(centre(b.x, b.z)); m.traverse(o => { o.userData = { accio: 'brut', i }; });
    scene.add(m); brutMesh.push(m);
  });
}
function embruta(dies) {
  for (let k = 0; k < Math.min(dies * 2, 6 - E.embrutat.length); k++) {
    for (let prova = 0; prova < 20; prova++) { const x = Math.floor(Math.random() * 4), z = Math.floor(Math.random() * 4); if (ocupada(x, z) || E.embrutat.some(b => b.x === x && b.z === z)) continue; E.embrutat.push({ tipus: Math.random() < .6 ? 'pols' : 'coses', x, z }); break; }
  }
}
function actualitzaParets() {
  const dins = dinsCasa() || decorant;
  mon.sostre.forEach(s => { s.visible = !dins; });
  const amaga = { davant: dins && Math.cos(yaw) > 0.25, dreta: dins && Math.sin(yaw) > 0.25, darrere: dins && Math.cos(yaw) < -0.25, esquerra: dins && Math.sin(yaw) < -0.25 };
  for (const k in amaga) { mon.parets[k].forEach(p => { p.visible = !amaga[k]; }); mon.socols[k].forEach(p => { p.visible = amaga[k]; }); }
  mon.canyaPenjada.visible = !amaga.davant && !pescant; mon.porta3d.visible = !amaga.davant;
}
function passaDies() {
  const ara = avui(), n = diesEntre(E.dia, ara);
  if (n <= 0) return;
  embruta(n); E.dia = ara; E.fets = {}; E.visita = null; desa();
}

/* ================= camins (per no travessar els mobles) ================= */
function camiCaselles(de, a) {
  const k = (x, z) => x + ',' + z, ve = new Map([[k(...de), null]]), cua = [de];
  while (cua.length) {
    const [x, z] = cua.shift(); if (x === a[0] && z === a[1]) break;
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) {
      const nx = x + dx, nz = z + dz; if (!lliure(nx, nz) || ve.has(k(nx, nz))) continue;
      if (dx && dz && (!lliure(x + dx, z) || !lliure(x, z + dz))) continue;
      ve.set(k(nx, nz), [x, z]); cua.push([nx, nz]);
    }
  }
  if (!ve.has(k(...a))) return null;
  const cami = []; let c = a; while (c) { cami.unshift(c); c = ve.get(k(...c)); } return cami;
}
function properaLliure(obj, de) { // la casella lliure més a prop d'un moble, arribant-hi des d'on ets
  let millor = null, md = 1e9;
  for (let x = 0; x < 4; x++) for (let z = 0; z < 4; z++) { if (!lliure(x, z)) continue; const d = Math.hypot(x - obj[0], z - obj[1]) * 10 + Math.hypot(x - de[0], z - de[1]); if (Math.hypot(x - obj[0], z - obj[1]) < 1.5 && d < md && camiCaselles(de, [x, z])) { md = d; millor = [x, z]; } }
  return millor;
}
function camina(p, accio, ocupat) {
  p = p.clone(); p.y = 0;
  const fora = alLlindar(p) || p.z > CASA.d / 2;
  const des = dinsCasa() ? 'dins' : 'fora';
  const llindarPunt = q => V(Math.max(LLINDAR.x0 + 0.25, Math.min(LLINDAR.x1 - 0.25, q.x)), 0, Math.max(CASA.d / 2 + 0.35, Math.min(LLINDAR.z1 - 0.2, q.z)));
  const passos = [];
  let inici = aCasella(jo.position);
  if (des === 'fora') { passos.push(mon.portaFora.clone()); inici = PORTA_C.slice(); passos.push(centre(...PORTA_C)); }
  if (fora) {
    const c = camiCaselles(inici, PORTA_C) || [PORTA_C]; c.slice(1).forEach(q => passos.push(centre(...q)));
    if (des === 'fora') passos.length = 0;
    else passos.push(mon.portaFora.clone());
    passos.push(llindarPunt(p));
  } else {
    let obj = aCasella(p), exacte = !ocupat && lliure(...obj);
    if (!lliure(...obj)) { obj = properaLliure(obj, inici); exacte = false; }
    if (!obj) return toast('No hi pots arribar. Mou algun moble.');
    const c = camiCaselles(inici, obj); if (!c) return toast('No hi pots arribar. Mou algun moble.');
    c.slice(1).forEach(q => passos.push(centre(...q)));
    if (exacte) passos.push(V(Math.max(-MIG, Math.min(MIG, p.x)), 0, Math.max(-MIG, Math.min(MIG, p.z))));
    else if (!c.slice(1).length && des === 'dins') passos.push(centre(...obj));
  }
  desti = passos; accioPendent = accio;
  if (!desti.length && accio) { accioPendent = null; accio(); }
}

/* ================= interfície ================= */
const toast = (t, ms = 2800) => { const e = $('#toast'); e.textContent = t; e.classList.add('v'); clearTimeout(toast.t); toast.t = setTimeout(() => e.classList.remove('v'), ms); };
function panell(titol, ...fills) {
  const p = $('#panell'); p.innerHTML = ''; p.hidden = false;
  p.append(el('div', { class: 'caixa', role: 'dialog', 'aria-label': titol }, el('div', { class: 'cap' }, el('h2', { text: titol }), el('button', { class: 'tanca', 'aria-label': 'Tanca', text: '✕', onclick: tancaPanell })), ...fills));
  setTimeout(() => { const b = p.querySelector('.caixa button:not(.tanca), .caixa input'); if (b) b.focus(); }, 30);
}
const tancaPanell = () => { $('#panell').hidden = true; if (pescant) acabaPesca(); };
const boto = (t, f, cls) => el('button', { class: 'boto' + (cls ? ' ' + cls : ''), text: t, onclick: f });
const fet = clau => { if (!E.fets[clau]) { E.fets[clau] = true; desa(); pintaHud(); } };
function pintaHud() {
  const h = hora(), hh = Math.floor(h), mm = Math.floor((h - hh) * 60);
  $('#hora').textContent = `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
  $('#dia').textContent = `${NOM_ESTACIO[estacio]} · ${NOM_TEMPS[temps]}`;
  const ll = $('#tasques'); ll.innerHTML = '';
  const t = [['neteja', 'Endreça la caseta', !E.embrutat.length], ['pesca', 'Pesca alguna cosa', E.fets.pesca], ['cuina', 'Cuina un plat', E.fets.cuina]];
  if (visitaDAvui()) t.push(['visita', 'Saluda qui et visiti', E.fets.visita]);
  t.forEach(([, txt, ok]) => ll.append(el('li', { class: ok ? 'fet' : '' }, (ok ? '✓ ' : '○ ') + txt)));
}
function comptar(cat) { return Object.values(E.inv[cat]).reduce((a, b) => a + b, 0); }
const nomPeix = k => { const p = PEIXOS.find(x => x.id === k); return p ? `${p.icona} ${p.nom}` : k; };
function obreMotxilla() {
  const sec = (t, cat, nom) => { const it = Object.entries(E.inv[cat]).filter(([, n]) => n > 0); return el('section', {}, el('h3', { text: t }), it.length ? el('ul', { class: 'inv' }, ...it.map(([k, n]) => el('li', {}, el('span', { text: nom(k) }), el('b', { text: '×' + n })))) : el('p', { class: 'mut', text: 'Res de moment.' })); };
  panell('La motxilla', sec('Peixos', 'peix', nomPeix), sec('Plats cuinats', 'plats', k => { const r = RECEPTES.find(x => x.id === k); return r ? `${r.icona} ${r.nom}` : k; }),
    E.magatzem.length ? el('section', {}, el('h3', { text: 'Mobles guardats' }), el('p', { class: 'mut', text: E.magatzem.map(id => MOBLES[id].nom).join(', ') + '. A la caseta, toca «Decora» per posar-los.' })) : null);
}

/* ================= pescar des de la porta ================= */
let pescant = null;
function pesca() {
  if (pescant) return;
  if (!alLlindar(jo.position)) return camina(mon.puntPesca, pesca);
  const { nit } = actualitzaCel();
  jo.rotation.y = 0; jo.userData.canya.visible = true;
  const desti3 = mon.surera.clone().add(V((Math.random() - .5) * 0.8, 0, Math.random() * 0.6));
  pescant = { picat: false, llança: 0, desti: desti3 };
  mon.suro.visible = true; mon.fil.visible = true; so(420, .08, 'triangle');
  panell('Pescant des de la porta…', el('p', { id: 'pesca-text', text: 'Espera que piqui… Quan el suro s’enfonsi, estira!' }), el('div', { class: 'opcions' }, boto('Estira!', estira), boto('Deixa-ho', tancaPanell, 'sec')));
  $('#panell').classList.add('baix');
  const pica = () => { if (!pescant) return; pescant.picat = true; pescant.quan = performance.now(); so(300, .15, 'square'); vibra(80); ona(pescant.desti.x, pescant.desti.z, 0.5, 1); const t = $('#pesca-text'); if (t) t.textContent = 'Ha picat! Estira ara!';
    pescant.t2 = setTimeout(() => { if (pescant && pescant.picat) { pescant.picat = false; const t2 = $('#pesca-text'); if (t2) t2.textContent = 'S’ha escapat… Espera que torni a picar.'; pescant.t = setTimeout(pica, 2500 + Math.random() * 3000); } }, 1400); };
  pescant.t = setTimeout(pica, 2600 + Math.random() * 4500);
  function estira() {
    if (!pescant) return;
    if (!pescant.picat) return toast('Encara no ha picat res. Paciència!');
    const possibles = PEIXOS.filter(p => p.quan(estacio, nit)), total = possibles.reduce((a, p) => a + p.pes, 0); let r = Math.random() * total, peix = possibles[0];
    for (const p of possibles) { r -= p.pes; if (r <= 0) { peix = p; break; } }
    ona(pescant.desti.x, pescant.desti.z, 0.8, 1.2); acabaPesca();
    if (peix.brossa) toast(`${peix.icona} Has pescat ${peix.nom.toLowerCase()}. La llences a la brossa: el riu queda més net!`);
    else { E.inv.peix[peix.id] = (E.inv.peix[peix.id] || 0) + 1; desa(); so(1100, .1); setTimeout(() => so(1400, .08), 120); toast(`${peix.icona} Has pescat: ${peix.nom}!`); }
    fet('pesca'); $('#panell').hidden = true;
  }
}
function acabaPesca() { if (pescant) { clearTimeout(pescant.t); clearTimeout(pescant.t2); } pescant = null; mon.suro.visible = false; mon.fil.visible = false; jo.userData.canya.visible = false; $('#panell').classList.remove('baix'); }

/* ================= cuina ================= */
const ORDRE_PEIX = [...PEIXOS].filter(p => !p.brossa).sort((a, b) => b.pes - a.pes).map(p => p.id);
const tens = k => k === 'peix' ? comptar('peix') : (E.inv.peix[k] || 0);
const nomIngredient = (k, n) => k === 'peix' ? (n > 1 ? `${n} peixos` : '1 peix') : `${n} ${PEIXOS.find(p => p.id === k).nom.toLowerCase()}`;
function cuina() {
  panell('La cuina', el('p', { class: 'mut', text: 'Cuina amb el que has pescat. Pots menjar-te els plats o regalar-los a qui et visiti.' }),
    el('div', { class: 'opcions' }, ...RECEPTES.map(r => {
      const pot = Object.entries(r.cal).every(([k, n]) => tens(k) >= n);
      return el('button', { class: 'boto', disabled: !pot, onclick: () => {
        Object.entries(r.cal).forEach(([k, n]) => { for (let j = 0; j < n; j++) { if (k === 'peix') { const p = ORDRE_PEIX.find(x => E.inv.peix[x] > 0); E.inv.peix[p]--; } else E.inv.peix[k]--; } });
        E.inv.plats[r.id] = (E.inv.plats[r.id] || 0) + 1; desa(); fet('cuina'); so(660, .1); toast(`${r.icona} Has cuinat ${r.nom.toLowerCase()}!`); cuina();
      } }, `${r.icona} ${r.nom}`, el('small', { text: Object.entries(r.cal).map(([k, n]) => nomIngredient(k, n)).join(' + ') }));
    })),
    comptar('plats') ? el('div', { class: 'opcions' }, boto('Menja’t un plat', () => { const k = Object.keys(E.inv.plats).find(x => E.inv.plats[x] > 0); const r = RECEPTES.find(x => x.id === k); E.inv.plats[k]--; desa(); tancaPanell(); toast(`Mmm… ${r ? r.nom.toLowerCase() : 'quin plat'}. Quin gust de casa!`); }, 'sec')) : null);
}
function neteja(i) {
  const b = E.embrutat[i]; if (!b) return;
  E.embrutat.splice(i, 1); desa(); pintaBrutícia(); so(b.tipus === 'pols' ? 1300 : 700, .06, 'triangle'); pintaHud();
  toast(b.tipus === 'pols' ? (E.embrutat.length ? 'Pols fora! ✨' : 'La caseta queda neta com una patena! ✨') : (E.embrutat.length ? 'Ho has desat al prestatge.' : 'Tot endreçat. Quina pau! ✨'));
}
function moble(m) {
  if (decorant) { seleccionat = seleccionat === m ? null : m; pintaMobles(); pintaDecora(); return; }
  const def = MOBLES[m.id], h = hora();
  if (def.cuina) return cuina();
  if (m.id === 'llit') return toast(h >= 21 || h < 7 ? 'Et fiques al llit una estona. Se sent el riu… zzz.' : 'Fas una becaina curta. Quin descans!');
  if (m.id === 'radio') return toast('🎵 La ràdio fa sonar una cançó tranquil·la.');
  if (m.id === 'peixera') return toast('🐠 El peix de la peixera et mira amb curiositat.');
  if (m.id === 'prestatge') return toast('Els teus llibres, ben ordenats.');
  if (m.id === 'tetera') return toast('🍵 Et fas un te calentó.');
  toast(`${def.nom}. Toca «Decora» per moure’l.`);
}

/* ================= decorar ================= */
let decorant = false, seleccionat = null;
function pintaDecora() {
  const d = $('#decora'); d.hidden = !decorant; if (!decorant) return; d.innerHTML = '';
  d.append(el('p', { text: seleccionat ? `${MOBLES[seleccionat.id].nom}: toca on el vols posar.` : 'Toca un moble per moure’l, o posa’n un de guardat.' }));
  const fila = el('div', { class: 'opcions fila' });
  if (seleccionat) fila.append(boto('↻ Gira', () => { seleccionat.r = (seleccionat.r + 1) % 4; if (!cap(seleccionat, seleccionat.x, seleccionat.z)) { seleccionat.r = (seleccionat.r + 3) % 4; return toast('Aquí no hi cap girat.'); } desa(); pintaMobles(); }), boto('Guarda’l', () => { E.magatzem.push(seleccionat.id); E.mobles = E.mobles.filter(x => x !== seleccionat); seleccionat = null; desa(); pintaMobles(); pintaDecora(); }, 'sec'));
  E.magatzem.forEach((id, k) => fila.append(boto('+ ' + MOBLES[id].nom, () => { const m = { id, x: 0, z: 0, r: 0 }; let ok = false; for (let z = 0; z < 4 && !ok; z++) for (let x = 0; x < 4 && !ok; x++) if (cap(m, x, z)) { m.x = x; m.z = z; ok = true; } if (!ok) return toast('No hi ha lloc. Guarda alguna cosa primer.'); E.magatzem.splice(k, 1); E.mobles.push(m); seleccionat = m; desa(); pintaMobles(); pintaDecora(); }, 'sec')));
  fila.append(boto('Fet', () => { decorant = false; seleccionat = null; pintaMobles(); pintaDecora(); }));
  d.append(fila);
}
function cap(m, x, z) {
  const [w, d] = midaMoble(m); if (x < 0 || z < 0 || x + w > 4 || z + d > 4) return false;
  const def = MOBLES[m.id]; if (def.terra || def.paret) return true;
  for (let i = 0; i < w; i++) for (let j = 0; j < d; j++) { if (ocupada(x + i, z + j, m)) return false; if (x + i === PORTA_C[0] && z + j === PORTA_C[1]) return false; }
  return true;
}
function mouSeleccionat(p) {
  const [x, z] = aCasella(p);
  if (!cap(seleccionat, x, z)) return toast(x === PORTA_C[0] && z === PORTA_C[1] ? 'Davant la porta no: hi has de poder passar!' : 'Aquí no hi cap.');
  seleccionat.x = x; seleccionat.z = z; desa(); so(500, .05); pintaMobles();
}

/* ================= visites en barca ================= */
let visitant = null, barca = null, viatge = null, forcada = null;
function visitaDAvui() {
  if (forcada) return forcada;
  const d = avui(), r = hash('visita' + d); if (r > 0.75) return null;
  const qui = tria(Object.keys(PERSONATGES), hash('qui' + d)), h = 9 + Math.floor(hash('hora' + d) * 9);
  return { qui, hora: h };
}
function comprovaVisita() {
  const v = visitaDAvui(), h = hora();
  const toca = v && h >= v.hora && h < 22 && !(E.visita && E.visita.adeu);
  if (!toca) { if (visitant && !viatge) marxa(); return; }
  if (visitant) return;
  const p = PERSONATGES[v.qui]; visitant = creaPersonatge(p); visitant.userData.qui = v.qui;
  barca = creaBarca(); barca.add(visitant); visitant.position.set(0.15, 0.12, 0); visitant.scale.setScalar(0.95);
  barca.traverse(o => { if (o.isMesh) o.userData = { accio: 'visita' }; });
  scene.add(barca);
  const nova = !E.visita || E.visita.qui !== v.qui;
  if (nova) { barca.position.set(-34, 0, mon.amarratge.z); viatge = { de: barca.position.clone(), a: mon.amarratge.clone(), t: 0, dur: 9, fi: () => { toast(`⛵ ${p.nom} ha vingut a veure’t en barca!`, 3500); so(700, .1); setTimeout(() => so(900, .1), 150); } }; E.visita = { qui: v.qui }; desa(); }
  else barca.position.copy(mon.amarratge);
}
function marxa() { if (!barca) return; viatge = { de: barca.position.clone(), a: V(40, 0, mon.amarratge.z + 1), t: 0, dur: 10, fi: () => { scene.remove(barca); visitant = barca = null; } }; }
function parla() {
  if (!visitant) return; const q = visitant.userData.qui, p = PERSONATGES[q];
  fet('visita');
  const frase = tria(p.frases, Math.random());
  const plats = Object.entries(E.inv.plats).filter(([, n]) => n > 0);
  panell(p.nom, el('p', { class: 'frase', text: '«' + frase + '»' }),
    el('div', { class: 'opcions' },
      plats.length && !E.visita.regalat ? boto('Regala-li un plat', () => {
        const [k] = plats[0], r = RECEPTES.find(x => x.id === k); E.inv.plats[k]--;
        const pendents = Object.keys(MOBLES).filter(id => MOBLES[id].regal && !E.regals.includes(id));
        const regal = pendents.length ? tria(pendents, hash(q + avui())) : null;
        if (regal) { E.regals.push(regal); E.magatzem.push(regal); }
        E.visita.regalat = true; desa(); so(1000, .1); setTimeout(() => so(1300, .12), 140);
        panell(p.nom, el('p', { class: 'frase', text: `Li regales ${r ? r.icona + ' ' + r.nom.toLowerCase() : 'un plat'}.` }), el('p', { class: 'frase', text: '«' + p.gracies + '»' }),
          regal ? el('p', { text: `🎁 Et regala: ${MOBLES[regal].nom}! A la caseta, toca «Decora» per posar-lo.` }) : el('p', { text: 'Ja tens tots els regals que et podien fer. Quina caseta més completa!' }), el('div', { class: 'opcions' }, boto('D’acord', tancaPanell)));
      }) : null,
      boto('Parla una mica més', parla, 'sec'),
      boto('Adéu!', () => { panell(p.nom, el('p', { class: 'frase', text: '«' + p.adeu + '»' }), el('div', { class: 'opcions' }, boto('Adéu', tancaPanell))); E.visita.adeu = true; desa(); setTimeout(marxa, 1200); }, 'sec')));
}

/* ================= aigua viva: cercles, peixos que salten ================= */
let onaIdx = 0;
function ona(x, z, mida = 0.6, dur = 1.4) { const o = mon.ones[onaIdx++ % mon.ones.length]; o.position.set(x, 0.06, z); o.visible = true; o.userData = { t: 0, dur, mida }; }
const peixSalta = (() => { const g = new THREE.Group(); const c = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.3, 5), new THREE.MeshStandardMaterial({ color: 0xb9c4c9, metalness: 0.5, roughness: 0.3, flatShading: true })); c.rotation.z = -Math.PI / 2; g.add(c); const cua = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.1, 3), c.material); cua.rotation.z = Math.PI / 2; cua.position.x = -0.18; g.add(cua); g.visible = false; scene.add(g); return g; })();
let salt = null, properSalt = performance.now() + 6000;

/* ================= so ================= */
let ctxAudio = null, soActiu = localStorage.getItem('cuquilleta-so') !== '0', riu = null;
function audio() { if (!ctxAudio) try { ctxAudio = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) {} if (ctxAudio && ctxAudio.state === 'suspended') ctxAudio.resume(); return ctxAudio; }
function so(f, d = .1, tipus = 'sine') { if (!soActiu) return; const c = audio(); if (!c) return; const o = c.createOscillator(), g = c.createGain(); o.type = tipus; o.frequency.value = f; g.gain.setValueAtTime(0.06, c.currentTime); g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + d * 3); o.connect(g).connect(c.destination); o.start(); o.stop(c.currentTime + d * 3); }
function sonaRiu() {
  if (!soActiu || riu) return; const c = audio(); if (!c) return;
  const n = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), dd = n.getChannelData(0); let ult = 0; for (let i = 0; i < dd.length; i++) { ult = (ult + 0.02 * (Math.random() * 2 - 1)) / 1.02; dd[i] = ult * 3; }
  const src = c.createBufferSource(); src.buffer = n; src.loop = true; const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 650; const g = c.createGain(); g.gain.value = 0.28;
  src.connect(f).connect(g).connect(c.destination); src.start(); riu = { src, g };
}
function ocells() { if (!soActiu) return; const h = hora(); if (h < 7 || h > 20 || temps === 'pluja') return; const b = 2200 + Math.random() * 1200; [0, .12, .24].forEach(t => setTimeout(() => so(b + Math.random() * 400, .05), t * 1000)); }
const vibra = ms => { try { navigator.vibrate && navigator.vibrate(ms); } catch (e) {} };

/* ================= tocar ================= */
const ray = new THREE.Raycaster(), punter = new THREE.Vector2();
let arrossega = null;
renderer.domElement.addEventListener('pointerdown', e => { arrossega = { x: e.clientX, y: e.clientY, yaw, pitch, mogut: false }; if (!riu) sonaRiu(); });
renderer.domElement.addEventListener('pointermove', e => { if (!arrossega) return; const dx = e.clientX - arrossega.x, dy = e.clientY - arrossega.y; if (Math.hypot(dx, dy) > 8) arrossega.mogut = true; if (arrossega.mogut) { yaw = arrossega.yaw - dx * 0.008; pitch = Math.max(0.3, Math.min(1.3, arrossega.pitch + dy * 0.005)); } });
renderer.domElement.addEventListener('pointerup', e => { const a = arrossega; arrossega = null; if (!a || a.mogut) return; toca(e); });
renderer.domElement.addEventListener('wheel', e => { dist = Math.max(6, Math.min(24, dist + e.deltaY * 0.01)); }, { passive: true });
const visible = o => { while (o) { if (!o.visible) return false; o = o.parent; } return true; };
function toca(e) {
  const r = renderer.domElement.getBoundingClientRect(); punter.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
  ray.setFromCamera(punter, camera);
  const hits = ray.intersectObjects(scene.children, true).filter(h => visible(h.object) && h.object.type === 'Mesh' && h.object !== mon.cel && !mon.ones.includes(h.object));
  const hit = hits[0]; if (!hit) return;
  const u = hit.object.userData || {};
  if (decorant) { if (u.accio === 'moble') return moble(u.moble); if (seleccionat && dinsCasa(hit.point)) return mouSeleccionat(hit.point); return; }
  if (u.accio === 'brut') return camina(centre(E.embrutat[u.i].x, E.embrutat[u.i].z), () => neteja(u.i));
  if (u.accio === 'moble') { const m = u.moble, [w, d] = midaMoble(m); return camina(centre(m.x + (w - 1) / 2, m.z + (d - 1) / 2), () => moble(m), true); }
  if (u.accio === 'visita') return camina(V(LLINDAR.x1 - 0.3, 0, LLINDAR.z1 - 0.3), () => { jo.lookAt(barca.position.x, jo.position.y, barca.position.z); parla(); });
  if (hit.object === mon.aigua || hit.object === mon.canyaPenjada || hit.object.parent === mon.llindar && hit.point.z > LLINDAR.z1 - 0.3) return pesca();
  if (dinsCasa(hit.point) || alLlindar(hit.point)) return camina(hit.point, null);
  let o = hit.object; while (o && o !== mon.casa) o = o.parent; if (o) return camina(V(0.3, 0, 0.6), null);
  if (hit.point.z > 1.5 && Math.abs(hit.point.x - PORTA_X) < 1.2) return camina(V(PORTA_X, 0, 2.5), null);
}
// teclat (per a l'ordinador)
const tecles = {};
addEventListener('keydown', e => { if (e.target.closest('input, textarea')) return; tecles[e.key.toLowerCase()] = true; if (e.key === 'Escape') tancaPanell(); });
addEventListener('keyup', e => { tecles[e.key.toLowerCase()] = false; });
const potSer = n => { if (Math.abs(n.x) < MIG + 0.05 && Math.abs(n.z) < MIG + 0.05) { const [x, z] = aCasella(n); return lliure(x, z); } if (Math.abs(n.x - PORTA_X) < 0.38 && n.z > 1.4 && n.z < 2.5) return true; return alLlindar(n); };

/* ================= bucle ================= */
let ultim = performance.now(), ultimSegon = 0, gotaT = 0;
function bucle(ara) {
  requestAnimationFrame(bucle);
  const dt = Math.min(0.05, (ara - ultim) / 1000); ultim = ara; const tt = ara / 1000;
  // moviment amb el teclat
  const kx = (tecles.d || tecles.arrowright ? 1 : 0) - (tecles.a || tecles.arrowleft ? 1 : 0), kz = (tecles.s || tecles.arrowdown ? 1 : 0) - (tecles.w || tecles.arrowup ? 1 : 0);
  if ((kx || kz) && $('#panell').hidden) { const v = V(kx, 0, kz).applyAxisAngle(V(0, 1, 0), yaw).normalize(); const n = jo.position.clone().addScaledVector(v, dt * 2.2); if (potSer(n)) { jo.position.x = n.x; jo.position.z = n.z; } jo.rotation.y = Math.atan2(v.x, v.z); desti = []; accioPendent = null; }
  if (desti.length) {
    const t = desti[0], d = V(t.x - jo.position.x, 0, t.z - jo.position.z), l = d.length();
    if (l < 0.06) { desti.shift(); if (!desti.length && accioPendent) { const f = accioPendent; accioPendent = null; f(); } }
    else { d.normalize(); jo.position.addScaledVector(d, Math.min(l, dt * 2.4)); const ang = Math.atan2(d.x, d.z); let dif = ang - jo.rotation.y; dif = Math.atan2(Math.sin(dif), Math.cos(dif)); jo.rotation.y += dif * Math.min(1, dt * 12); }
  }
  const caminant = desti.length || kx || kz;
  const terra = dinsCasa() ? TERRA : jo.position.z > CASA.d / 2 + 0.05 ? ROCA_Y + 0.02 : TERRA - 0.03;
  jo.position.y = terra + (caminant ? Math.abs(Math.sin(ara / 105)) * 0.05 : Math.sin(tt * 2) * 0.006);
  jo.userData.cap.rotation.z = caminant ? Math.sin(ara / 210) * 0.05 : 0;
  // l'aigua i el que hi sura
  mon.aigua.material.uniforms.temps.value = tt;
  mon.flotants.forEach(f => { f.position.y = 0.05 + Math.sin(tt * 1.3 + f.userData.f) * 0.025; f.rotation.y += dt * 0.05; });
  (mon.canyes || []).forEach(c => { c.rotation.z = Math.sin(tt * 1.1 + c.userData.f) * 0.05; c.rotation.x = Math.cos(tt * 0.9 + c.userData.f) * 0.04; });
  mon.nuvols.forEach(n => { n.position.x += n.userData.v * dt; if (n.position.x > 150) n.position.x = -150; });
  mon.fullesRiu.forEach((f, i) => { if (!f.visible) return; f.position.x += dt * (0.55 + (i % 3) * 0.1); f.position.z += Math.sin(tt + i) * dt * 0.05; f.rotation.z += dt * 0.3; if (Math.hypot(f.position.x * 0.85, f.position.z) < 3.4) f.position.z += (f.position.z > 0 ? 1 : -1) * dt * 0.8; if (f.position.x > 45) f.position.x = -45; });
  mon.fum.forEach(f => { const k = (tt * 0.12 + f.userData.fase) % 1; f.position.set(mon.puntFum.x + Math.sin(k * 6 + f.userData.fase * 9) * 0.15 + k * 0.8, mon.puntFum.y + k * 2.6, mon.puntFum.z + k * 0.3); f.scale.setScalar(0.5 + k * 1.8); f.material.opacity = 0.5 * (1 - k) * Math.min(1, k * 8); });
  mon.ones.forEach(o => { if (!o.visible) return; const u = o.userData; u.t += dt; const k = u.t / u.dur; if (k >= 1) { o.visible = false; return; } o.scale.setScalar(0.05 + k * u.mida); o.material.opacity = 0.55 * (1 - k) * (0.25 + 0.75 * llumDia); });
  // pluja
  if (precip.visible) {
    const pp = precip.geometry.attributes.position; const v = temps === 'neu' ? 1.1 : 10;
    for (let i = 0; i < pp.count; i++) { pp.array[i * 3 + 1] -= v * dt; if (temps === 'neu') pp.array[i * 3] += Math.sin(tt + i) * dt * 0.3; if (pp.array[i * 3 + 1] < 0) pp.array[i * 3 + 1] = 14; }
    pp.needsUpdate = true; precip.position.set(mira.x, 0, mira.z);
    if (temps === 'pluja') { gotaT += dt; while (gotaT > 0.04) { gotaT -= 0.04; const a = Math.random() * 6.28, r = 3.3 + Math.random() * 7; ona(Math.cos(a) * r, Math.sin(a) * r, 0.25, 0.7); } }
  }
  // cuques de llum
  const cuques = esNit && estacio !== 'hivern' && temps !== 'pluja';
  mon.cuques.material.opacity += ((cuques ? 1 : 0) - mon.cuques.material.opacity) * dt;
  if (mon.cuques.material.opacity > 0.01) { const p = mon.cuques.geometry.attributes.position, b = mon.cuquesBase; for (let i = 0; i < p.count; i++) { p.array[i * 3] = b[i * 3] + Math.sin(tt * 0.5 + i) * 0.6; p.array[i * 3 + 1] = b[i * 3 + 1] + Math.sin(tt * 0.8 + i * 2) * 0.3; p.array[i * 3 + 2] = b[i * 3 + 2] + Math.cos(tt * 0.4 + i) * 0.6; } p.needsUpdate = true; mon.cuques.material.size = 0.1 + Math.abs(Math.sin(tt * 3)) * 0.06; }
  // peixos que salten de tant en tant
  if (!salt && ara > properSalt) { const a = Math.random() * 6.28, r = 4.5 + Math.random() * 6; salt = { x: Math.cos(a) * r, z: Math.sin(a) * r, dir: Math.random() * 6.28, t: 0 }; ona(salt.x, salt.z, 0.6, 1.2); }
  if (salt) { salt.t += dt; const k = salt.t / 0.7; if (k >= 1) { ona(salt.x + Math.cos(salt.dir) * 0.6, salt.z + Math.sin(salt.dir) * 0.6, 0.7, 1.3); peixSalta.visible = false; salt = null; properSalt = ara + 7000 + Math.random() * 12000; } else { peixSalta.visible = true; peixSalta.position.set(salt.x + Math.cos(salt.dir) * 0.6 * k, Math.sin(k * Math.PI) * 0.55, salt.z + Math.sin(salt.dir) * 0.6 * k); peixSalta.rotation.set(0, -salt.dir, Math.cos(k * Math.PI) * 1.1); } }
  // el suro i el fil
  if (pescant) {
    pescant.llança = Math.min(1, pescant.llança + dt * 1.6);
    const k = pescant.llança, puntaM = V(); jo.userData.punta.getWorldPosition(puntaM);
    const s = puntaM.clone().lerp(pescant.desti, k); s.y = k < 1 ? puntaM.y * (1 - k) + Math.sin(k * Math.PI) * 0.8 : 0.03 + (pescant.picat ? -0.09 : Math.sin(tt * 3) * 0.025);
    if (k >= 1 && !pescant.caigut) { pescant.caigut = true; ona(s.x, s.z, 0.45, 1); so(260, .06); }
    mon.suro.position.copy(s); const fp = mon.fil.geometry.attributes.position; fp.setXYZ(0, puntaM.x, puntaM.y, puntaM.z); fp.setXYZ(1, s.x, s.y + 0.05, s.z); fp.needsUpdate = true;
    jo.userData.canya.rotation.x = -0.9 + (pescant.picat ? Math.sin(tt * 30) * 0.06 : 0) + (k < 1 ? (1 - k) * 0.8 : 0);
  }
  // visites
  if (barca) {
    if (viatge) { viatge.t += dt; const k = Math.min(1, viatge.t / viatge.dur), e = 1 - Math.pow(1 - k, 3); barca.position.lerpVectors(viatge.de, viatge.a, e); barca.rotation.y = 0; if (k >= 1) { const f = viatge.fi; viatge = null; f(); } }
    if (barca) { barca.position.y = Math.sin(tt * 1.4) * 0.035 - 0.02; barca.rotation.z = Math.sin(tt * 1.1) * 0.035; barca.rotation.x = Math.cos(tt * 0.9) * 0.02; }
    if (visitant) { const p = V(); visitant.getWorldPosition(p); visitant.rotation.y = Math.atan2(jo.position.x - p.x, jo.position.z - p.z); visitant.userData.cap.rotation.z = Math.sin(tt * 2) * 0.06; }
    if (barca && ara % 900 < 20) ona(barca.position.x - 0.9, barca.position.z, 0.6, 1.5);
  }
  actualitzaParets();
  $('#b-decora').hidden = !dinsCasa() || decorant;
  mouCamera(dt);
  if (ara - ultimSegon > 1000) { ultimSegon = ara; actualitzaCel(); pintaHud(); if (avui() !== E.dia) { passaDies(); aplicaEstacio(); pintaBrutícia(); } comprovaVisita(); if (Math.random() < 0.08) ocells(); }
  composer.render(dt);
}

/* ================= arrencada ================= */
passaDies(); aplicaEstacio(); pintaMobles(); pintaBrutícia(); actualitzaCel(); pintaHud(); comprovaVisita();
camera.position.set(Math.sin(yaw) * dist, TERRA + Math.sin(pitch) * dist, Math.cos(yaw) * dist);
$('#b-motxilla').onclick = obreMotxilla;
$('#b-decora').onclick = () => { decorant = true; seleccionat = null; pintaDecora(); };
$('#b-so').onclick = () => { soActiu = !soActiu; localStorage.setItem('cuquilleta-so', soActiu ? '1' : '0'); $('#b-so').textContent = soActiu ? '🔊' : '🔈'; if (!soActiu && riu) { riu.src.stop(); riu = null; } else if (soActiu) sonaRiu(); };
$('#b-so').textContent = soActiu ? '🔊' : '🔈';
$('#b-ajuda').onclick = () => panell('Com es juga', el('ul', { class: 'ajuda' },
  el('li', { text: 'Vius en una caseta damunt d’una roca, enmig del riu. Obres la porta i ja hi ha l’aigua.' }),
  el('li', { text: 'Toca un lloc per caminar-hi. Arrossega per girar la vista (o fes servir les fletxes i W A S D).' }),
  el('li', { text: 'Toca l’aigua per pescar des del graó de la porta. A la cuina, cuina el que has pescat.' }),
  el('li', { text: 'Cada dia apareix una mica de pols: toca-la per netejar. «Decora» et deixa moure els mobles.' }),
  el('li', { text: 'El dia i la nit, les estacions i el temps són els de veritat. Sense pressa: si no hi entres uns dies, no es fa malbé res.' }),
  el('li', { text: 'De tant en tant et ve a veure algú del bosc de fantasia en barca. Si li regales un plat, potser et portarà un regal.' })), el('div', { class: 'opcions' }, boto('Som-hi!', tancaPanell)));
$('#panell').addEventListener('click', e => { if (e.target.id === 'panell') tancaPanell(); });
if (!E.benvinguda) { E.benvinguda = true; desa(); $('#b-ajuda').click(); $('#panell h2').textContent = 'Benvingut a Cuquilleta'; }
document.addEventListener('visibilitychange', () => { if (riu) riu.g.gain.value = document.hidden ? 0 : 0.28; });
requestAnimationFrame(bucle);
// per a les proves
window.__cuquilleta = { E, mon, toca: (x, z, f) => camina(V(x, 0, z), f), pesca, cuina, parla, neteja, comprovaVisita, jo, desa, camera: () => camera, vista: (y, p, d) => { yaw = y; pitch = p; dist = d; },
  hora: h => { horaForcada = h; actualitzaCel(); }, temps: t => { tempsForcat = t; aplicaEstacio(); actualitzaCel(); }, forcaVisita: q => { forcada = { qui: q, hora: 0 }; E.visita = null; if (barca) scene.remove(barca); visitant = barca = viatge = null; comprovaVisita(); }, salta: () => { properSalt = 0; } };
