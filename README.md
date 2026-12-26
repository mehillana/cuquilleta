# Cuquilleta

Un joc tranquil en 3D, en català: vius en una illeta minúscula enmig d’un riu, amb una caseta, un trosset de costa i un hort.

🌐 **[mehillana.github.io/cuquilleta](https://mehillana.github.io/cuquilleta/)**

- **Cuida la caseta:** cada dia hi apareix una mica de pols i alguna cosa fora de lloc. Endreça-la i decora-la movent els mobles.
- **L’hort:** planta enciams, tomàquets, pastanagues i carbasses, rega’ls i cull-los.
- **El riu:** pesca des del moll. Segons l’estació i l’hora piquen peixos diferents.
- **La cuina:** cuina amb el que has pescat i collit.
- **Visites:** en Meh, la Llana, en Tano, en Rocky, la Lola i en Dolçet et venen a veure en barca. Si els regales un plat, potser et portaran un moble.
- **El temps de veritat:** el dia i la nit segueixen l’hora real, i hi ha estacions, pluja i neu. Sense pressa: si no hi entres uns dies, no es fa malbé res.

Es juga al navegador, al mòbil i a l’ordinador, i la partida es desa sola.

## Per programar-hi

El codi és a `src/` (three.js) i s’empaqueta a `joc/cuquilleta.min.js` amb esbuild:

```bash
npx esbuild src/main.js --bundle --minify --format=iife --target=es2020 --outfile=joc/cuquilleta.min.js
```

Fet per Etienne González Zárate (/mehillana), a Sant Cugat del Vallès.
