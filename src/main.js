// Cuquilleta · un joc tranquil en una illeta del riu. Cuides la caseta, l'hort, peixes i reps visites.
import * as THREE from 'three';
import { creaMon, creaMoble, creaPersonatge, ILLA_R, CASA } from './mon.js';
import { LLAVORS, PEIXOS, RECEPTES, MOBLES, PERSONATGES } from './dades.js';

const $ = s => document.querySelector(s);
const el = (t, a = {}, ...f) => { const e = document.createElement(t); for (const [k, v] of Object.entries(a)) { if (v == null || v === false) continue; if (k === 'text') e.textContent = v; else if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else e.setAttribute(k, v === true ? '' : v); } f.flat().forEach(x => x != null && e.append(x)); return e; };
const avui = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const diesEntre = (a, b) => Math.round((new Date(b + 'T12:00') - new Date(a + 'T12:00')) / 864e5);
const hash = s => { let h = 2166136261; for (const c of s) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return (h >>> 0) / 4294967296; };
const tria = (ll, r) => ll[Math.floor(r * ll.length) % ll.length];

/* ================= estat i desat ================= */
const CLAU = 'cuquilleta-v1';
const NOU = () => ({
  dia: avui(), parceles: [null, null, null, null], inv: { peix: {}, verdura: {}, plats: {} },
  mobles: [{ id: 'llit', x: 0, z: 0, r: 0 }, { id: 'cuina', x: 3, z: 0, r: 0 }, { id: 'taula', x: 2, z: 2, r: 0 }, { id: 'cadira', x: 1, z: 2, r: 0 }, { id: 'catifa', x: 0, z: 2, r: 0 }, { id: 'prestatge', x: 2, z: 0, r: 0 }, { id: 'planta', x: 3, z: 3, r: 0 }],
  magatzem: [], embrutat: [], fets: {}, visita: null, regals: [], benvinguda: false,
});
let E; try { E = Object.assign(NOU(), JSON.parse(localStorage.getItem(CLAU)) || {}); } catch (e) { E = NOU(); }
const desa = () => { try { localStorage.setItem(CLAU, JSON.stringify(E)); } catch (e) {} };

/* ================= escena ================= */
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(2, devicePixelRatio)); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
$('#joc').append(renderer.domElement);
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 300);
const hemi = new THREE.HemisphereLight(0xffffff, 0x6b8f5a, 0.9); scene.add(hemi);
const sol = new THREE.DirectionalLight(0xffffff, 1.6); sol.castShadow = true; sol.shadow.mapSize.set(1024, 1024);
sol.shadow.bias = -0.0006; sol.shadow.normalBias = 0.03;
Object.assign(sol.shadow.camera, { left: -12, right: 12, top: 12, bottom: -12, near: 1, far: 60 }); scene.add(sol, sol.target);
const llumCasa = new THREE.PointLight(0xffc46b, 0, 7, 1.6); llumCasa.position.set(CASA.x, 2.2, CASA.z); scene.add(llumCasa);
const mon = creaMon(scene);
scene.fog = new THREE.Fog(0xbfe3f2, 40, 110);

// estrelles
const estrelles = (() => { const g = new THREE.BufferGeometry(), p = []; for (let i = 0; i < 400; i++) { const a = Math.random() * Math.PI * 2, b = Math.random() * 0.45 + 0.08; p.push(Math.cos(a) * Math.cos(b) * 140, Math.sin(b) * 140, Math.sin(a) * Math.cos(b) * 140); } g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); const m = new THREE.Points(g, new THREE.PointsMaterial({ color: 0xffffff, size: 0.9, transparent: true, opacity: 0, fog: false })); scene.add(m); return m; })();
// pluja o neu
const precip = (() => { const n = 900, g = new THREE.BufferGeometry(), p = new Float32Array(n * 3); for (let i = 0; i < n; i++) { p[i * 3] = (Math.random() - .5) * 30; p[i * 3 + 1] = Math.random() * 14; p[i * 3 + 2] = (Math.random() - .5) * 30; } g.setAttribute('position', new THREE.BufferAttribute(p, 3)); const m = new THREE.Points(g, new THREE.PointsMaterial({ color: 0xcfe6ff, size: 0.08, transparent: true, opacity: 0.8 })); m.visible = false; scene.add(m); return m; })();

// personatge
const jo = creaPersonatge({ tipus: 'jo' }); jo.position.set(CASA.x, 0.68, CASA.z + 3.6); scene.add(jo);
let desti = [], parat = true, accioPendent = null;

