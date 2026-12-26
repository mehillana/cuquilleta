// Cuquilleta · el món: el riu, l'illeta, la caseta, l'hort, el moll i els personatges, tot en low poly
import * as THREE from 'three';

const mat = (color, extra = {}) => new THREE.MeshStandardMaterial({ color, flatShading: true, roughness: 0.9, metalness: 0, ...extra });
const caixa = (w, h, d, color, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(color)); m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; return m; };
// soroll senzill i repetible per deformar formes
const soroll = (x, z, s = 1) => Math.sin(x * 1.7 * s + 1.3) * Math.cos(z * 1.3 * s + 0.7) * 0.5 + Math.sin(x * 3.1 * s + z * 2.3 * s) * 0.25;

export const ILLA_R = 7.2;
export const CASA = { x: -0.5, z: -1.2, w: 4, d: 4 }; // centre i mida interior (en metres = caselles)

export function creaMon(scene) {
  const mon = { grup: new THREE.Group(), estacionals: [], neu: [], finestres: [], fulles: [], aigua: null, sostre: [], parets: {} };
  scene.add(mon.grup);

  // ---------- el riu ----------
  const aiguaGeo = new THREE.PlaneGeometry(120, 80, 60, 40); aiguaGeo.rotateX(-Math.PI / 2);
  const aigua = new THREE.Mesh(aiguaGeo, mat(0x4aa3c7, { transparent: true, opacity: 0.92, roughness: 0.35 }));
  aigua.receiveShadow = true; aigua.position.y = -0.15; mon.grup.add(aigua); mon.aigua = aigua;
  mon.aiguaBase = Float32Array.from(aiguaGeo.attributes.position.array);
  // les ribes del riu, a banda i banda, amb arbres
  [-1, 1].forEach(costat => {
    const riba = new THREE.Mesh(new THREE.BoxGeometry(140, 1.2, 30, 40, 1, 8), mat(0x7cbf5a)); riba.position.set(0, -0.3, costat * 34); riba.receiveShadow = true;
    const p = riba.geometry.attributes.position; for (let i = 0; i < p.count; i++) if (p.getY(i) > 0) p.setY(i, 0.6 + soroll(p.getX(i) * .2, p.getZ(i) * .2) * 0.8);
    riba.geometry.computeVertexNormals(); mon.grup.add(riba); mon.estacionals.push({ mesh: riba, tipus: 'herba' });
    for (let i = 0; i < 28; i++) { const x = -60 + i * 4.4 + Math.sin(i * 7.3) * 1.5, z = costat * (22 + Math.abs(Math.sin(i * 3.1)) * 8); const a = arbre(0.9 + Math.abs(Math.sin(i)) * 0.8); a.position.set(x, 0.5, z); mon.grup.add(a); }
  });

  // ---------- l'illeta ----------
  const illaGeo = new THREE.CylinderGeometry(ILLA_R, ILLA_R + 1.2, 1.4, 28, 3); const ip = illaGeo.attributes.position;
  for (let i = 0; i < ip.count; i++) { const x = ip.getX(i), z = ip.getZ(i), r = Math.hypot(x, z); if (r > 0.1) { const f = 1 + soroll(x * .3, z * .3) * 0.08; ip.setX(i, x * f); ip.setZ(i, z * f); } if (ip.getY(i) > 0.6 && r < ILLA_R - .5) ip.setY(i, 0.7 + soroll(x * .4, z * .4) * 0.06); }
  illaGeo.computeVertexNormals();
  const illa = new THREE.Mesh(illaGeo, mat(0x8ccf62)); illa.position.y = -0.05; illa.receiveShadow = true; illa.name = 'terra'; mon.grup.add(illa); mon.terra = illa;
  mon.estacionals.push({ mesh: illa, tipus: 'herba' });
  const vora = new THREE.Mesh(new THREE.CylinderGeometry(ILLA_R + 1.25, ILLA_R + 1.7, 0.6, 28), mat(0xd9c08a)); vora.position.y = -0.6; mon.grup.add(vora);
  // la costa: una platgeta de sorra
  const platja = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.6, 0.5, 18, 1, false, 0, Math.PI), mat(0xe8d39a)); platja.position.set(2.4, 0.42, 4.6); platja.rotation.y = -0.4; platja.receiveShadow = true; platja.name = 'terra'; mon.grup.add(platja);
  [[3.6, 5.6], [1.2, 6.2], [4.4, 4.2]].forEach(([x, z], i) => { const pd = new THREE.Mesh(new THREE.DodecahedronGeometry(0.22 + i * .05, 0), mat(0xa9a39a)); pd.position.set(x, 0.62, z); pd.castShadow = true; mon.grup.add(pd); });

  // ---------- la caseta ----------
  const casa = new THREE.Group(); casa.position.set(CASA.x, 0.68, CASA.z); mon.grup.add(casa); mon.casa = casa;
  const terra = caixa(CASA.w, 0.12, CASA.d, 0xc8a27a, 0, 0.06, 0); terra.name = 'terra-casa'; casa.add(terra); mon.terraCasa = terra;
  const h = 2.2, g = 0.18, colorParet = 0xf3e6cf;
  const paret = (w, hh, d, x, y, z) => { const p = caixa(w, hh, d, colorParet, x, y, z); casa.add(p); return p; };
  // paret del darrere i esquerra senceres; davant amb porta; dreta amb finestra
  mon.parets.darrere = [paret(CASA.w + g, h, g, 0, h / 2, -CASA.d / 2)];
  mon.parets.esquerra = [paret(g, h, CASA.d, -CASA.w / 2, h / 2, 0)];
  mon.parets.davant = [paret(1.3, h, g, -1.35, h / 2, CASA.d / 2), paret(1.7, h, g, 1.15, h / 2, CASA.d / 2), paret(1.0, 0.45, g, -0.2, h - 0.22, CASA.d / 2)];
  mon.parets.dreta = [paret(g, h, 1.3, CASA.w / 2, h / 2, -1.35), paret(g, h, 1.3, CASA.w / 2, h / 2, 1.35), paret(g, 0.7, 1.4, CASA.w / 2, 0.35, 0), paret(g, 0.5, 1.4, CASA.w / 2, h - 0.25, 0)];
  // finestres que s'encenen de nit
  const vidre = new THREE.MeshStandardMaterial({ color: 0xbfe3f2, emissive: 0xffc46b, emissiveIntensity: 0, flatShading: true });
  const fin = new THREE.Mesh(new THREE.BoxGeometry(0.05, 1.0, 1.4), vidre); fin.position.set(CASA.w / 2, 1.2, 0); casa.add(fin); mon.finestres.push(vidre); mon.parets.dreta.push(fin);
  const fin2 = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.7, 0.05), vidre); fin2.position.set(1.15, 1.35, CASA.d / 2 + 0.1); casa.add(fin2); mon.parets.davant.push(fin2);
  // teulada
  const teulada = new THREE.Mesh(new THREE.ConeGeometry(3.6, 1.7, 4), mat(0xc45a3c)); teulada.position.y = h + 0.85; teulada.rotation.y = Math.PI / 4; teulada.castShadow = true; casa.add(teulada); mon.sostre.push(teulada);
  const neuTeulada = new THREE.Mesh(new THREE.ConeGeometry(3.3, 0.7, 4), mat(0xffffff)); neuTeulada.position.y = h + 1.35; neuTeulada.rotation.y = Math.PI / 4; casa.add(neuTeulada); mon.neu.push(neuTeulada); mon.sostre.push(neuTeulada);
  const xemeneia = caixa(0.4, 1, 0.4, 0x9a5a44, 0.9, h + 1.2, -0.6); casa.add(xemeneia); mon.sostre.push(xemeneia);
  // porta (oberta) i bústia
  // porta oberta cap a fora, enganxada a la paret
  const porta = caixa(0.08, 1.75, 0.85, 0x8a5a3a, -0.7 + 0.04, 0.9, CASA.d / 2 + 0.47); casa.add(porta); mon.parets.davant.push(porta);
  mon.porta = new THREE.Vector3(CASA.x - 0.2, 0, CASA.z + CASA.d / 2 + 0.9);

  // ---------- l'hort ----------
  mon.parceles = [];
  const hort = new THREE.Group(); hort.position.set(3.6, 0.7, -2.2); mon.grup.add(hort);
  hort.add(caixa(3.2, 0.14, 3.2, 0x8a6a4a, 0, 0.02, 0));
  [[-0.75, -0.75], [0.75, -0.75], [-0.75, 0.75], [0.75, 0.75]].forEach(([x, z], i) => {
    const t = caixa(1.2, 0.22, 1.2, 0x5b3b25, x, 0.12, z); t.userData = { accio: 'hort', i }; hort.add(t);
    const planta = new THREE.Group(); planta.position.set(x, 0.24, z); hort.add(planta);
    mon.parceles.push({ terra: t, planta, mon: new THREE.Vector3(hort.position.x + x, 0, hort.position.z + z) });
  });
  // tanca petita al voltant de l'hort
  for (let k = -4; k <= 4; k++) { [[k * 0.4, -1.7], [k * 0.4, 1.7], [-1.7, k * 0.4], [1.7, k * 0.4]].forEach(([x, z]) => { if (Math.abs(x) === 1.7 && Math.abs(z) < 0.5 && x > 0) return; hort.add(caixa(0.07, 0.45, 0.07, 0xd9c7a0, x, 0.25, z)); }); }
  const regadora = caixa(0.3, 0.3, 0.2, 0x5e9bd1, 1.4, 0.3, 1.9); hort.add(regadora);

  // ---------- el moll per pescar ----------
  const moll = new THREE.Group(); moll.position.set(-4.6, 0.55, 3.6); moll.rotation.y = 0.75; mon.grup.add(moll);
  for (let i = 0; i < 6; i++) { const t = caixa(1.2, 0.1, 0.42, i % 2 ? 0xa77b50 : 0x9a6f45, 0, 0, -i * 0.45 - 0.3); moll.add(t); }
  [[-0.55, -0.4], [0.55, -0.4], [-0.55, -2.5], [0.55, -2.5]].forEach(([x, z]) => moll.add(caixa(0.12, 1.2, 0.12, 0x7a5535, x, -0.4, z)));
  mon.moll = moll; mon.puntPesca = moll.localToWorld(new THREE.Vector3(0, 0, -2.4)); mon.puntPesca.y = 0;
  mon.suro = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 6), mat(0xe5483b)); mon.suro.visible = false; mon.grup.add(mon.suro);
  mon.puntBarca = moll.localToWorld(new THREE.Vector3(1.6, 0, -2.2));

  // ---------- arbres i flors de l'illa ----------
  [[-5, -3.5, 1.2], [-3.8, -5.2, 1], [5.5, 2.2, 0.9], [-5.8, 0.8, 0.8], [1.8, -5.6, 1.1]].forEach(([x, z, s]) => { const a = arbre(s); a.position.set(x, 0.68, z); mon.grup.add(a); });
  for (let i = 0; i < 26; i++) {
    const ang = i * 2.4, r = 2.5 + (i * 0.37) % 4.2, x = Math.cos(ang) * r, z = Math.sin(ang) * r;
    if (Math.abs(x - CASA.x) < 2.8 && Math.abs(z - CASA.z) < 2.8) continue; if (Math.abs(x - 3.6) < 2 && Math.abs(z + 2.2) < 2) continue;
    const f = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.18, 5), mat([0xf6d743, 0xf28fb5, 0xffffff, 0xb59cf0][i % 4])); f.position.set(x, 0.82, z); mon.grup.add(f); mon.estacionals.push({ mesh: f, tipus: 'flor' });
  }
  return mon;

  function arbre(s = 1) {
    const a = new THREE.Group();
    const tronc = new THREE.Mesh(new THREE.CylinderGeometry(0.12 * s, 0.18 * s, 1.1 * s, 6), mat(0x8a5a3a)); tronc.position.y = 0.55 * s; tronc.castShadow = true; a.add(tronc);
    const copa = new THREE.Mesh(new THREE.IcosahedronGeometry(0.75 * s, 0), mat(0x4f9a4a)); copa.position.y = 1.45 * s; copa.castShadow = true; a.add(copa); mon.fulles.push(copa);
    const copa2 = new THREE.Mesh(new THREE.IcosahedronGeometry(0.5 * s, 0), mat(0x5fae56)); copa2.position.set(0.3 * s, 1.9 * s, 0.1 * s); copa2.castShadow = true; a.add(copa2); mon.fulles.push(copa2);
    const neu = new THREE.Mesh(new THREE.IcosahedronGeometry(0.42 * s, 0), mat(0xffffff)); neu.position.set(0.3 * s, 2.15 * s, 0.1 * s); neu.scale.y = 0.5; a.add(neu); mon.neu.push(neu);
    return a;
  }
}

