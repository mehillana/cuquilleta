// Cuquilleta · dades del joc: llavors, peixos, receptes, mobles i personatges
export const LLAVORS = {
  enciam: { nom: 'Enciam', dies: 2, color: 0x7fc94a, icona: '🥬' },
  tomaquet: { nom: 'Tomàquet', dies: 3, color: 0xe5483b, icona: '🍅' },
  pastanaga: { nom: 'Pastanaga', dies: 3, color: 0xf28c28, icona: '🥕' },
  carbassa: { nom: 'Carbassa', dies: 4, color: 0xf0a030, icona: '🎃' },
};

// quins peixos piquen segons l'estació i si és de dia o de nit
export const PEIXOS = [
  { id: 'carpa', nom: 'Carpa', icona: '🐟', quan: () => true, pes: 5 },
  { id: 'barb', nom: 'Barb', icona: '🐟', quan: () => true, pes: 4 },
  { id: 'truita', nom: 'Truita de riu', icona: '🐠', quan: (e) => e === 'primavera' || e === 'tardor', pes: 3 },
  { id: 'cranc', nom: 'Cranc de riu', icona: '🦀', quan: (e, nit) => nit, pes: 3 },
  { id: 'anguila', nom: 'Anguila', icona: '🐍', quan: (e, nit) => nit && e !== 'hivern', pes: 1 },
  { id: 'llucet', nom: 'Peix daurat', icona: '🐡', quan: (e) => e === 'estiu', pes: 1 },
  { id: 'bota', nom: 'Una bota vella', icona: '🥾', quan: () => true, pes: 1, brossa: true },
];

export const RECEPTES = [
  { id: 'brasa', nom: 'Peix a la brasa', icona: '🍢', cal: { peix: 1 } },
  { id: 'amanida', nom: 'Amanida de l’hort', icona: '🥗', cal: { enciam: 1, tomaquet: 1 } },
  { id: 'crema', nom: 'Crema de carbassa', icona: '🥣', cal: { carbassa: 1 } },
  { id: 'forn', nom: 'Pastanagues al forn', icona: '🥕', cal: { pastanaga: 2 } },
  { id: 'suquet', nom: 'Suquet de riu', icona: '🍲', cal: { peix: 2, tomaquet: 1 } },
  { id: 'pa', nom: 'Pa amb tomàquet', icona: '🍞', cal: { tomaquet: 1 } },
];

// mobles: mida en caselles (amplada x fons) i color
export const MOBLES = {
  llit: { nom: 'Llit', w: 2, d: 1, color: 0x8fb3d9 },
  taula: { nom: 'Taula', w: 1, d: 1, color: 0xb07a4a },
  cadira: { nom: 'Cadira', w: 1, d: 1, color: 0xc48b55 },
  cuina: { nom: 'Cuina', w: 1, d: 1, color: 0xe8e2d0, cuina: true },
  prestatge: { nom: 'Prestatge', w: 1, d: 1, color: 0x9a6a3e },
  catifa: { nom: 'Catifa', w: 2, d: 2, color: 0xd98c8c, terra: true },
  planta: { nom: 'Planta', w: 1, d: 1, color: 0x4f9a4a },
  // regals de les visites
  lampada: { nom: 'Llum de peu', w: 1, d: 1, color: 0xf4d27a, regal: true },
  quadre: { nom: 'Quadre del bosc', w: 1, d: 1, color: 0x6aa36f, regal: true, paret: true },
  gerro: { nom: 'Gerro amb flors', w: 1, d: 1, color: 0xe58fb0, regal: true },
  peixera: { nom: 'Peixera', w: 1, d: 1, color: 0x7fd0e8, regal: true },
  radio: { nom: 'Ràdio antiga', w: 1, d: 1, color: 0xa0522d, regal: true },
  coixi: { nom: 'Coixí tou', w: 1, d: 1, color: 0xf2c36b, regal: true },
  rellotge: { nom: 'Rellotge de paret', w: 1, d: 1, color: 0xdedede, regal: true, paret: true },
  estora: { nom: 'Estora rodona', w: 2, d: 2, color: 0x8fc7a3, regal: true, terra: true },
  cistell: { nom: 'Cistell de vímet', w: 1, d: 1, color: 0xc9a46a, regal: true },
  tetera: { nom: 'Tetera', w: 1, d: 1, color: 0x6c8fb0, regal: true },
};

