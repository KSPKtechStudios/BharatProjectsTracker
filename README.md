# Bharat Tracker

Työpöytäsovellus Intian suurhankkeiden seuraamiseen. Versiossa 1.8 on 125 hanketta seitsemässä kategoriassa, 24 henkilöprofiilia ja erilliset yhtiö- ja urakoitsijaprofiilit. Mukana on tie- ja rautatiekäytäviä, metroja, satamia, energiaa ja lentoasemia. Hankevalikoima kattaa keskushallinnon, osavaltioiden ja muiden toteuttajien kohteita.

## Käyttö

Oletuskieli on englanti. Valittavissa ovat myös suomi, hindi ja ranska. Aiemman version automaattisesti tallentama suomi vaihtuu kerran englanniksi. Kielivalikosta tehdyt uudet valinnat säilyvät. Kartta avautuu Intiaan. Hankemerkeissä luokka näkyy sekä värinä että kuvakkeena. Yhtiöprofiileissa on lisensoitu logo silloin, kun sellainen on saatavilla; muissa käytetään tekstilyhennettä. Kuvaukset ja osa käyttöliittymän teksteistä on konekäännetty.

- Valitse hanke kartalta, reittiviivalta tai luettelosta avataksesi hankeikkunan. Siirrä sitä otsikkopalkista, suurenna se kaksoisnapsauttamalla tai sulje Esc-näppäimellä. Lähdelinkit avautuvat erikseen.
- Kuvasta aukeaa suurennettava galleria. Henkilön nimeä painamalla löydät urapolun, hankekohtaiset roolit ja yhteiset hankkeet muiden henkilöiden kanssa. Voit rajata kartan henkilön hankkeisiin.
- Vaihda karttaan, hanketaulukkoon, henkilöihin ja toteuttajaprofiileihin yläreunan välilehdistä. Ctrl + K siirtää kohdistuksen hakuun. Hae esimerkiksi osavaltion, henkilön, viraston tai yrityksen nimellä.
- Hanketaulukko avaa tiiviin rekisterin. Lajittele sarakeotsikoista, valitse Pienoiskuvat kuvien näyttämiseksi ja palaa kartalle rekisterin otsikkopalkin sulkemispainikkeesta. Rekisterin tietueikkunat ja vertailu käyttävät perinteistä ulkoasua.
- Avaa vertailu V-näppäimellä tai valitse Vertaa hanketiedoissa. Valitse enintään kolme hanketta. Voit näyttää tulokset kartalla tai viedä ne CSV-tiedostoon.
- Karttatasot-valikosta valitset katukartan, maaston ja aineistot. Kartan ohjaimella siirryt koko maailmaan tai koko Intiaan. Intian ulkoraja erottuu maailmankartalla. Reittiselitteestä näytät ja piilotat rautatie- ja tiehankkeita erikseen. M käynnistää etäisyysmittauksen. Home palauttaa koko Intian näkymän.
- Kirjanmerkit ja viimeisin onnistunut lähdehaku tallentuvat paikallisesti. Työpöytäsovelluksen ja verkkoversion tallennukset ovat erilliset.
- Kartan väyläviivat ovat suuntaa antavia, ja kuvat voivat olla kuvituskuvia. Läheiset hankemerkit siirtyvät sivuun toisistaan.

## Työkalut

Funktiolaskin tukee astetta ja radiaania, sulkuja, potensseja, logaritmeja, trigonometriaa ja laskuhistoriaa. Kirjoita esimerkiksi `sqrt(9)+sin(30)` DEG-tilassa.

