# Bharat Tracker

Työpöytäsovellus Intian suurhankkeiden seuraamiseen. Versiossa 1.4 on 125 hanketta seitsemässä kategoriassa, 24 henkilöprofiilia ja erilliset yhtiö- ja urakoitsijaprofiilit. Mukana on tie- ja rautatiekäytäviä, metroja, satamia, energiaa ja lentoasemia. Hankevalikoima kattaa keskushallinnon, osavaltioiden ja muiden toteuttajien kohteita.

## Käyttö

Käyttöliittymässä voi valita suomen, englannin, hindin tai ranskan. Kartta avautuu Intiaan. Hankemerkeissä luokka näkyy sekä värinä että kuvakkeena. Yhtiöprofiileissa on lisensoitu logo silloin, kun sellainen on saatavilla; muissa käytetään tekstilyhennettä. Kuvaukset ja osa käyttöliittymän teksteistä on konekäännetty.

- Valitse hanke kartalta, reittiviivalta tai luettelosta avataksesi hankeikkunan. Siirrä sitä otsikkopalkista, suurenna se kaksoisnapsauttamalla tai sulje Esc-näppäimellä. Lähdelinkit avautuvat erikseen.
- Kuvasta aukeaa suurennettava galleria. Henkilön nimeä painamalla löydät urapolun, hankekohtaiset roolit ja yhteiset hankkeet muiden henkilöiden kanssa. Voit rajata kartan henkilön hankkeisiin.
- Vaihda karttaan, hanketaulukkoon, henkilöihin ja toteuttajaprofiileihin yläreunan välilehdistä. Ctrl + K siirtää kohdistuksen hakuun. Hae esimerkiksi osavaltion, henkilön, viraston tai yrityksen nimellä.
- Avaa vertailu V-näppäimellä tai valitse Vertaa hanketiedoissa. Valitse enintään kolme hanketta. Voit näyttää tulokset kartalla tai viedä ne CSV-tiedostoon.
- Karttatasot-valikosta valitset katukartan, maaston ja aineistot. Kartan ohjaimella siirryt koko maailmaan tai koko Intiaan. Intian ulkoraja erottuu maailmankartalla. Reittiselitteestä näytät ja piilotat rautatie- ja tiehankkeita erikseen. M käynnistää etäisyysmittauksen. Home palauttaa koko Intian näkymän.
- Kirjanmerkit ja viimeisin onnistunut lähdehaku tallentuvat paikallisesti. Työpöytäsovelluksen ja verkkoversion tallennukset ovat erilliset.
- Kartan väyläviivat ovat suuntaa antavia, ja kuvat voivat olla kuvituskuvia. Läheiset hankemerkit siirtyvät sivuun toisistaan.

## Analyysi

Analyysi-paneelissa voit säätää tilastotason peittävyyttä, piilottaa hankkeet ja viedä rajauksen GeoJSON-tiedostoksi. Pisteet ja reitit ovat suuntaa antavia (WGS 84). Hankkeen paikkatietoanalyysi käyttää pallomaista etäisyyttä ja alkusuuntaa maantieteellisestä pohjoisesta myötäpäivään. Sädehaku käyttää hankkeiden viitepisteitä.

Tilastotasot perustuvat Reserve Bank of Indian julkaisuun Handbook of Statistics on Indian States, taulukot 139, 140 ja 141. Lähdelinkit ovat tiedostossa src/map/regions.json ja paneelissa. Vuoden 2025 maaliskuun luvut kattavat verkkoon liitetyn uusiutuvan sähkötehon (pienvesivoima mukana) ja rataverkon pituuden. Valtateiden pituus on joulukuulta. Jammu ja Kashmir sekä Ladakh näkyvät liikennetasoilla yhteisluvulla. Dadra ja Nagar Haveli sekä Daman ja Diu on laskettu yhteen sähkötehossa. Aluerajat on yksinkertaistettu Natural Earthin 1:10m-aineistosta. Harmaa väri tarkoittaa puuttuvaa tietoa.

