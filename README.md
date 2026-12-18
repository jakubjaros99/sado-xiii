# SADO XIII – THE LEGEND

Narodeninová edícia pre Samuela od Jakuba. Jedna stránka s príbehom, galériou, arkádovým futbalovým turnajom a odmenou po desiatej výhre.

## Spustenie na počítači

Otvor `index.html` dvojklikom. Hru môžeš vyskúšať aj cez lokálny server. V priečinku projektu spusti:

```powershell
python -m http.server 8123 --bind 127.0.0.1
```

Otvor [localhost:8123](http://127.0.0.1:8123/). Príkaz `py -m http.server 8123 --bind 127.0.0.1` funguje na Windows s nainštalovaným spúšťačom Pythonu. Na spoľahlivé uloženie postupu používaj lokálnu HTTP adresu alebo verejnú stránku. Pri otvorení súboru závisí dostupnosť úložiska od prehliadača.

## Turnaj

- Na mobile použi joystick a tlačidlo **Strela**. Na počítači fungujú **WASD** alebo **šípky** a **medzerník**. Tlačidlo **Ⅱ** alebo kláves **P** hru pozastaví.
- Priblíž sa k lopte, aby ju hráč č. 13 prebral. Bodkovaná čiara ukazuje smer strely. Pri držaní smeru hore alebo dole hráč cieli na príslušnú stranu brány. Zblízka má strela väčšiu silu.
- Vyhráva prvý tím s tromi gólmi. Získané výhry sa ukladajú do prehliadača hneď pri rozhodujúcom góle. Rozhraný zápas sa pri prepnutí karty alebo pri otočení mobilu pozastaví. Po opätovnom načítaní stránky sa rozohrá znovu pri zachovaných výsledkoch predošlých zápasov.
- Ponuka zvuku v hlavičke ovláda samostatne efekty a hudbu. Zvuk sa spustí až po interakcii. Turnaj postupuje aj pri vypnutom zvuku.

## Úprava pred zverejnením

V [js/config.js](js/config.js) sú prepínače `privateJokes.relationship` a `privateJokes.finance`. Hodnota `false` skryje príslušný vtip. Ak má byť text vynechaný aj zo zdrojového kódu verejného webu, vymaž z `index.html` príslušný prvok `data-private`.

Web používa `noindex, nofollow`. Kto má verejnú adresu, môže web otvoriť. Herný zámok je súčasť darčeka. Prístup do priečinka nastavuje jeho vlastník v Google Drive. Po zmene odkazu v konfigurácii treba nahradiť aj `assets/gift-qr.png`, aby tlačidlo a QR kód smerovali na tú istú adresu.

## Produkčný build a GitHub Pages

S Node.js 22 alebo novším môžeš spustiť:

```powershell
node --test
node scripts/build.mjs
python -m http.server 8123 --bind 127.0.0.1 --directory dist
```

Build pripraví statické súbory v `dist/`. Projekt pri spustení ani builde nepotrebuje inštalovať balíky. Obrázky, štýly a skripty majú relatívne cesty, takže web funguje aj v adresári repozitára.

1. Po kontrole výsledku nahraj súbory projektu do svojho repozitára na GitHube.
2. V **Settings → Pages → Build and deployment** vyber **GitHub Actions**.
3. V **Actions** vyber workflow **Publikovanie na GitHub Pages** a klikni na **Run workflow**. Workflow sa spúšťa ručne. [Návod GitHub Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)
4. Po úspešnom nasadení skopíruj verejnú adresu z prostredia `github-pages`. Túto adresu použi na vytvorenie QR kódu na tlačený poukaz.

## Obrazové podklady

Galéria a portréty používajú priložené fotografie, optimalizované do WebP. Ilustrácie vznikli cez vstavaný ImageGen. Výsledný obraz bol rozdelený na [električku](assets/tram.webp), [garáž](assets/garage.webp), [predmet Marble Fade](assets/marble-fade.webp) a [štadión](assets/stadium.webp).

<details>
<summary>Zadanie pre ImageGen</summary>

> Stylized-concept asset for a dark premium Slovak football and gaming-themed birthday website. Generate one image atlas arranged as EXACT 2x2 grid with four edge-to-edge rectangular wide compositions with sharp clean cuts at precisely half height and width, no separators, no lettering, no typography, no watermark. Top left: cinematic amber wet night street in Brno with a red and ivory Czech tram at left middle and old city architecture, car headlamps reflected in wet road. Top right: cinematic photoreal editorial rear three-quarter orange Lamborghini Huracán EVO, alongside a white Honda Civic Type R parked on wet asphalt inside an old motorsports garage, warm amber light. Bottom left: isolated premium folding flip knife with curved iridescent marble-fade blade (ruby red, cobalt blue and golden yellow), magazine-style gaming collectible on dark charcoal with burnt orange smoke, no blood. Bottom right: dramatic empty European football stadium at night from low pitch level, red stadium floodlights, rich forest-green grass, warm fog, no players. All images share a warm film grain, rich achromatic shadows and polished realistic art direction. No humans. Each tile subject independently centered with space around to crop. Landscape atlas.

</details>
