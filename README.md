# Voxelizer · Říční údolí

**[Stáhnout hru pro T460](https://github.com/OndrejKaplan-DRM/Game_ChatGPT_Astra6.3/releases/download/v1.1.0/Voxelizer-T460.html)** · [Obě hry, průvodce a zdroje v ZIPu](https://github.com/OndrejKaplan-DRM/Game_ChatGPT_Astra6.3/releases/latest/download/Voxelizer-T460-balicek.zip) · [Přehled vydání](https://github.com/OndrejKaplan-DRM/Game_ChatGPT_Astra6.3/releases)

Otevři `Voxelizer-T460.html` v aktuálním prohlížeči s WebGL 2 a zvol **Vstoupit do krajiny**. Pokud už máš rozehraný jiný svět, vyber **Krajinu** se semínkem **1234**. Hra funguje bez instalace, serveru i internetu.

![Pohled přes kaskádu na vrbu a skalní oblouk](docs/udoli.webp)

## První výlet do údolí

Podrž **Z** a kolečkem si přibliž skalní oblouk nad řekou. Pusť Z a vydej se proti proudu ke kaskádě. Na rovince vyzkoušej sprint s levým nebo pravým Shiftem. Při stavbě na svahu polož první kostku do země a další přilož na její stěnu. Na noc zrychli čas klávesou **T**. Dalším stisknutím ho vrátíš k normálu.

| Akce ve světě | Ovládání |
| --- | --- |
| Chůze, sprint, skok | WASD, Shift, mezerník |
| Let, stoupání, klesání | F, mezerník, C |
| Přiblížení 1,5× až 8× | Drž Z nebo Y a otáčej kolečkem. Při puštění se záběr plynule vrátí. |
| Čistý záběr bez lišty | P skryje rozhraní a pozastaví stavění a kopání. P nebo Esc je vrátí. |
| Výběr v liště | 1 bomba, 2 kámen, 3 prkna, 4 cihly, 5 sklo, 6 světlo, 7 voda, 8 tráva, 9 model z Dílny |
| Stavění, kopání, nabrání materiálu | Pravé, levé a prostřední tlačítko myši |
| Velikost kostek od 2 do 50 cm | Shift a kolečko nebo klávesy + a − |
| Inventář, nápověda, Dílna, údaje o výkonu | E, H, F2, F3 |

Ve výchozí liště je vybraný kámen. Červená kontura upozorní na kolizi s hráčem. U dvaceticentimetrové kostky se základna na vodorovném povrchu zapustí o 4 cm. Navazující kostky přebírají rovinu první vrstvy i přes hranice částí terénu. Minimální detail světa je 2 cm. Dílna zachovává původní rozměry modelů.

### Co roste a vzniká u řeky

Voda míří od pramene k nižším terasám přes tři kaskády. Tvar koryta, výška hladiny, pohyb pěny i prostorový zvuk vycházejí ze stejných křivek. Proud je procedurální. Po překopání koryta hra nepřepočítává tok do nových ramen.

Krajinu obohacuje **22 nových modelů**. Najdeš tu slunečnici, kopretinu, mák, náprstník, kosatec, keř s bobulemi, růžový keř, orobinec, leknín, muchomůrky, kapradinu, pařez, padlý kmen, vrbu, břízu, javor, oblázky, mechový kámen, balvan, křemen, čedičové sloupy a skalní oblouk.

![Měsíc a hvězdy nad řekou](docs/mesic.webp)

Přes den se k šumění řeky a větru přidávají ptáci, po setmění cvrčci a sova. V **Nastavení** najdeš vlastní hlasitost přírody a přepínač hloubky ostrosti. Kamera plynule přeostřuje podle vzdálenosti pod zaměřovačem. Při přiblížení se úměrně sníží citlivost myši.

| Rozvinutí ohnivé koule | Chladnutí a přechod do kouře |
| --- | --- |
| ![Plameny a úlomky](docs/plameny.webp) | ![Chladnoucí saze](docs/kour.webp) |

### Uložené světy

Verze 1.1 načte starší záznam, pokud ho prohlížeč pro daný soubor zpřístupní. Další změny ukládá odděleně. Nové koryto a svahy mohou změnit okolí dříve postavených staveb. Původní soubor i profil prohlížeče si ponech.

## Druhá hra v balíčku · Ozvěny nebes

Rozbal ZIP a otevři `Pruvodce.html` nebo přímo `Voxelizer-Ozveny-nebes.html`. Tady tě čekají tři létající ostrovy, výprava na čas a volné stavění. Rozbij skálu pod nohama, nech explozi přeskočit na sousední krystaly a stiskni **E**. Cesta se složí zpátky a body ti zůstanou.

![Zlaté údolí v Ozvěnách nebes](docs/ostrov.webp)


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

V Chromiu na Linuxu se softwarovým vykreslováním SwiftShader, dvěma procesorovými jádry a oknem 1 366 × 768 se Říční údolí při samostatném měření otevřelo za 4,19 s včetně nabídky. Od automatického výběru krajiny uplynulo 3,28 s. Za prvních 16,32 s při dočítání detailů jsme naměřili průměr 2,88 FPS oproti 3,61 FPS v původní scéně vydání 1.0.0. Při souběžném testu dvou prohlížečů trval jeden start přes 12 s. Výkon závisí na zatížení a grafické akceleraci. Cíle 120 FPS a startu do 8 s na fyzickém ThinkPadu T460 zbývá ověřit.

V Říčním údolí zobrazí **F3** počet vykreslených snímků, rozlišení a stav dočítání. Pokud se obraz trhá, zkus v Nastavení vypnout hloubku ostrosti a snížit dohled.

V Ozvěnách zvol profil **T460 · automaticky** a v hlavní nabídce spusť **Test výkonu**. Dvanáctisekundový průlet změří skutečné intervaly mezi snímky včetně šestnácti událostí. Pro 120 FPS má každý snímek 8,33 ms. Fyzika běží v krocích 1/120 s nezávisle na tom, kolik snímků stihne prohlížeč zobrazit. Na 60Hz displeji uvidíš nejvýš 60 různých snímků za sekundu.

Před vydáním 1.0.0 běžely testy v Chromiu na Linuxu se softwarovým vykreslováním SwiftShader, dvěma jádry CPU a oknem 1 366 × 768. Ozvěny připravily svět za 1,10 a 2,23 s. Průlet dosáhl průměru 11,8 FPS. Upravený původní svět se při třech kontrolách otevřel za 6,50 / 10,35 / 6,43 s od začátku načítání stránky včetně výběru krajiny. Od kliknutí to bylo 4,07 / 5,43 / 4,22 s. **Cíle 120 FPS a startu do 8 s na fyzickém T460 zbývá ověřit.**

## Zdrojový kód a testy

V kořeni repozitáře spusť následující příkazy. Stačí Python 3.10+ a Node.js 18+ bez dalších balíčků.

```sh
python zdroje/sestavit.py
node zdroje/test.cjs
node zdroje/test-pohyb.cjs
```

První příkaz sestaví `Voxelizer-Ozveny-nebes.html` ze šablony, skriptů, písem a titulního obrázku. Druhý porovná 60 000 kolizí a 3 000 paprsků s referenčním výpočtem, prověří obnovu po 375 explozích a projde všechny tři ostrovy bez grafického ovladače.

- [world.js](zdroje/world.js) generuje ostrovy a udržuje bitové masky obsazenosti.
- [render.js](zdroje/render.js) staví síť viditelných stěn a posílá ji do WebGL 2.
- [play.js](zdroje/play.js) řídí pohyb, řetězové reakce a Ozvěnu.
- [fx.js](zdroje/fx.js), [sky.js](zdroje/sky.js) a [audio.js](zdroje/audio.js) vytvářejí částice, oblohu a zvuk.

Třetí příkaz ověří výšku skoku, návrat na podklad a rychlost sprintu v pěti časových krocích.

Ve vývojovém prostředí s balíčkem Playwright a jeho Chromiem můžeš navíc spustit `node zdroje/test-svet.cjs`. Ověří volbu v liště, stavění včetně napojení kostek, ukládání a načtení, sprint, skok, let, čistý záběr a zoom v obou režimech. Hra i test používají lokální soubory. Cestu k vlastnímu Chromiu můžeš zadat přes proměnnou `CHROMIUM`.

Kód Říčního údolí a Dílny je přímo v `Voxelizer-T460.html`. Funkce `carveRiver` upravuje profil údolí, `valleyModels` vytváří modely z elipsoidů a kvádrů, `planCube` počítá místo pro další kostku a `updateLens` řídí zaostření. Třídy `RollingPlumes` a `ValleyAudio` se starají o oheň a zvuky přírody.

## Knihovny, písma a zvuky

Původní svět obsahuje [Three.js r181](https://github.com/mrdoob/three.js/tree/r181) s licencí MIT a nahrávky CC0 od Kenney a autorů z OpenGameArt. Úplné znění licence Three.js a seznam zdrojů zvuků jsou v HTML. Písma [Chakra Petch](zdroje/chakrapetch.txt) a [Space Grotesk](zdroje/spacegrotesk.txt) se šíří pod SIL Open Font License 1.1.