/* ================= temps: dia i nit reals, estacions i temps ================= */
const ESTACIO = m => m === 11 || m <= 1 ? 'hivern' : m <= 4 ? 'primavera' : m <= 7 ? 'estiu' : 'tardor';
const NOM_ESTACIO = { hivern: 'Hivern', primavera: 'Primavera', estiu: 'Estiu', tardor: 'Tardor' };
function tempsDelDia(d = avui()) {
  const r = hash('temps' + d), e = ESTACIO(new Date(d + 'T12:00').getMonth());
  const opcions = { hivern: ['sol', 'sol', 'nuvol', 'nuvol', 'neu', 'boira', 'pluja'], primavera: ['sol', 'sol', 'sol', 'nuvol', 'pluja', 'pluja'], estiu: ['sol', 'sol', 'sol', 'sol', 'nuvol', 'pluja'], tardor: ['sol', 'nuvol', 'nuvol', 'pluja', 'pluja', 'boira'] }[e];
  return tria(opcions, r);
}
const NOM_TEMPS = { sol: '☀️ Fa sol', nuvol: '☁️ Ennuvolat', pluja: '🌧️ Plou', neu: '❄️ Neva', boira: '🌫️ Boira' };
const COLORS_HERBA = { hivern: 0xa9c79a, primavera: 0x8ccf62, estiu: 0x9cc75a, tardor: 0xb8b45a };
const COLORS_FULLA = { hivern: 0x5d7f5a, primavera: 0x5fbf56, estiu: 0x4f9a4a, tardor: 0xd9822b };
let estacio, temps;
function aplicaEstacio() {
  estacio = ESTACIO(new Date().getMonth()); temps = tempsDelDia();
  mon.estacionals.forEach(({ mesh, tipus }) => { if (tipus === 'herba') mesh.material.color.setHex(temps === 'neu' || (estacio === 'hivern' && hash('n' + avui()) < .3) ? 0xeef3f6 : COLORS_HERBA[estacio]); if (tipus === 'flor') mesh.visible = estacio !== 'hivern'; });
  mon.fulles.forEach((f, i) => f.material.color.setHex(estacio === 'tardor' && i % 3 === 0 ? 0xe5b93a : COLORS_FULLA[estacio]));
  mon.neu.forEach(n => { n.visible = estacio === 'hivern' && (temps === 'neu' || hash('n' + avui()) < .5); });
  precip.visible = temps === 'pluja' || temps === 'neu';
  precip.material.color.setHex(temps === 'neu' ? 0xffffff : 0xcfe6ff); precip.material.size = temps === 'neu' ? 0.14 : 0.07;
  scene.fog.far = temps === 'boira' ? 45 : 110; scene.fog.near = temps === 'boira' ? 8 : 40;
}
const CEL = [[0, 0x0b1630], [5, 0x1a2a55], [6.5, 0xf2a37a], [8, 0x9fd3f0], [17.5, 0xa8d8f0], [19.5, 0xf08a6a], [21, 0x22305e], [24, 0x0b1630]];
function colorCel(h) { for (let i = 0; i < CEL.length - 1; i++) if (h >= CEL[i][0] && h <= CEL[i + 1][0]) { const t = (h - CEL[i][0]) / (CEL[i + 1][0] - CEL[i][0]); return new THREE.Color(CEL[i][1]).lerp(new THREE.Color(CEL[i + 1][1]), t); } return new THREE.Color(CEL[0][1]); }
function actualitzaCel() {
  const d = new Date(), h = d.getHours() + d.getMinutes() / 60;
  const dia = Math.max(0, Math.sin((h - 6) / 12 * Math.PI)); // 0 de nit, 1 a migdia
  const c = colorCel(h); if (temps === 'nuvol' || temps === 'pluja' || temps === 'boira' || temps === 'neu') c.lerp(new THREE.Color(0x9aa6b2), 0.45 * dia + 0.1);
  scene.background = c; scene.fog.color = c;
  const ang = (h - 6) / 12 * Math.PI; sol.position.set(Math.cos(ang) * 20, Math.max(2, Math.sin(ang) * 22), 8); sol.target.position.set(0, 0, 0);
  sol.intensity = (temps === 'sol' ? 1.7 : 0.8) * dia + 0.05; sol.color.setHex(h < 8 || h > 17.5 ? 0xffc39a : 0xffffff);
  hemi.intensity = 0.25 + dia * 0.75;
  const nit = dia < 0.15; estrelles.material.opacity = nit && temps !== 'nuvol' && temps !== 'pluja' ? 1 - dia * 6 : 0;
  mon.finestres.forEach(v => { v.emissiveIntensity = nit || h > 18.5 ? 0.9 : 0; }); llumCasa.intensity = nit || h > 18.5 ? 4 : (dinsCasa() ? 1.5 : 0);
  return { h, nit };
}

/* ================= càmera ================= */
let yaw = 0.6, dist = 13, pitch = 0.75;
const camPos = new THREE.Vector3();
function mouCamera(dt) {
  const t = jo.position.clone(); t.y += 0.8;
  const d = dinsCasa() ? Math.min(dist, 9) : dist;
  camPos.set(t.x + Math.sin(yaw) * Math.cos(pitch) * d, t.y + Math.sin(pitch) * d, t.z + Math.cos(yaw) * Math.cos(pitch) * d);
  camera.position.lerp(camPos, Math.min(1, dt * 4)); camera.lookAt(t);
}
function mida() { const w = innerWidth, h = innerHeight; renderer.setSize(w, h); camera.aspect = w / h; camera.updateProjectionMatrix(); dist = w < h ? 15 : 12; }
addEventListener('resize', mida); mida();