// ---------- mobles ----------
export function creaMoble(id, def) {
  const g = new THREE.Group(), c = def.color;
  const add = (m) => { g.add(m); return m; };
  const w = def.w, d = def.d;
  switch (id) {
    case 'llit': add(caixa(2, 0.35, 0.95, 0x9a6a3e, 0, 0.18, 0)); add(caixa(1.9, 0.18, 0.9, 0xffffff, 0, 0.42, 0)); add(caixa(1.3, 0.12, 0.92, c, 0.3, 0.55, 0)); add(caixa(0.4, 0.14, 0.7, 0xf7f4ee, -0.72, 0.56, 0)); add(caixa(0.1, 0.8, 0.95, 0x9a6a3e, -1, 0.4, 0)); break;
    case 'taula': add(caixa(0.9, 0.08, 0.9, c, 0, 0.72, 0)); [[-.38, -.38], [.38, -.38], [-.38, .38], [.38, .38]].forEach(([x, z]) => add(caixa(0.07, 0.7, 0.07, 0x7a5535, x, 0.35, z))); break;
    case 'cadira': add(caixa(0.5, 0.06, 0.5, c, 0, 0.45, 0)); add(caixa(0.5, 0.55, 0.06, c, 0, 0.75, -0.22)); [[-.2, -.2], [.2, -.2], [-.2, .2], [.2, .2]].forEach(([x, z]) => add(caixa(0.05, 0.45, 0.05, 0x7a5535, x, 0.22, z))); break;
    case 'cuina': add(caixa(0.95, 0.9, 0.7, c, 0, 0.45, -0.1)); add(caixa(0.95, 0.06, 0.72, 0x9a9a9a, 0, 0.92, -0.1)); add(new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.04, 10), mat(0x333333))).position.set(-0.2, 0.96, -0.1); add(caixa(0.3, 0.2, 0.25, 0x6c8fb0, 0.2, 1.05, -0.1)); break;
    case 'prestatge': add(caixa(0.9, 1.6, 0.35, c, 0, 0.8, -0.3)); [0.4, 0.85, 1.3].forEach((y, i) => add(caixa(0.7, 0.25, 0.2, [0xe5483b, 0x4aa3c7, 0xf6d743][i], 0, y + 0.13, -0.22))); break;
    case 'catifa': add(caixa(1.8, 0.03, 1.8, c, 0, 0.02, 0)); add(caixa(1.4, 0.035, 1.4, 0xf2d7a8, 0, 0.025, 0)); break;
    case 'estora': add(new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.9, 0.03, 20), mat(c))).position.y = 0.02; break;
    case 'planta': add(new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.15, 0.3, 8), mat(0xc4673d))).position.y = 0.15; add(new THREE.Mesh(new THREE.IcosahedronGeometry(0.32, 0), mat(c))).position.y = 0.55; break;
    case 'lampada': add(caixa(0.08, 1.3, 0.08, 0x555555, 0, 0.65, 0)); add(new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.35, 8, 1, true), new THREE.MeshStandardMaterial({ color: c, emissive: 0xffc46b, emissiveIntensity: 0.6, side: THREE.DoubleSide, flatShading: true }))).position.y = 1.35; add(caixa(0.4, 0.05, 0.4, 0x555555, 0, 0.03, 0)); break;
    case 'quadre': add(caixa(0.8, 0.6, 0.05, 0x8a5a3a, 0, 1.45, -0.42)); add(caixa(0.68, 0.48, 0.06, c, 0, 1.45, -0.41)); add(new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.25, 4), mat(0xffffff))).position.set(0.1, 1.45, -0.36); break;
    case 'rellotge': add(new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.06, 16), mat(c))).position.set(0, 1.6, -0.42); g.children[g.children.length - 1].rotation.x = Math.PI / 2; add(caixa(0.02, 0.15, 0.02, 0x222222, 0, 1.65, -0.38)); break;
    case 'gerro': add(new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.17, 0.4, 8), mat(0x6c8fb0))).position.y = 0.2; [[-.06, 0], [.06, .04], [0, -.06]].forEach(([x, z]) => add(new THREE.Mesh(new THREE.IcosahedronGeometry(0.1, 0), mat(c))).position.set(x, 0.55, z)); break;
    case 'peixera': add(caixa(0.6, 0.4, 0.35, 0x7a5535, 0, 0.2, 0)); add(new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.4, 0.3), new THREE.MeshStandardMaterial({ color: c, transparent: true, opacity: 0.6 }))).position.y = 0.6; add(caixa(0.1, 0.06, 0.04, 0xf28c28, 0.05, 0.6, 0)); break;
    case 'radio': add(caixa(0.5, 0.32, 0.25, c, 0, 0.16, 0)); add(new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.02, 10), mat(0xe8e2d0))).position.set(-0.1, 0.18, 0.13); break;
    case 'coixi': add(caixa(0.5, 0.18, 0.5, c, 0, 0.09, 0)); break;
    case 'cistell': add(new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.2, 0.3, 10), mat(c))).position.y = 0.15; break;
    case 'tetera': add(caixa(0.4, 0.4, 0.4, 0xb07a4a, 0, 0.2, 0)); add(new THREE.Mesh(new THREE.SphereGeometry(0.13, 8, 6), mat(c))).position.y = 0.52; break;
    default: add(caixa(w * 0.9, 0.5, d * 0.9, c, 0, 0.25, 0));
  }
  g.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  return g;
}