## Kehitys

Käytä Node.js 24:ää ja npm:ää.

```sh
npm ci
npm start
```

`npm run dev` käynnistää selainversion paikalliseen kehitykseen. `npm run build` muodostaa staattisen sivuston hakemistoon `dist`. `npm run preview` palvelee tuotantokoontia paikallisesti.

`npm run portable` tuottaa itsenäisen selainversion tiedostoon `release/BharatTracker.html`. Kuvat ja maastokartta sisältyvät siihen. Katukartta ja lähdepäivitykset edellyttävät verkkoyhteyttä.

`npm run package` kokoaa työpöytäsovelluksen nykyiselle käyttöjärjestelmälle hakemistoon `release`. Windows x64 -paketin voi rakentaa komennolla `npm run package -- --platform=win32 --arch=x64`. Säilytä sovelluskansion kaikki tiedostot yhdessä.

## Tietojen päivitys

Peruskooste on tiedostossa [src/projects.js](src/projects.js). Tekniset lisätiedot ovat tiedostossa [src/specs.js](src/specs.js) ja henkilöiden taustat tiedostossa [src/people.js](src/people.js). Lähteinä ovat hankkeiden ja henkilöiden linkitetyt artikkelit sekä Wikimedia Commonsin tapahtumakuvaukset. Kustannukset voivat olla eri vuosilta ja käsittää eri vaiheita. Yksi crore vastaa kymmentä miljoonaa rupiaa. Kuvat voivat olla kuvituskuvia, jolloin siitä kerrotaan hanketiedoissa.

[src/feed.js](src/feed.js) hakee englanninkielisen Wikipedian MediaWiki-rajapinnasta uusimman version tunnisteen, ajan ja johdanto-osan. Haku tehdään käynnistyksessä, verkkoyhteyden palatessa ja viiden minuutin välein näkyvässä ikkunassa. Päivitykset-näkymästä voi käynnistää haun käsin ja avata lähteessä tehdyn muutoksen.

Tila haetaan 30 artikkelin erissä. Tietolaatikon yksiselitteinen tilakenttä voidaan tulkita 13 hankkeelle. Muille ja tuntemattomille arvoille käytetään päivättyä peruskoostetta. Epäonnistuneessa haussa säilytetään aiempi aineisto. Artikkelin muokkaus ei yksin muuta tilaa. Työmailta ei ole suoraa mittausyhteyttä. Uudet hankkeet, budjetit, aikataulut ja henkilöyhteydet lisätään käsin.

Uuden hankkeen lisääminen edellyttää yksilöllistä tunnistetta, pistettä järjestyksessä leveysaste ja pituusaste, artikkelin nimeä ja kuvan lähdetietoja. Lisää virallisen sivun verkkotunnus myös [työpöytäsovelluksen sallittuihin kohteisiin](desktop/main.cjs). Lisää kuvalähteet tiedostoon `src/credits.json`.

## Aineistot

- [Natural Earth](https://www.naturalearthdata.com/) tarjoaa kartan valtio- ja osavaltiorajat, päätiet, joet ja järvet (1:10m) sekä Natural Earth II -maastokartan (1:50m). Aineisto on rajattu, yksinkertaistettu ja sovitettu Mercator-projektioon. Rajat noudattavat lähteen esitystä.
- Tarkka verkkokartta © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright). Huomioi [karttapalvelun käyttöehdot](https://operations.osmfoundation.org/policies/tiles/) laajassa jakelussa.
- Pienennettyjen Wikimedia Commons -kuvien tekijät, lähteet ja lisenssit löytyvät [kuvaluettelosta](src/credits.json) sekä sovelluksen näkymistä. Hankkeiden Wikipedia-linkit ovat hankekoosteessa.
- [Kirjastojen ja kirjasintyypin lisenssit](public/licenses.txt).