/* ================= la casa: parets, mobles, pols ================= */
const dinsCasa = (p = jo.position) => Math.abs(p.x - CASA.x) < CASA.w / 2 && Math.abs(p.z - CASA.z) < CASA.d / 2;
const casella = (x, z) => new THREE.Vector3(CASA.x - CASA.w / 2 + x + 0.5, 0.8, CASA.z - CASA.d / 2 + z + 0.5);
let mobleMesh = [];
function midaMoble(m) { const d = MOBLES[m.id]; return m.r % 2 ? [d.d, d.w] : [d.w, d.d]; }
function ocupada(x, z, excepte) { return E.mobles.some(m => { if (m === excepte || MOBLES[m.id].terra || MOBLES[m.id].paret) return false; const [w, d] = midaMoble(m); return x >= m.x && x < m.x + w && z >= m.z && z < m.z + d; }); }
function pintaMobles() {
  mobleMesh.forEach(m => scene.remove(m)); mobleMesh = [];
  E.mobles.forEach(m => {
    const def = MOBLES[m.id], g = creaMoble(m.id, def), [w, d] = midaMoble(m);
    g.position.copy(casella(m.x + (w - 1) / 2, m.z + (d - 1) / 2)); g.position.y = 0.8; g.rotation.y = -m.r * Math.PI / 2;
    g.traverse(o => { if (o.isMesh) o.userData = { accio: 'moble', moble: m }; }); scene.add(g); mobleMesh.push(g);
    if (seleccionat === m) { const marc = new THREE.Mesh(new THREE.BoxGeometry(w, 0.04, d), new THREE.MeshBasicMaterial({ color: 0xffc46b, transparent: true, opacity: 0.6 })); marc.position.set(g.position.x, 0.83, g.position.z); scene.add(marc); mobleMesh.push(marc); }
  });
}
let brutMesh = [];
function pintaBrutícia() {
  brutMesh.forEach(m => scene.remove(m)); brutMesh = [];
  E.embrutat.forEach((b, i) => {
    let m;
    if (b.tipus === 'pols') { m = new THREE.Mesh(new THREE.CircleGeometry(0.32, 7), new THREE.MeshStandardMaterial({ color: 0x9c8a74, transparent: true, opacity: 0.7, flatShading: true })); m.rotation.x = -Math.PI / 2; m.position.copy(casella(b.x, b.z)); m.position.y = 0.825; }
    else { m = new THREE.Group(); [[0xe5483b, 0], [0x4aa3c7, .12], [0xf6d743, .24]].forEach(([c, y], k) => { const l = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.08, 0.22), new THREE.MeshStandardMaterial({ color: c, flatShading: true })); l.position.set(k * .05, y * .5 + 0.04, 0); l.rotation.y = k; m.add(l); }); m.position.copy(casella(b.x, b.z)); m.position.y = 0.82; }
    m.traverse(o => { o.userData = { accio: 'brut', i }; }); if (m.isMesh) m.userData = { accio: 'brut', i };
    scene.add(m); brutMesh.push(m);
  });
}
function embruta(dies) {
  // cada dia que passa apareix una mica de pols i alguna cosa fora de lloc (com a molt 6)
  for (let k = 0; k < Math.min(dies * 2, 6 - E.embrutat.length); k++) {
    for (let prova = 0; prova < 20; prova++) { const x = Math.floor(Math.random() * 4), z = Math.floor(Math.random() * 4); if (ocupada(x, z) || E.embrutat.some(b => b.x === x && b.z === z)) continue; E.embrutat.push({ tipus: Math.random() < .6 ? 'pols' : 'coses', x, z }); break; }
  }
}
function actualitzaParets() {
  const dins = dinsCasa();
  mon.sostre.forEach(s => { s.visible = !dins && !(s.geometry.type === 'ConeGeometry' && s.material.color.getHex() === 0xffffff && !(estacio === 'hivern' && (temps === 'neu' || hash('n' + avui()) < .5))); });
  // de dins, s'amaguen les parets que tapen la vista segons cap on mira la càmera
  const mostra = (ll, v) => ll.forEach(p => { p.visible = v; });
  mostra(mon.parets.davant, !dins || Math.cos(yaw) < 0.3); mostra(mon.parets.dreta, !dins || Math.sin(yaw) < 0.3);
  mostra(mon.parets.darrere, !dins || Math.cos(yaw) > -0.3); mostra(mon.parets.esquerra, !dins || Math.sin(yaw) > -0.3);
}

/* ================= l'hort ================= */
function pintaHort() {
  mon.parceles.forEach((p, i) => {
    p.planta.clear(); const s = E.parceles[i];
    p.terra.material.color.setHex(s && s.regat === avui() ? 0x3f2817 : 0x5b3b25);
    if (!s) return;
    const ll = LLAVORS[s.llavor], prop = Math.min(1, s.dies / ll.dies), m = (c) => new THREE.MeshStandardMaterial({ color: c, flatShading: true });
    for (let k = 0; k < 4; k++) {
      const x = (k % 2 - .5) * 0.5, z = (Math.floor(k / 2) - .5) * 0.5;
      const fulla = new THREE.Mesh(new THREE.ConeGeometry(0.08 + prop * 0.1, 0.12 + prop * 0.3, 5), m(0x5fbf56)); fulla.position.set(x, 0.06 + prop * 0.15, z); fulla.castShadow = true; p.planta.add(fulla);
      if (prop >= 1) { const fruit = new THREE.Mesh(s.llavor === 'pastanaga' ? new THREE.ConeGeometry(0.07, 0.2, 5) : new THREE.IcosahedronGeometry(s.llavor === 'carbassa' ? 0.16 : 0.09, 0), m(ll.color)); fruit.position.set(x + 0.08, s.llavor === 'pastanaga' ? 0.05 : 0.12, z); if (s.llavor === 'pastanaga') fruit.rotation.x = Math.PI; fruit.castShadow = true; p.planta.add(fruit); }
    }
  });
}
function passaDies() {
  // el temps passa de veritat: les plantes creixen els dies que les has regat (o ha plogut). Res no es mor.
  const ara = avui(), n = diesEntre(E.dia, ara);
  if (n <= 0) return;
  for (let k = 0; k < n; k++) {
    const d = new Date(E.dia + 'T12:00'); d.setDate(d.getDate() + k); const dk = avui(d);
    const plou = tempsDelDia(dk) === 'pluja';
    E.parceles.forEach(s => { if (s && (s.regat === dk || plou)) s.dies++; });
  }
  embruta(n); E.dia = ara; E.fets = {}; E.visita = null; desa();
}

