# Voxelizer · Ozvěny nebes

Rozbij skálu pod nohama, nech explozi přeskočit na sousední krystaly a stiskni **E**. Cesta se složí zpátky. Body ti zůstanou.

**[Stáhnout celý offline balíček](https://github.com/OndrejKaplan-DRM/Game_ChatGPT_Astra6.3/releases/latest/download/Voxelizer-T460-balicek.zip)** · [Všechna vydání](https://github.com/OndrejKaplan-DRM/Game_ChatGPT_Astra6.3/releases)

Rozbal ZIP a otevři `Pruvodce.html` v aktuálním prohlížeči s WebGL 2. Obě hry jsou samostatné soubory HTML. Po stažení fungují bez instalace, serveru i internetu.

![Zlaté údolí v Ozvěnách nebes. Záběr přímo ze hry.](docs/ostrov.webp)

| Soubor | Co v něm najdeš |
| --- | --- |
| `Voxelizer-Ozveny-nebes.html` | Výprava po třech ostrovech, řetězové exploze, návrat v čase, volné stavění a test výkonu. |
| `Voxelizer-T460.html` | Upravený svět z Voxelizeru 0.7.0 s Dílnou, ukládáním, vodou a postupným zpřesňováním terénu. |
| `Pruvodce.html` | Ovládání, tipy pro každý ostrov, výsledky měření a deset algoritmických postupů s příklady z obou her. |

Pokud už máš v původním světě uloženou krajinu, ponech si původní soubor i profil prohlížeče. Přístup k místním uloženým datům se může při přesunu HTML změnit.

## První minuta v Ozvěnách

1. Vyber **Hrát výpravu**. Nech zaměřovač na prvním zlatém jádru a klikni. Uslyšíš čtyři tóny a získáš 1 400 bodů.
2. Stiskni **E**. Ozvěna obnoví až čtyři sekundy úprav terénu a vrátí tě na bezpečné místo.
3. Rozběhni se pomocí **W** a **Shift**, namiř nad další ostrov a stiskni **Q**. Oranžové krystaly ti vzlet rovnou dobijí.

| Akce | Ovládání |
| --- | --- |
| Chůze, běh, skok | WASD, Shift, mezerník |
| Rozhlížení | Myš nebo šipky |
| Puls, vzlet, Ozvěna | Levé tlačítko nebo F, pravé tlačítko nebo Q, E |
| Pauza, zvuk, údaje o výkonu | Esc nebo P, M, F3 |
| Volná hra | B přidá bloky, V zapne let, mezerník a C mění výšku, R obnoví ostrov |

## Výkon na slabších počítačích

V Ozvěnách zvol profil **T460 · automaticky** a v hlavní nabídce spusť **Test výkonu**. Dvanáctisekundový průlet změří skutečné intervaly mezi snímky včetně šestnácti událostí. Pro 120 FPS má každý snímek 8,33 ms. Fyzika běží v krocích 1/120 s nezávisle na tom, kolik snímků stihne prohlížeč zobrazit. Na 60Hz displeji uvidíš nejvýš 60 různých snímků za sekundu.

Před vydáním 1.0.0 běžely testy v Chromiu na Linuxu se softwarovým vykreslováním SwiftShader, dvěma jádry CPU a oknem 1 366 × 768. Ozvěny připravily svět za 1,10 a 2,23 s. Průlet dosáhl průměru 11,8 FPS. Upravený původní svět se při třech kontrolách otevřel za 6,50 / 10,35 / 6,43 s od začátku načítání stránky včetně výběru krajiny. Od kliknutí to bylo 4,07 / 5,43 / 4,22 s. **Cíle 120 FPS a startu do 8 s na fyzickém T460 zbývá ověřit.**

## Zdrojový kód a testy

V kořeni repozitáře spusť následující příkazy. Stačí Python 3.10+ a Node.js 18+ bez dalších balíčků.

```sh
python zdroje/sestavit.py
node zdroje/test.cjs
```

První příkaz sestaví `Voxelizer-Ozveny-nebes.html` ze šablony, skriptů, písem a titulního obrázku. Druhý porovná 60 000 kolizí a 3 000 paprsků s referenčním výpočtem, prověří obnovu po 375 explozích a projde všechny tři ostrovy bez grafického ovladače.

- [world.js](zdroje/world.js) generuje ostrovy a udržuje bitové masky obsazenosti.
- [render.js](zdroje/render.js) staví síť viditelných stěn a posílá ji do WebGL 2.
- [play.js](zdroje/play.js) řídí pohyb, řetězové reakce a Ozvěnu.
- [fx.js](zdroje/fx.js), [sky.js](zdroje/sky.js) a [audio.js](zdroje/audio.js) vytvářejí částice, oblohu a zvuk.

Kód původního světa včetně Dílny je přímo v `Voxelizer-T460.html`.

## Knihovny, písma a zvuky

Původní svět obsahuje [Three.js r181](https://github.com/mrdoob/three.js/tree/r181) s licencí MIT a nahrávky CC0 od Kenney a autorů z OpenGameArt. Úplné znění licence Three.js a seznam zdrojů zvuků jsou v HTML. Písma [Chakra Petch](zdroje/chakrapetch.txt) a [Space Grotesk](zdroje/spacegrotesk.txt) se šíří pod SIL Open Font License 1.1.
