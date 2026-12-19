# Bharat Tracker

Suomenkielinen työpöytäsovellus Intian suurhankkeiden seuraamiseen. Ensimmäinen kooste sisältää 26 hanketta ja 11 henkilöä. Seurannassa on keskushallinnon, osavaltioiden ja muiden toteuttajien hankkeita, joita on edistetty tai avattu BJP:n johtamien hallitusten aikana vuodesta 2014 lähtien. Osa hankkeista käynnistyi aiemmin.

## Käyttö

- Karttamerkki, hankkeen nimi ja kuva avaavat lähteen oletusselaimeen.
- Valitse tietokuvake tai napsauta karttamerkkiä hiiren oikealla painikkeella nähdäksesi hankkeen tiedot. Henkilön nimeä painamalla löydät tämän muut hankkeet.
- Hae esimerkiksi osavaltion, toteuttajan tai henkilön nimellä. Kartan alareunan kuvakkeet suodattavat sekä luettelon että kartan.
- Kirjanmerkit ja viimeisin onnistunut lähdehaku tallentuvat paikallisesti. Työpöytäsovelluksen ja verkkoversion tallennukset ovat erilliset.
- Kartan viivat kuvaavat reittejä likimääräisesti. Pitkän reitin merkki kuvaa yhtä pistettä reitillä. Läheiset merkit siirtyvät sivuun ja tarkentuvat lähennettäessä.

## Kehitys

Käytä Node.js 24:ää ja npm:ää.

```sh
npm ci
npm start
```

`npm run dev` käynnistää selainversion paikalliseen kehitykseen. `npm run build` muodostaa staattisen sivuston hakemistoon `dist`. `npm run preview` palvelee tuotantokoontia paikallisesti.

`npm run package` kokoaa työpöytäsovelluksen nykyiselle käyttöjärjestelmälle hakemistoon `release`. Windows x64 -paketin voi rakentaa komennolla `npm run package -- --platform=win32 --arch=x64`. Säilytä sovelluskansion kaikki tiedostot yhdessä.

## Tietojen päivitys

Peruskooste on tiedostossa [src/projects.js](src/projects.js). Henkilöiden roolit ja kustannusarviot viittaavat hankkeen linkitettyyn Wikipedia-artikkeliin. Kustannukset voivat olla eri vuosilta ja käsittää eri vaiheita. Yksi crore vastaa kymmentä miljoonaa rupiaa. Kuvat voivat olla kuvituskuvia, jolloin siitä kerrotaan hanketiedoissa.

[src/feed.js](src/feed.js) hakee englanninkielisen Wikipedian MediaWiki-rajapinnasta uusimman version tunnisteen, ajan ja johdanto-osan. Haku tehdään käynnistyksessä, verkkoyhteyden palatessa ja viiden minuutin välein näkyvässä ikkunassa. Päivitykset-näkymästä voi käynnistää haun käsin ja avata lähteessä tehdyn muutoksen.

Seitsemälle hankkeelle tulkitaan tunnistettu infolaatikon tilakenttä. Mukana ovat Mumbai–Ahmedabad HSR, Khavda, Zoji La, Bhadla, Kolkata East–West Metro, Polavaram ja Mumbai–Nagpur Expressway. Muille ja tuntemattomille arvoille käytetään päivättyä peruskoostetta. Epäonnistuneessa haussa säilytetään aiempi aineisto. Artikkelin muokkaus ei yksin muuta tilaa. Työmailta ei ole suoraa mittausyhteyttä. Uudet hankkeet, budjetit, aikataulut ja henkilöyhteydet lisätään käsin.

Uuden hankkeen lisääminen edellyttää yksilöllistä tunnistetta, pistettä järjestyksessä leveysaste ja pituusaste, artikkelin nimeä ja kuvan lähdetietoja. Lisää virallisen sivun verkkotunnus myös [työpöytäsovelluksen sallittuihin kohteisiin](desktop/main.cjs). Yli 50 artikkelin haut on jaettava eriin.

## Aineistot

- [Natural Earth](https://www.naturalearthdata.com/) tarjoaa kartan valtio- ja osavaltiorajat, joet ja järvet (1:10m) sekä maastovarjostuksen (1:50m). Aineisto on rajattu, yksinkertaistettu ja sovitettu Mercator-projektioon. Rajat noudattavat lähteen esitystä.
- Tarkka verkkokartta © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright). Huomioi [karttapalvelun käyttöehdot](https://operations.osmfoundation.org/policies/tiles/) laajassa jakelussa.
- Pienennettyjen Wikimedia Commons -kuvien tekijät, lähteet ja lisenssit löytyvät [kuvaluettelosta](src/credits.json) sekä sovelluksen näkymistä. Hankkeiden Wikipedia-linkit ovat hankekoosteessa.
- [Kirjastojen ja kirjasintyypin lisenssit](public/licenses.txt).