/* ================= interfície ================= */
const toast = (t, ms = 2600) => { const e = $('#toast'); e.textContent = t; e.classList.add('v'); clearTimeout(toast.t); toast.t = setTimeout(() => e.classList.remove('v'), ms); };
function panell(titol, ...fills) {
  const p = $('#panell'); p.innerHTML = ''; p.hidden = false;
  p.append(el('div', { class: 'caixa', role: 'dialog', 'aria-label': titol }, el('div', { class: 'cap' }, el('h2', { text: titol }), el('button', { class: 'tanca', 'aria-label': 'Tanca', text: '✕', onclick: tancaPanell })), ...fills));
  setTimeout(() => { const b = p.querySelector('.caixa button:not(.tanca), .caixa input'); if (b) b.focus(); }, 30);
}
const tancaPanell = () => { $('#panell').hidden = true; };
const boto = (t, f, cls) => el('button', { class: 'boto' + (cls ? ' ' + cls : ''), text: t, onclick: f });
const fet = clau => { if (!E.fets[clau]) { E.fets[clau] = true; desa(); pintaHud(); } };
function pintaHud() {
  const d = new Date();
  $('#hora').textContent = d.toLocaleTimeString('ca', { hour: '2-digit', minute: '2-digit' });
  $('#dia').textContent = `${NOM_ESTACIO[estacio]} · ${NOM_TEMPS[temps]}`;
  const ll = $('#tasques'); ll.innerHTML = '';
  [['neteja', 'Endreça la caseta', !E.embrutat.length], ['rega', 'Rega l’hort', E.fets.rega || (temps === 'pluja' && E.parceles.some(Boolean))], ['pesca', 'Pesca alguna cosa', E.fets.pesca], ['cuina', 'Cuina un plat', E.fets.cuina]].forEach(([k, t, ok]) => ll.append(el('li', { class: ok ? 'fet' : '' }, (ok ? '✓ ' : '○ ') + t)));
}
function comptar(cat) { return Object.values(E.inv[cat]).reduce((a, b) => a + b, 0); }
function obreMotxilla() {
  const sec = (t, cat, nom) => { const it = Object.entries(E.inv[cat]).filter(([, n]) => n > 0); return el('section', {}, el('h3', { text: t }), it.length ? el('ul', { class: 'inv' }, ...it.map(([k, n]) => el('li', {}, el('span', { text: nom(k) }), el('b', { text: '×' + n })))) : el('p', { class: 'mut', text: 'Res de moment.' })); };
  panell('La motxilla', sec('Peixos', 'peix', k => { const p = PEIXOS.find(x => x.id === k); return p ? `${p.icona} ${p.nom}` : k; }), sec('De l’hort', 'verdura', k => `${LLAVORS[k].icona} ${LLAVORS[k].nom}`), sec('Plats cuinats', 'plats', k => { const r = RECEPTES.find(x => x.id === k); return `${r.icona} ${r.nom}`; }),
    E.magatzem.length ? el('section', {}, el('h3', { text: 'Mobles guardats' }), el('p', { class: 'mut', text: E.magatzem.map(id => MOBLES[id].nom).join(', ') + '. Entra a la caseta i toca «Decora» per posar-los.' })) : null);
}