Kustannukset ja rakentamistahti näyttää [MoRTH:n vuosikatsauksen](https://pib.gov.in/PressReleaseIframePage.aspx?PRID=1993425) toteutuneet valtatiekilometrit ja päiväkohtaisen tahdin täysiltä tilikausilta 2014–15 … 2022–23. RBI:n verkon nettomuutos sisältää muutkin pituusmuutokset. Hankekohtainen tavoitetahti perustuu syötettyyn kestoon. Yksikkökustannus on arvio jaettuna ilmoitetulla pituudella. Hintatasoa tai hankkeiden sisältöä ei ole vakioitu.

## Verkkotasot ja navigointi

Avaa kartan vasemman yläkulman Infrastructure-valikko. Valitse päätiet, rataverkko tai sähkölinjat. Lähennä Intiaan nähdäksesi pienemmät linjat. Voit piilottaa hankemerkit tarkastelun ajaksi. Napsauta linjaa avataksesi sen tiedot ja linkin samalle alueelle OpenStreetMapissa, OpenRailwayMapissa tai OpenInfraMapissa. Jos mittaus on päällä, napsautus lisää mittapisteen. Hankeosuudet-taso näyttää nimien perusteella tunnistetut OSM-osuudet 31 hankkeesta. Yhteydet ovat osittaisia. Poista tason valinta nähdäksesi alla olevien verkkotasojen tekniset tiedot. Osuuden pituus viittaa korostettuun karttaosaan. Päivämäärät ja tekniset arvot näkyvät saatavuuden mukaan.

Karttahistorian painikkeilla ja näppäimillä `[` ja `]` voit palata edelliseen näkymään ja siirtyä eteenpäin. Historia säilyy istunnon ajan. Shift-näppäin pohjassa voit rajata hiirellä suurennettavan alueen. Hae yksittäinen kohde BPT-tunnuksella, joka näkyy hankelistalla, hankeikkunassa, taulukossa ja CSV-viennissä.

Verkot ovat [Geofabrikin Intia-otteesta](https://download.geofabrik.de/asia/india.html) 19.12.2026. Aineisto © [OpenStreetMapin tekijät](https://www.openstreetmap.org/copyright), verkkotiedostot `public/networks/*.bin` on lisensoitu [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). Tiedoissa on katveita. Geometriat on yhdistelty ja yleistetty karttakäyttöön. Näkymä ei ole reaaliaikainen eikä sovellu mittatarkkaan suunnitteluun.

- Päätiet kattavat OSM-luokat motorway, trunk ja primary sekä niiden liittymät. Rataverkko sisältää luokat rail, narrow_gauge, light_rail ja subway. Sähköverkossa ovat line, minor_line ja cable.
- Zoomaustasolla 3 näkyvät tärkeimmät linjat. Lisää luokkia tulee näkyviin tasoilla 5,75–9. Tasolta 7 alkaen sovellus lukee tarkemmat geometriat. Selainversio lataa vain valitut verkkotasot sovelluksen omasta osoitteesta. HTML-versio sisältää ne valmiiksi.
- Aineiston voi luoda uudelleen Python-kirjastoilla osmium 4.4 ja shapely 2.2 ajamalla `python3 scripts/networks.py india-261219.osm.pbf /tmp/networks.osm.pbf`. Käytä uutta välitiedostopolkua vaihtaessasi lähdeaineistoa.

## Hankeseuranta

Avaa Seuranta yläpalkista tai näppäimellä 5. Hanketiedoista pääset suoraan valitun kohteen seurantaan.

- **Lähdevirta** näyttää artikkelin muokkausajan ja erillisen viimeisen onnistuneen tarkistusajan. Muokkaushistoria hakee pyynnöstä enintään 12 versiota. Tavumäärän muutos (B) kertoo tekstin koon muutoksesta.
- **Muutosloki** säilyttää selaimessa enintään 500 havaintoa eri tarkistuskertojen välillä. Seuranta ei tallenna jokaista välimuokkausta. Ilmoituslaskuri näyttää tallennettujen rekisterihankkeiden lähdemuutokset ja uudet ehdokkaat. Kuittaus on paikallinen.
- **Hanke-ehdokkaat** hakee kunkin viiden englanninkielisen Wikipedia-luokan 50 viimeksi lisättyä artikkelia 15 minuutin välein. Luokat ja haku ovat tiedostossa src/discovery.js. Sivut rajataan tunnisteen ja nimen avulla. Eri nimillä olevia päällekkäisyyksiä voi jäädä. Tallenna kiinnostavat ehdokkaat omaan luetteloon. Artikkelin nimi säilyy englanniksi. Violetti vinoneliö on erillinen karttataso vain koordinaatillisille ehdokkaille.
- **Kustannusarviot** vertailee ilmoitettuja arvioita rupioina. Palkin pituus suhteutetaan rajauksen suurimpaan arvioon. Puuttuvat arviot eivät ole nollia.

Yhteyden katketessa käytössä ovat viimeksi noudetut tiedot tai sovelluksen mukana toimitetut englanninkielisen Wikipedian artikkelien tunnisteet ja aikaleimat (src/revisionSeed.json, src/candidates.json). Ne eivät ole viranomaisvahvistuksia. Muutoksia haetaan sovelluksen ollessa näkyvissä. Ohjelmassa ei ole suljetun sovelluksen taustaseurantaa.

## Analyysi

Analyysi-paneelissa voit säätää tilastotason peittävyyttä, piilottaa hankkeet ja viedä rajauksen GeoJSON-tiedostoksi. Pisteet ja reitit ovat suuntaa antavia (WGS 84). Hankkeen paikkatietoanalyysi käyttää pallomaista etäisyyttä ja alkusuuntaa maantieteellisestä pohjoisesta myötäpäivään. Sädehaku käyttää hankkeiden viitepisteitä.

Tilastotasot perustuvat Reserve Bank of Indian julkaisuun Handbook of Statistics on Indian States, taulukot 139, 140 ja 141. Lähdelinkit ovat tiedostossa src/map/regions.json ja paneelissa. Valitse kartalta osavaltio tai käytä valikkoa. Pylväät ja vuosiliukusäädin vaihtavat kartan tilastovuotta. Valtateiden ja ratojen aikasarjat alkavat vuodesta 2015, uusiutuvan sähkön sarja vuodesta 2016. Valtateiden vuosi 2020 puuttuu. Vuosivalinta koskee vain tilastotasoa. Aluerajat esitetään nykyisellä karttapohjalla. Lähteen aluejaot voivat muuttua vuosien välillä. Sarjat tuotetaan scripts/import-rbi.py-skriptillä. Vuoden 2025 maaliskuun luvut kattavat verkkoon liitetyn uusiutuvan sähkötehon (pienvesivoima mukana) ja rataverkon pituuden. Valtateiden pituus on joulukuulta. Jammu ja Kashmir sekä Ladakh näkyvät liikennetasoilla yhteisluvulla. Dadra ja Nagar Haveli sekä Daman ja Diu on laskettu yhteen sähkötehossa. Aluerajat on yksinkertaistettu Natural Earthin 1:10m-aineistosta. Harmaa väri tarkoittaa puuttuvaa tietoa.

### Satelliittivertailu

Analyysi-paneelin NASA Terra MODIS hakee pyydetyn päivän luonnollisten värien kuvia [NASA EOSDIS GIBS -palvelusta](https://www.earthdata.nasa.gov/data/tools/gibs). Valitse päivät ja vaihda A/B-painikkeilla. Pilvet, aineistoaukot ja viiveet voivat peittää havaintoja. Noin 250 metrin kuvapisteet soveltuvat alueellisiin muutoksiin. Suuremmilla zoomaustasoilla kuva suurennetaan. Wikipedia, katukartta ja satelliittikuvat käyttävät ulkopuolisia verkkopalveluita, joille näkyy pyynnön IP-osoite ja pyydetty aineisto.

## Kehitys

Käytä Node.js 24:ää ja npm:ää.

```sh
npm ci
npm start
```

`npm run dev` käynnistää selainversion paikalliseen kehitykseen. `npm run build` muodostaa staattisen sivuston hakemistoon `dist`. `npm run preview` palvelee tuotantokoontia paikallisesti.

`npm run portable` tuottaa itsenäisen selainversion tiedostoon `release/BharatTracker.html`. Kuvat, maastokartta ja Intian verkkotasot sisältyvät siihen. Katukartta ja lähdepäivitykset edellyttävät verkkoyhteyttä.

`npm run package` kokoaa työpöytäsovelluksen nykyiselle käyttöjärjestelmälle hakemistoon `release`. Windows x64 -paketin voi rakentaa komennolla `npm run package -- --platform=win32 --arch=x64`. Säilytä sovelluskansion kaikki tiedostot yhdessä.

## Tietojen päivitys

Peruskooste on tiedostossa [src/projects.js](src/projects.js). Tekniset lisätiedot ovat tiedostossa [src/specs.js](src/specs.js) ja henkilöiden taustat tiedostossa [src/people.js](src/people.js). Lähteinä ovat hankkeiden ja henkilöiden linkitetyt artikkelit sekä Wikimedia Commonsin tapahtumakuvaukset. Kustannukset voivat olla eri vuosilta ja käsittää eri vaiheita. Yksi crore vastaa kymmentä miljoonaa rupiaa. Kuvat voivat olla kuvituskuvia, jolloin siitä kerrotaan hanketiedoissa.

[src/feed.js](src/feed.js) hakee englanninkielisen Wikipedian MediaWiki-rajapinnasta uusimman version tunnisteen, ajan ja johdanto-osan. Haku tehdään käynnistyksessä, verkkoyhteyden palatessa ja viiden minuutin välein näkyvässä ikkunassa. Seuranta-näkymästä voi käynnistää haun käsin ja avata lähteessä tehdyn muutoksen.

Tila haetaan 30 artikkelin erissä. Tietolaatikon yksiselitteinen tilakenttä voidaan tulkita 13 hankkeelle. Muille ja tuntemattomille arvoille käytetään päivättyä peruskoostetta. Epäonnistuneessa haussa säilytetään aiempi aineisto. Artikkelin muokkaus ei yksin muuta tilaa. Työmailta ei ole suoraa mittausyhteyttä. Uudet hankkeet, budjetit, aikataulut ja henkilöyhteydet lisätään käsin.

Uuden hankkeen lisääminen edellyttää yksilöllistä tunnistetta, pistettä järjestyksessä leveysaste ja pituusaste, artikkelin nimeä ja kuvan lähdetietoja. Lisää virallisen sivun verkkotunnus myös [työpöytäsovelluksen sallittuihin kohteisiin](desktop/main.cjs). Lisää kuvalähteet tiedostoon `src/credits.json`.

## Aineistot

- [Natural Earth](https://www.naturalearthdata.com/) tarjoaa kartan valtio- ja osavaltiorajat, joet ja järvet (1:10m) sekä Natural Earth II -maastokartan (1:50m). Aineisto on rajattu, yksinkertaistettu ja sovitettu Mercator-projektioon. Rajat noudattavat lähteen esitystä.
- Tarkka verkkokartta © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright). Huomioi [karttapalvelun käyttöehdot](https://operations.osmfoundation.org/policies/tiles/) laajassa jakelussa.
- Pienennettyjen Wikimedia Commons -kuvien tekijät, lähteet ja lisenssit löytyvät [kuvaluettelosta](src/credits.json) sekä sovelluksen näkymistä. Hankkeiden Wikipedia-linkit ovat hankekoosteessa.
- [Kirjastojen ja kirjasintyypin lisenssit](public/licenses.txt).

Luo hankkeiden OSM-osuudet komennolla `python3 scripts/project-lines.py /tmp/networks.osm.pbf`. Tiedosto `src/map/project-lines.json` kuuluu samaan ODbL-aineistoon kuin verkkotasot.