// ---------- personatges ----------
export function creaPersonatge(p) {
  const g = new THREE.Group();
  const add = (geo, color, x, y, z) => { const m = new THREE.Mesh(geo, mat(color)); m.position.set(x, y, z); m.castShadow = true; g.add(m); return m; };
  const ulls = () => { add(new THREE.SphereGeometry(0.045, 6, 5), 0x111111, -0.11, 0, 0.27); add(new THREE.SphereGeometry(0.045, 6, 5), 0x111111, 0.11, 0, 0.27); };
  const cap = new THREE.Group(); g.add(cap);
  const capM = (geo, color, x, y, z) => { const m = new THREE.Mesh(geo, mat(color)); m.position.set(x, y, z); m.castShadow = true; cap.add(m); return m; };
  if (p.tipus === 'jo') {
    add(new THREE.CylinderGeometry(0.2, 0.26, 0.55, 8), 0x5e9bd1, 0, 0.45, 0);
    add(new THREE.CylinderGeometry(0.06, 0.06, 0.25, 6), 0x4a4a4a, -0.1, 0.1, 0); add(new THREE.CylinderGeometry(0.06, 0.06, 0.25, 6), 0x4a4a4a, 0.1, 0.1, 0);
    cap.position.y = 0.9; capM(new THREE.SphereGeometry(0.24, 10, 8), 0xf2c9a0, 0, 0, 0); capM(new THREE.SphereGeometry(0.25, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), 0x5a3a28, 0, 0.04, -0.02);
    capM(new THREE.SphereGeometry(0.035, 6, 5), 0x111111, -0.08, 0, 0.22); capM(new THREE.SphereGeometry(0.035, 6, 5), 0x111111, 0.08, 0, 0.22);
    add(new THREE.TorusGeometry(0.2, 0.06, 6, 12), 0xe5483b, 0, 0.7, 0).rotation.x = Math.PI / 2; // bufanda
    return g;
  }
  // tots els del bosc: cos rodó i cap gran, com als dibuixos
  const cos = p.llana || 0xffffff;
  if (p.tipus === 'meh' || p.tipus === 'llana') {
    add(new THREE.IcosahedronGeometry(0.3, 1), cos, 0, 0.35, 0).scale.set(1, 0.9, 0.85);
    [[-.15, .07], [.15, .07]].forEach(([x, y]) => add(new THREE.CylinderGeometry(0.06, 0.06, 0.22, 6), 0xb5a8a2, x, y, 0));
    [[-.3, .42], [.3, .42]].forEach(([x, y]) => add(new THREE.CylinderGeometry(0.05, 0.05, 0.25, 6), 0xb5a8a2, x, y, 0.05).rotation.z = x < 0 ? 0.7 : -0.7);
    cap.position.y = 0.85; capM(new THREE.IcosahedronGeometry(0.32, 1), p.cos, 0, 0, 0).scale.set(1.15, 0.9, 0.9);
    capM(new THREE.SphereGeometry(0.05, 6, 5), 0x111111, -0.12, 0.02, 0.27); capM(new THREE.SphereGeometry(0.05, 6, 5), 0x111111, 0.12, 0.02, 0.27);
    if (p.tipus === 'meh') { [[-.12, .3], [.12, .3]].forEach(([x, y]) => capM(new THREE.SphereGeometry(0.11, 6, 4), p.banyes, x, y, 0).scale.set(1, 0.7, 1)); [[-.3, .22], [.3, .22]].forEach(([x, y]) => capM(new THREE.ConeGeometry(0.07, 0.12, 4), p.cos, x, y, 0)); }
    else { [-1, 1].forEach(s => { const b = capM(new THREE.TorusGeometry(0.2, 0.06, 5, 10, Math.PI * 1.3), p.banyes, s * 0.22, 0.32, 0); b.rotation.set(0, s > 0 ? 0 : Math.PI, 0.6 * s); }); capM(new THREE.IcosahedronGeometry(0.12, 0), 0xf7f4ee, 0, 0.3, 0); }
  } else {
    add(new THREE.IcosahedronGeometry(0.28, 1), p.cos, 0, 0.35, 0);
    [[-.13, .07], [.13, .07]].forEach(([x, y]) => add(new THREE.CylinderGeometry(0.06, 0.06, 0.2, 6), p.cos, x, y, 0));
    cap.position.y = 0.8; capM(new THREE.IcosahedronGeometry(0.27, 1), p.cos, 0, 0, 0);
    capM(new THREE.SphereGeometry(0.045, 6, 5), 0x111111, -0.1, 0.03, 0.23); capM(new THREE.SphereGeometry(0.045, 6, 5), 0x111111, 0.1, 0.03, 0.23);
    if (p.tipus === 'tano') { for (let i = 0; i < 4; i++) add(new THREE.TorusGeometry(0.28, 0.03, 4, 12, Math.PI), 0x8a6f52, 0, 0.35, -0.1 + i * 0.07).rotation.y = Math.PI / 2; capM(new THREE.ConeGeometry(0.07, 0.15, 4), p.cos, -0.15, 0.25, 0); capM(new THREE.ConeGeometry(0.07, 0.15, 4), p.cos, 0.15, 0.25, 0); }
    if (p.tipus === 'rocky') { capM(new THREE.BoxGeometry(0.45, 0.1, 0.05), 0x222222, 0, 0.03, 0.24); capM(new THREE.ConeGeometry(0.08, 0.15, 4), p.cos, -0.17, 0.25, 0); capM(new THREE.ConeGeometry(0.08, 0.15, 4), p.cos, 0.17, 0.25, 0); for (let i = 0; i < 4; i++) add(new THREE.CylinderGeometry(0.08, 0.08, 0.12, 6), i % 2 ? 0x222222 : p.cos, 0, 0.2 + i * 0.0, -0.3 - i * 0.12).rotation.x = 1.2; }
    if (p.tipus === 'lola') { [-1, 1].forEach(s => capM(new THREE.CapsuleGeometry(0.06, 0.32, 3, 6), p.cos, s * 0.1, 0.38, 0).rotation.z = -s * 0.15); add(new THREE.SphereGeometry(0.1, 6, 5), 0xffffff, 0, 0.3, -0.27); }
    if (p.tipus === 'dolcet') { capM(new THREE.ConeGeometry(0.22, 0.5, 8), 0xe5483b, 0, 0.4, 0); cap.children[0].material = mat(0xf7b49a); g.children[0].material = mat(0xe5483b); add(new THREE.BoxGeometry(0.3, 0.3, 0.05), 0x1f5fbf, 0, 0.33, 0.27); }
  }
  return g;
}