/* ================= accions ================= */
function hort(i) {
  const s = E.parceles[i];
  if (!s) return panell('Què hi vols plantar?', el('div', { class: 'opcions' }, ...Object.entries(LLAVORS).map(([k, ll]) => boto(`${ll.icona} ${ll.nom} · ${ll.dies} dies regant`, () => { E.parceles[i] = { llavor: k, dies: 0, regat: temps === 'pluja' ? avui() : null }; desa(); pintaHort(); tancaPanell(); toast(`Has plantat ${ll.nom.toLowerCase()}.${temps === 'pluja' ? ' Avui ja la rega la pluja.' : ' No t’oblidis de regar-la!'}`); }))));
  const ll = LLAVORS[s.llavor];
  if (s.dies >= ll.dies) { E.inv.verdura[s.llavor] = (E.inv.verdura[s.llavor] || 0) + 2; E.parceles[i] = null; desa(); pintaHort(); so(880, .08); toast(`Has collit 2 ${ll.icona} ${ll.nom.toLowerCase()}!`); return; }
  if (s.regat === avui()) return toast(`${ll.icona} ${ll.nom}: avui ja està regada. Li falten ${ll.dies - s.dies} dies.`);
  s.regat = avui(); desa(); pintaHort(); fet('rega'); so(520, .12, 'sine'); toast(`Has regat ${ll.nom.toLowerCase()}. Demà creixerà una mica.`);
}
let pescant = null;
function pesca() {
  if (pescant) return;
  const { nit } = actualitzaCel();
  mon.suro.visible = true; mon.suro.position.set(mon.puntPesca.x + Math.sin(yaw + 3) * 1.6, -0.1, mon.puntPesca.z + Math.cos(yaw + 3) * 1.6);
  const espera = 2000 + Math.random() * 4500;
  pescant = { picat: false };
  panell('Pescant…', el('p', { id: 'pesca-text', text: 'Espera que piqui… Quan el suro s’enfonsi, estira!' }), el('div', { class: 'opcions' }, boto('Estira!', estira), boto('Deixa-ho', () => { acabaPesca(); tancaPanell(); }, 'sec')));
  pescant.t = setTimeout(() => { if (!pescant) return; pescant.picat = true; pescant.quan = performance.now(); so(300, .15, 'square'); vibra(80); const t = $('#pesca-text'); if (t) t.textContent = 'Ha picat! Estira ara!'; pescant.t2 = setTimeout(() => { if (pescant && pescant.picat) { pescant.picat = false; const t2 = $('#pesca-text'); if (t2) t2.textContent = 'S’ha escapat… Espera que torni a picar.'; pescant.t = setTimeout(() => { if (pescant) { pescant.picat = true; pescant.quan = performance.now(); const t3 = $('#pesca-text'); if (t3) t3.textContent = 'Ha picat! Estira ara!'; } }, 2500 + Math.random() * 3000); } }, 1300); }, espera);
  function estira() {
    if (!pescant) return;
    if (!pescant.picat) return toast('Encara no ha picat res. Paciència!');
    const possibles = PEIXOS.filter(p => p.quan(estacio, nit)), total = possibles.reduce((a, p) => a + p.pes, 0); let r = Math.random() * total, peix = possibles[0];
    for (const p of possibles) { r -= p.pes; if (r <= 0) { peix = p; break; } }
    acabaPesca();
    if (peix.brossa) { toast(`${peix.icona} Has pescat ${peix.nom.toLowerCase()}. La llences a la brossa: el riu queda més net!`); }
    else { E.inv.peix[peix.id] = (E.inv.peix[peix.id] || 0) + 1; desa(); so(1100, .1); toast(`${peix.icona} Has pescat: ${peix.nom}!`); }
    fet('pesca'); tancaPanell();
  }
}
function acabaPesca() { if (pescant) { clearTimeout(pescant.t); clearTimeout(pescant.t2); } pescant = null; mon.suro.visible = false; }
function cuina() {
  const teniu = k => k === 'peix' ? comptar('peix') : (E.inv.verdura[k] || 0);
  const nom = k => k === 'peix' ? 'peix' : LLAVORS[k].nom.toLowerCase();
  panell('La cuina', el('p', { class: 'mut', text: 'Cuina amb el que has pescat i collit. Pots menjar-te els plats o regalar-los a qui et visiti.' }),
    el('div', { class: 'opcions' }, ...RECEPTES.map(r => { const pot = Object.entries(r.cal).every(([k, n]) => teniu(k) >= n); return el('button', { class: 'boto', disabled: !pot, onclick: () => { Object.entries(r.cal).forEach(([k, n]) => { for (let j = 0; j < n; j++) { if (k === 'peix') { const p = Object.keys(E.inv.peix).find(x => E.inv.peix[x] > 0); E.inv.peix[p]--; } else E.inv.verdura[k]--; } }); E.inv.plats[r.id] = (E.inv.plats[r.id] || 0) + 1; desa(); fet('cuina'); so(660, .1); toast(`${r.icona} Has cuinat ${r.nom.toLowerCase()}!`); cuina(); } }, `${r.icona} ${r.nom}`, el('small', { text: Object.entries(r.cal).map(([k, n]) => `${n} ${nom(k)}`).join(' + ') })); })),
    comptar('plats') ? el('div', { class: 'opcions' }, boto('Menja’t un plat', () => { const k = Object.keys(E.inv.plats).find(x => E.inv.plats[x] > 0); const r = RECEPTES.find(x => x.id === k); E.inv.plats[k]--; desa(); tancaPanell(); toast(`Mmm… ${r.nom.toLowerCase()}. Quin gust de casa!`); }, 'sec')) : null);
}
function neteja(i) {
  const b = E.embrutat[i]; if (!b) return;
  E.embrutat.splice(i, 1); desa(); pintaBrutícia(); so(b.tipus === 'pols' ? 1300 : 700, .06, 'triangle'); pintaHud();
  toast(b.tipus === 'pols' ? (E.embrutat.length ? 'Pols fora! ✨' : 'La caseta queda neta com una patena! ✨') : (E.embrutat.length ? 'Ho has desat al prestatge.' : 'Tot endreçat. Quina pau! ✨'));
}
function moble(m) {
  if (decorant) { seleccionat = seleccionat === m ? null : m; pintaMobles(); pintaDecora(); return; }
  const def = MOBLES[m.id];
  if (def.cuina) return cuina();
  if (m.id === 'llit') return toast(new Date().getHours() >= 21 || new Date().getHours() < 7 ? 'Et fiques al llit una estona. Se sent el riu… zzz.' : 'Fas una becaina curta. Quin descans!');
  if (m.id === 'radio') return toast('🎵 La ràdio fa sonar una cançó tranquil·la.');
  if (m.id === 'peixera') return toast('🐠 El peix de la peixera et mira amb curiositat.');
  if (m.id === 'prestatge') return toast('Els teus llibres, ben ordenats.');
  toast(`${def.nom}. Toca «Decora» per moure’l.`);
}

/* ================= decorar ================= */
let decorant = false, seleccionat = null;
function pintaDecora() {
  const d = $('#decora'); d.hidden = !decorant; if (!decorant) return; d.innerHTML = '';
  d.append(el('p', { text: seleccionat ? `${MOBLES[seleccionat.id].nom}: toca on el vols posar.` : 'Toca un moble per moure’l, o posa’n un de guardat.' }));
  const fila = el('div', { class: 'opcions fila' });
  if (seleccionat) fila.append(boto('↻ Gira', () => { seleccionat.r = (seleccionat.r + 1) % 4; if (!cap(seleccionat, seleccionat.x, seleccionat.z)) { seleccionat.r = (seleccionat.r + 3) % 4; return toast('Aquí no hi cap girat.'); } desa(); pintaMobles(); }), boto('Guarda’l', () => { E.magatzem.push(seleccionat.id); E.mobles = E.mobles.filter(x => x !== seleccionat); seleccionat = null; desa(); pintaMobles(); pintaDecora(); }, 'sec'));
  E.magatzem.forEach((id, k) => fila.append(boto('+ ' + MOBLES[id].nom, () => { const m = { id, x: 0, z: 0, r: 0 }; for (let z = 0; z < 4; z++) for (let x = 0; x < 4; x++) if (!m.posat && cap(m, x, z)) { m.x = x; m.z = z; m.posat = true; } if (!m.posat) return toast('No hi ha lloc. Guarda alguna cosa primer.'); delete m.posat; E.magatzem.splice(k, 1); E.mobles.push(m); seleccionat = m; desa(); pintaMobles(); pintaDecora(); }, 'sec')));
  fila.append(boto('Fet', () => { decorant = false; seleccionat = null; pintaMobles(); pintaDecora(); $('#b-decora').hidden = !dinsCasa(); }));
  d.append(fila);
}
function cap(m, x, z) { const [w, d] = midaMoble(m); if (x < 0 || z < 0 || x + w > 4 || z + d > 4) return false; const def = MOBLES[m.id]; if (def.terra || def.paret) return true; for (let i = 0; i < w; i++) for (let j = 0; j < d; j++) if (ocupada(x + i, z + j, m)) return false; return true; }
function mouSeleccionat(p) {
  const x = Math.floor(p.x - (CASA.x - CASA.w / 2)), z = Math.floor(p.z - (CASA.z - CASA.d / 2));
  if (!cap(seleccionat, x, z)) return toast('Aquí no hi cap.');
  seleccionat.x = x; seleccionat.z = z; desa(); so(500, .05); pintaMobles();
}

