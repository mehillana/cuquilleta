# Cuquilleta

Un joc tranquil en 3D, en català: vius en una caseta damunt d’una roca enmig del riu. Obres la porta i ja hi ha l’aigua.

🌐 **[mehillana.github.io/cuquilleta](https://mehillana.github.io/cuquilleta/)**

- **Cuida la caseta:** cada dia hi apareix una mica de pols i alguna cosa fora de lloc. Endreça-la i decora-la movent els mobles.
- **Pesca des de la porta:** des del graó de fusta, damunt l’aigua. Segons l’estació i l’hora piquen peixos diferents.
- **La cuina:** sis receptes amb el que dona el riu.
- **Visites:** en Meh, la Llana, en Tano, en Rocky, la Lola i en Dolçet et venen a veure en barca. Si els regales un plat, potser et portaran un moble.
- **El temps de veritat:** el dia i la nit segueixen l’hora real, amb estacions, pluja, neu i boira, cuques de llum a les nits d’estiu i fulles que baixen pel riu a la tardor. Sense pressa: si no hi entres uns dies, no es fa malbé res.

Es juga al navegador, al mòbil i a l’ordinador, i la partida es desa sola.

## Per programar-hi

El codi és a `src/` (three.js) i s’empaqueta a `joc/cuquilleta.min.js` amb esbuild:

```bash
npx esbuild src/main.js --bundle --minify --format=iife --target=es2020 --outfile=joc/cuquilleta.min.js
```

Fet per Etienne González Zárate (/mehillana), a Sant Cugat del Vallès.