export const PERSONATGES = {
  meh: {
    nom: 'En Meh', cos: 0x74453a, banyes: 0x6f6a69, tipus: 'meh',
    frases: ['Meh.', 'Llaneta!', 'Míwing!', 'Pa de pessic…', 'Crep!', 'Lasanya amb tomata!', 'Hòstima!', 'Meh… crep?', 'Míwing, míwing.'],
    gracies: 'Míwing! Míwing! Crep!', adeu: 'Meh!',
  },
  llana: {
    nom: 'La Llana', cos: 0x74453a, banyes: 0x6f6a69, llana: 0xf7f4ee, tipus: 'llana',
    frases: ['Aquest matí he fet pònting a les Maldives. Després he pensat: i si el riu també pensa?', 'Una illa tan petita i tanta calma… Això és filosofia pura.', 'En Meh no s’ha volgut llevar fins que li he dit que hi havia creps amb xarop.', 'Saps que l’aigua del riu mai no és la mateixa? Jo tampoc ho sóc després de dinar.', 'Ets la persona més tranquil·la que conec. Bé, després d’una pedra.'],
    gracies: 'Oh, quin plat! Ja sé que m’engreixarà, però la vida és curta i la panxa, llarga.', adeu: 'Me’n vaig a pensar a la barca. Fins aviat!',
  },
  tano: {
    nom: 'En Tano', cos: 0xa3896b, tipus: 'tano',
    frases: ['He vingut cavant un túnel per sota del riu. Bé, no. He vingut en barca.', 'Aquesta illa té bona terra per fer túnels. Però no et preocupis, no tocaré l’hort.', 'Tens xocolata? No? No passa res. Bé, una mica sí.', 'Diuen que no dormo mai. És mentida: dormo amb els ulls oberts.'],
    gracies: 'Boníssim! Ara tinc forces per cavar tres túnels seguits.', adeu: 'Me’n torno al meu túnel. Adéu!',
  },
  rocky: {
    nom: 'En Rocky', cos: 0x6d6a68, tipus: 'rocky',
    frases: ['He estat pensant… i si posessis canyella a tot?', 'El riu sembla quiet, però sempre va endavant. Això m’ha fet pensar molt.', 'He tingut una idea brillant. Ja no me’n recordo, però era brillant.', 'Aquí hi ha pau. Al bosc, amb en Zamboni, tot acaba explotant.'],
    gracies: 'Mmm… li falta una mica de canyella, però és perfecte.', adeu: 'Me’n vaig a pensar a la vora del riu. Adéu!',
  },
  lola: {
    nom: 'La Lola', cos: 0xf08fb7, tipus: 'lola',
    frases: ['Has vist que l’aigua és molt freda? I si et refredes? Tens mantes?', 'He vist un vídeo d’un ocell que feia «piu». Era preciós.', 'Juguem a una cursa fins a la costa? Bé, ja sé que guanyaré.', 'Em preocupa que la teva caseta sigui tan petita. Hi caps bé?'],
    gracies: 'Que bo! Però segur que no tens gana tu? Vols que te’n deixi?', adeu: 'Adéu! I abriga’t, eh!',
  },
  dolcet: {
    nom: 'En Dolçet', cos: 0xe5483b, tipus: 'dolcet',
    frases: ['He vingut a veure què cuines. Jo avui he fet un pastís de nou pisos.', 'El secret de tot és la mantega. I la nata. I el sucre. I més mantega.', 'Aquesta illa faria una pastisseria preciosa.', 'Si mai vols aprendre a fer creps, ja saps on trobar-me: a la muntanya Dolçuda.'],
    gracies: 'Oh! Això sí que és cuina de veritat! Ets tot un xef.', adeu: 'Me’n vaig, que tinc un forn encès. Adéu!',
  },
};