/* ================= visites ================= */
let visitant = null, barca = null;
let forcada = null;
function visitaDAvui() {
  if (forcada) return forcada;
  const d = avui(), r = hash('visita' + d); if (r > 0.75) return null; // 3 de cada 4 dies ve algú
  const qui = tria(Object.keys(PERSONATGES), hash('qui' + d)), hora = 9 + Math.floor(hash('hora' + d) * 9);
  return { qui, hora };
}
function comprovaVisita() {
  const v = visitaDAvui(), h = new Date().getHours();
  if (!v || h < v.hora || h >= 22 || (E.visita && E.visita.adeu)) { if (visitant && !(v && h >= v.hora && h < 22 && !(E.visita && E.visita.adeu))) treuVisita(); return; }
  if (visitant) return;
  const p = PERSONATGES[v.qui]; visitant = creaPersonatge(p); visitant.userData.qui = v.qui;
  visitant.traverse(o => { if (o.isMesh) o.userData = { accio: 'visita' }; });
  const lloc = mon.puntPesca.clone().lerp(new THREE.Vector3(0, 0, 0), 0.35); visitant.position.set(lloc.x, 0.68, lloc.z); scene.add(visitant);
  barca = new THREE.Group(); const fusta = new THREE.MeshStandardMaterial({ color: 0xa0522d, flatShading: true });
  const casc = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.35, 0.8), fusta); casc.position.y = 0.0; barca.add(casc);
  const rem = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 1.5), fusta); rem.position.set(0.2, 0.3, 0); rem.rotation.x = 0.4; barca.add(rem);
  barca.position.set(mon.puntBarca.x, -0.05, mon.puntBarca.z); barca.rotation.y = mon.moll.rotation.y; scene.add(barca);
  if (!E.visita || E.visita.qui !== v.qui) { E.visita = { qui: v.qui }; desa(); toast(`⛵ ${p.nom} ha vingut a veure’t en barca!`, 3500); so(700, .1); setTimeout(() => so(900, .1), 150); }
}
function treuVisita() { if (visitant) scene.remove(visitant); if (barca) scene.remove(barca); visitant = barca = null; }
function parla() {
  if (!visitant) return; const q = visitant.userData.qui, p = PERSONATGES[q];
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
        panell(p.nom, el('p', { class: 'frase', text: `Li regales ${r.icona} ${r.nom.toLowerCase()}.` }), el('p', { class: 'frase', text: '«' + p.gracies + '»' }),
          regal ? el('p', { text: `🎁 Et regala: ${MOBLES[regal].nom}! Entra a la caseta i toca «Decora» per posar-lo.` }) : el('p', { text: 'Ja tens tots els regals que et podien fer. Quina caseta més completa!' }), el('div', { class: 'opcions' }, boto('D’acord', tancaPanell)));
      }) : null,
      boto('Parla una mica més', parla, 'sec'),
      boto('Adéu!', () => { panell(p.nom, el('p', { class: 'frase', text: '«' + p.adeu + '»' }), el('div', { class: 'opcions' }, boto('Adéu', tancaPanell))); E.visita.adeu = true; desa(); setTimeout(treuVisita, 1500); }, 'sec')));
}

/* ================= so ================= */
let ctxAudio = null, soActiu = localStorage.getItem('cuquilleta-so') !== '0', riu = null;
function audio() { if (!ctxAudio) try { ctxAudio = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) {} if (ctxAudio && ctxAudio.state === 'suspended') ctxAudio.resume(); return ctxAudio; }
function so(f, d = .1, tipus = 'sine') { if (!soActiu) return; const c = audio(); if (!c) return; const o = c.createOscillator(), g = c.createGain(); o.type = tipus; o.frequency.value = f; g.gain.setValueAtTime(0.06, c.currentTime); g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + d * 3); o.connect(g).connect(c.destination); o.start(); o.stop(c.currentTime + d * 3); }
function sonaRiu() {
  if (!soActiu || riu) return; const c = audio(); if (!c) return;
  const n = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), dd = n.getChannelData(0); let ult = 0; for (let i = 0; i < dd.length; i++) { ult = (ult + 0.02 * (Math.random() * 2 - 1)) / 1.02; dd[i] = ult * 3; }
  const src = c.createBufferSource(); src.buffer = n; src.loop = true; const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 600; const g = c.createGain(); g.gain.value = 0.25;
  src.connect(f).connect(g).connect(c.destination); src.start(); riu = { src, g };
}
function ocells() { if (!soActiu) return; const { h } = actualitzaCel(); if (h < 7 || h > 20 || temps === 'pluja') return; const b = 2200 + Math.random() * 1200; [0, .12, .24].forEach(t => setTimeout(() => so(b + Math.random() * 400, .05), t * 1000)); }
const vibra = ms => { try { navigator.vibrate && navigator.vibrate(ms); } catch (e) {} };

/* ================= tocar i moure's ================= */
const ray = new THREE.Raycaster(), punter = new THREE.Vector2();
let arrossega = null;
renderer.domElement.addEventListener('pointerdown', e => { arrossega = { x: e.clientX, y: e.clientY, yaw, pitch, mogut: false }; if (!riu) sonaRiu(); });
renderer.domElement.addEventListener('pointermove', e => { if (!arrossega) return; const dx = e.clientX - arrossega.x, dy = e.clientY - arrossega.y; if (Math.hypot(dx, dy) > 8) arrossega.mogut = true; if (arrossega.mogut) { yaw = arrossega.yaw - dx * 0.008; pitch = Math.max(0.35, Math.min(1.25, arrossega.pitch + dy * 0.005)); } });
renderer.domElement.addEventListener('pointerup', e => { const a = arrossega; arrossega = null; if (!a || a.mogut) return; toca(e); });
renderer.domElement.addEventListener('wheel', e => { dist = Math.max(6, Math.min(22, dist + e.deltaY * 0.01)); }, { passive: true });
function toca(e) {
  const r = renderer.domElement.getBoundingClientRect(); punter.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
  ray.setFromCamera(punter, camera);
  const objectius = [...mobleMesh, ...brutMesh, ...mon.parceles.map(p => p.terra), mon.moll, ...(visitant ? [visitant] : [])];
  const hit = ray.intersectObjects(objectius, true).find(h => h.object.visible);
  const terra = ray.intersectObjects([mon.terra, mon.terraCasa, ...scene.children.filter(o => o.isMesh && o.name === 'terra')], true)[0];
  if (decorant) { if (hit && hit.object.userData.accio === 'moble') return moble(hit.object.userData.moble); if (seleccionat && terra && dinsCasa(terra.point)) return mouSeleccionat(terra.point); return; }
  if (hit) {
    const u = hit.object.userData; let lloc = hit.point.clone(), accio = null;
    if (u.accio === 'hort') { lloc = mon.parceles[u.i].mon.clone(); lloc.x -= 0.9; accio = () => hort(u.i); }
    else if (u.accio === 'brut') { accio = () => neteja(u.i); }
    else if (u.accio === 'moble') { accio = () => moble(u.moble); }
    else if (u.accio === 'visita') { lloc = visitant.position.clone(); lloc.x += 0.8; accio = parla; }
    else if (hit.object.parent === mon.moll || hit.object.parent?.parent === mon.moll || isDescendent(hit.object, mon.moll)) { lloc = mon.puntPesca.clone(); accio = pesca; }
    if (accio) return camina(lloc, accio);
  }
  if (terra) camina(terra.point, null);
}
const isDescendent = (o, pare) => { while (o) { if (o === pare) return true; o = o.parent; } return false; };
function camina(p, accio) {
  p = p.clone(); p.y = 0;
  const r = Math.hypot(p.x, p.z), dinsMoll = p.distanceTo(new THREE.Vector3(mon.puntPesca.x, 0, mon.puntPesca.z)) < 2.4;
  if (r > ILLA_R - 0.4 && !dinsMoll) { p.multiplyScalar((ILLA_R - 0.4) / r); }
  // per entrar o sortir de la caseta, cal passar per la porta
  const a = dinsCasa(jo.position), b = dinsCasa(p);
  const porta = mon.porta.clone(), portaDins = porta.clone().setZ(CASA.z + CASA.d / 2 - 0.5);
  desti = a === b ? [p] : a ? [portaDins, porta, p] : [porta, portaDins, p];
  if (!a && !b) { // no travessar la caseta
    const creua = (q) => Math.abs(q.x - CASA.x) < CASA.w / 2 + 0.4 && Math.abs(q.z - CASA.z) < CASA.d / 2 + 0.4;
    const mig = jo.position.clone().lerp(p, 0.5); if (creua(mig)) desti = [new THREE.Vector3(CASA.x + (p.x > CASA.x ? 1 : -1) * (CASA.w / 2 + 1), 0, CASA.z + CASA.d / 2 + 1), p];
  }
  accioPendent = accio; parat = false;
}
// teclat (per a l'ordinador)
const tecles = {};
addEventListener('keydown', e => { if (e.target.closest('input, textarea')) return; tecles[e.key.toLowerCase()] = true; if (e.key === 'Escape') tancaPanell(); });
addEventListener('keyup', e => { tecles[e.key.toLowerCase()] = false; });

/* ================= bucle ================= */
let ultim = performance.now(), ultimSegon = 0;
function bucle(ara) {
  requestAnimationFrame(bucle);
  const dt = Math.min(0.05, (ara - ultim) / 1000); ultim = ara;
  // moviment
  const kx = (tecles.d || tecles.arrowright ? 1 : 0) - (tecles.a || tecles.arrowleft ? 1 : 0), kz = (tecles.s || tecles.arrowdown ? 1 : 0) - (tecles.w || tecles.arrowup ? 1 : 0);
  if (kx || kz) { const v = new THREE.Vector3(kx, 0, kz).applyAxisAngle(new THREE.Vector3(0, 1, 0), yaw).normalize(); const n = jo.position.clone().addScaledVector(v, dt * 2.4); n.y = 0; if (Math.hypot(n.x, n.z) < ILLA_R - 0.4 || n.distanceTo(new THREE.Vector3(mon.puntPesca.x, 0, mon.puntPesca.z)) < 2.4) { const creuaParet = dinsCasa(jo.position) !== dinsCasa(n) && Math.abs(n.x - mon.porta.x) > 0.6; if (!creuaParet) { jo.position.x = n.x; jo.position.z = n.z; jo.rotation.y = Math.atan2(v.x, v.z); } } desti = []; accioPendent = null; }
  if (desti.length) {
    const t = desti[0], d = new THREE.Vector3(t.x - jo.position.x, 0, t.z - jo.position.z), l = d.length();
    if (l < 0.08) { desti.shift(); if (!desti.length) { parat = true; if (accioPendent) { const f = accioPendent; accioPendent = null; f(); } } }
    else { d.normalize(); jo.position.addScaledVector(d, Math.min(l, dt * 2.6)); jo.rotation.y = Math.atan2(d.x, d.z); }
  }
  const caminant = desti.length || kx || kz;
  jo.position.y = (dinsCasa() ? 0.8 : 0.68 + (Math.hypot(jo.position.x, jo.position.z) > ILLA_R - 0.3 ? 0.05 : 0)) + (caminant ? Math.abs(Math.sin(ara / 110)) * 0.06 : 0);
  if (jo.position.distanceTo(new THREE.Vector3(mon.puntPesca.x, jo.position.y, mon.puntPesca.z)) < 2.6 && Math.hypot(jo.position.x, jo.position.z) > ILLA_R - 0.5) jo.position.y = 0.62;
  // aigua amb onades suaus
  const pa = mon.aigua.geometry.attributes.position, b = mon.aiguaBase, tt = ara / 1000;
  for (let i = 0; i < pa.count; i++) pa.array[i * 3 + 1] = Math.sin(b[i * 3] * 0.4 + tt * 1.2) * 0.06 + Math.cos(b[i * 3 + 2] * 0.5 + tt) * 0.05;
  pa.needsUpdate = true;
  if (mon.suro.visible) mon.suro.position.y = -0.08 + (pescant && pescant.picat ? -0.12 : Math.sin(tt * 3) * 0.03);
  if (barca) { barca.position.y = -0.05 + Math.sin(tt * 1.5) * 0.04; barca.rotation.z = Math.sin(tt) * 0.04; }
  if (visitant) { visitant.lookAt(jo.position.x, visitant.position.y, jo.position.z); visitant.position.y = 0.68 + Math.abs(Math.sin(tt * 2)) * 0.03; }
  // pluja o neu
  if (precip.visible) { const pp = precip.geometry.attributes.position; const v = temps === 'neu' ? 1.2 : 9; for (let i = 0; i < pp.count; i++) { pp.array[i * 3 + 1] -= v * dt; if (temps === 'neu') pp.array[i * 3] += Math.sin(tt + i) * dt * 0.3; if (pp.array[i * 3 + 1] < 0) pp.array[i * 3 + 1] = 14; } pp.needsUpdate = true; precip.position.set(jo.position.x, 0, jo.position.z); }
  actualitzaParets();
  $('#b-decora').hidden = !dinsCasa() || decorant;
  mouCamera(dt);
  if (ara - ultimSegon > 1000) { ultimSegon = ara; actualitzaCel(); pintaHud(); if (avui() !== E.dia) { passaDies(); aplicaEstacio(); pintaHort(); pintaBrutícia(); } comprovaVisita(); if (Math.random() < 0.08) ocells(); }
  renderer.render(scene, camera);
}

/* ================= arrencada ================= */
passaDies(); aplicaEstacio(); pintaMobles(); pintaBrutícia(); pintaHort(); actualitzaCel(); pintaHud(); comprovaVisita();
$('#b-motxilla').onclick = obreMotxilla;
$('#b-decora').onclick = () => { decorant = true; seleccionat = null; pintaDecora(); };
$('#b-so').onclick = () => { soActiu = !soActiu; localStorage.setItem('cuquilleta-so', soActiu ? '1' : '0'); $('#b-so').textContent = soActiu ? '🔊' : '🔈'; if (!soActiu && riu) { riu.src.stop(); riu = null; } else if (soActiu) sonaRiu(); };
$('#b-so').textContent = soActiu ? '🔊' : '🔈';
$('#b-ajuda').onclick = () => panell('Com es juga', el('ul', { class: 'ajuda' },
  el('li', { text: 'Toca un lloc per caminar-hi. Arrossega per girar la vista (o fes servir les fletxes i W A S D).' }),
  el('li', { text: 'Toca les coses per fer-les servir: l’hort per plantar, regar i collir; el moll per pescar; la cuina de la caseta per cuinar.' }),
  el('li', { text: 'Cada dia apareix una mica de pols a la caseta: toca-la per netejar. Dins la caseta, «Decora» et deixa moure els mobles.' }),
  el('li', { text: 'El dia i la nit, les estacions i el temps són els de veritat. Sense pressa: si no hi entres uns dies, no es fa malbé res.' }),
  el('li', { text: 'De tant en tant et ve a veure algú del bosc de fantasia. Si li regales un plat, potser et portarà un regal.' })), el('div', { class: 'opcions' }, boto('Som-hi!', tancaPanell)));
$('#panell').addEventListener('click', e => { if (e.target.id === 'panell') tancaPanell(); });
if (!E.benvinguda) { E.benvinguda = true; desa(); $('#b-ajuda').click(); $('#panell h2').textContent = 'Benvingut a Cuquilleta'; }
document.addEventListener('visibilitychange', () => { if (document.hidden && riu) { riu.g.gain.value = 0; } else if (riu) riu.g.gain.value = 0.25; });
requestAnimationFrame(bucle);
window.__cuquilleta = { E, toca: (x, z, f) => camina(new THREE.Vector3(x, 0, z), f), hort, pesca, cuina, parla, neteja, comprovaVisita, jo, desa, forcaVisita: q => { forcada = { qui: q, hora: 0 }; E.visita = null; treuVisita(); comprovaVisita(); } }; // per a les proves
