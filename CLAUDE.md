# Svetainės repozitorijos taisyklės

Statinė „Astro“ svetainė minkštų baldų pertraukimo paslaugai. Kodo komentarai, įrašymo žinutės ir visi lankytojui ar užsakovei matomi tekstai – lietuviški. Repozitorija vieša: jokių slaptažodžių, raktų, vidinių užduočių ar ataskaitų.

Turinį tvarko pati užsakovė per `/admin`, dažniausiai telefonu, – ne techninis žmogus. Darbų, kainų, atsiliepimų ir paslaugų aprašų pačiam nerašyti; bandomojo turinio į `src/darbai` ir `src/data` nedėti.

## Komandos

| Komanda | Ką daro |
|---|---|
| `npm run dev` | kūrimo režimas; `/admin` atsidaro adresu `/admin/index.html` |
| `npm run build` | kūrimas į `dist/`; turi praeiti be klaidų |
| `npm run check` | tipų patikra |
| `npm test` | vienetų testai ir bandomieji kūrimai (be tinklo) |
| `npm run test:ekranai` | 13 ekranų pločių, sąveika ir `/admin`, „Chromium“ ir „WebKit“; pirmą kartą – `npx playwright install chromium webkit` |
| `npm run nuorodos` | vidinių nuorodų patikra kataloge `dist/` |

Prieš siunčiant: `npm run build`. Pakeitus kodą ar išvaizdą – dar `npm run check`, `npm test`, `npm run nuorodos`, `npm run test:ekranai`. `npm run check` nepaleisti kartu su kūrimu ar testais: „Astro“ juose naudoja bendrą `.astro/`.

## Struktūra

```
src/darbai/       darbai: <data-pavadinimas>/index.yml ir nuotraukos šalia (kuria /admin; kol darbų nėra, nėra ir katalogo)
src/data/         vieno failo skiltys: pradzia, paslaugos, kainos, kontaktai, nustatymai
src/lib/          logika. atranka – kurie darbai kur rodomi; darbai – jų skaitymas; duomenys – kitų skilčių skaitymas;
                  nuotraukos – dydžiai; apdorojimas – kopijų kūrimas; bukle, talpa, github – vieta ir publikavimo
                  būsena; telefonas, tekstas, datos – pavidalai; aplinka – ką kurti (tikrą ar bandomąjį turinį);
                  meniu – meniu ir poraštės punktai
src/components/   puslapių dalys; KontaktuMygtukai – skambinti, laiškas, „Facebook“ (kontaktų blokui ir darbo kvietimui)
src/scripts/      naršyklės skriptai: palyginimas, zymes, perziura, skiltis – lankytojui; bukle – būklės puslapiui; rodiklis ir
                  ikelimai – administravimo langui (/admin/rodiklis.js, /admin/ikelimai.js)
src/pages/nuotraukos/   publikuoja apdorotas nuotraukas; src/pages/admin/ – būklės puslapis, busena.json, lango skriptai
src/styles/       baldai.css – dizaino etalono kopija; priedai.css – tai, ko etalone nėra; sriftai.css
public/admin/     „Sveltia CMS“ langas, jo nustatymai ir pati CMS (sveltia-cms-<versija>/)
scripts/          talpos saugiklis ir nuorodų patikra
tests/            *.test.ts – vienetų testai, *.ekranai.ts – „Playwright“; bandomasis-turinys.mjs – turinio variantai,
                  pavyzdziai/ – piešiniai ir išgalvoti darbai; kontrastas.ts – kontrasto matavimas puslapyje
.github/workflows/deploy.yml   testai, kūrimas, ar telpa, publikavimas
```

## Turinio modelis

- Laukas keičiamas trijose vietose kartu: `src/lib/darbai.ts` arba `src/lib/duomenys.ts`, `public/admin/config.yml` ir jį rodantis puslapis (ar laukai sutampa, tikrina `tests/cms.test.ts`).
- Skaitymas tyčia atlaidus: užsakovės klaida neturi sustabdyti kūrimo. Netinkama reikšmė laikoma neįvesta; darbas be pavadinimo ar be nė vienos tinkamos nuotraukos praleidžiamas, sugadinta ar dingusi nuotrauka – taip pat, o apie tai įspėjama (`ispeti()`; „Actions“ lange – geltonas pranešimas). Lankytojas niekada nemato sulūžusio paveikslėlio.
- Turinys – ne „Astro“ turinio kolekcijos, o tiesiai skaitomi YAML failai: kolekcijoms sugadinta nuotrauka sustabdytų kūrimą. Todėl katalogo `src/content` nėra.
- Darbo adresas – jo katalogo vardas `YYYY-MM-DD-pavadinimas`; jis nustatomas sukūrus ir vėliau nekeičiamas, net pakeitus pavadinimą ar datą. Rodoma ir rikiuojama data – laukas `data`; jo nesant – data iš katalogo vardo.
- Rūšys – `RUSYS` (`atranka.ts`); jų `id` yra ir adrese (`/darbai/#kedes`), todėl nekeičiamas.
- Meniu ir poraštės punktai – tik iš `meniu()` (`meniu.ts`); poraštė prideda „Privatumas“. Paslaugų skyriaus vardas – `PASLAUGU_SKYRIUS`; taip pat vadinamas ir jo sąrašas `config.yml`.
- Kol darbų nėra, į `/darbai/` niekas neveda, puslapis pažymėtas `noindex`, o svetainės žemėlapyje jo nėra; įkėlus pirmą darbą viskas atsiranda savaime. Žemėlapis (`astro.config.mjs`) praleidžia kiekvieną puslapį su `noindex`.
- Tuščia skiltis ar laukas nerodomi: nei skyrius, nei meniu punktas, nei eilutė. Rūšies žymė rodoma tik esant tos rūšies darbų, o jei visi vienos rūšies – žymių nėra.
- Telefonas rodomas taip, kaip surenkamas – „+370 676 64269“, kad ir kaip įvestas (`telefonas.ts`), ir dedamas tik per `Telefonas.astro`. Skaitmenys – niekada antraščių šriftu.
- Kabutės lietuviškos: „…“. Neskaidomus tarpus deda `tarpai()` iš `tekstas.ts`.

## Nuotraukos

- `/admin` nuotrauką dar naršyklėje sumažina iki 1600 px, pasuka pagal telefono žymą, paverčia WebP (kokybė 80) ir pašalina metaduomenis, tarp jų ir fotografavimo vietą. Taigi repozitorijoje GPS nėra. Failai, įkelti kitu keliu (per „GitHub“), repozitorijoje lieka tokie, kokie yra, bet nepublikuojami: publikuojamos tik kopijos.
- Kopijas daro `apdorojimas.ts` (`sharp`), ne „Astro“ `getImage()`. Vardas – `<turinio atspaudas>-<plotis>.webp`; pločiai ir jų pagrindimas – `nuotraukos.ts`. Jau sumažinta `/admin` nuotrauka publikuojama neperkoduota. Pirmoji nuotrauka gauna ir JPEG kopiją nuorodos paveikslėliui.
- Kopijos tarp kūrimų laikomos podėlyje (`node_modules/.astro/nuotraukos-q80`; „Actions“ jį išsaugo `withastro/action`). Pakeitus kokybę ar apdorojimą, pakeisti podėlio katalogo vardą (`NUOTRAUKU_PODELIS`).
- Pakeitus dydžius ar kokybę, perskaičiuoti `NUOTRAUKOS_KOEFICIENTAS` ir `NUOTRAUKOS_PEDSAKAS` (`bukle.ts`): pagal juos sprendžiama, ar naujos nuotraukos tilps.
- HEIC („iPhone“): „Safari“ jį atveria pati, o „Chrome“ lange CMS atsisiunčia iššifravimo biblioteką iš `unpkg.com`. Neatveriamo failo CMS nepriima.

## Išvaizda

- `src/styles/baldai.css` – dizaino etalono kopija, jos nekeisti. Papildymai – `priedai.css`, tais pačiais kintamaisiais.
- Trys pakopos: telefonas (iki 48rem), planšetė stačiai (iki 62rem), kompiuteris. Tikrinama nuo 320 px: niekas neišlenda, antraščių žodžiai nelaužomi, telefono numeris vienoje eilutėje, liečiami valdikliai – ne mažesni kaip 44 px (teksto nuorodoms – `::after`).
- Darbas viršuje: pasirinktas per `/admin`; kitaip naujausias su „prieš“; kitaip naujausias; darbų nėra – viršus be nuotraukos (`virsausDarbas`).
- Palyginimas – nematomas `<input type="range">` per visą rėmelį. Pele tempiama iš bet kurios vietos; pirštu (`pointer: coarse`) – tik už sagos: slankiklis liečiamas tik per savo rankenėlę, todėl braukiant per nuotrauką puslapis slenka, o skirtukas nejuda. Rodyklės stumia po 5 % (`palyginimas.ts`; ne `step`, kad tempiama būtų tolygiai). Žymos „Prieš“ ir „Po“ kerpamos su savo puse.
- Vieno darbo puslapyje nuotrauka „po“ dar ir nuoroda į peržiūros langą: pirštu bakstelima nuotrauka, pele – „Padidinti“ (tos pačios nuorodos dalis, todėl klaviatūrai antro sustojimo nėra). Pradžioje bakstelėjimas nieko nedaro, o į darbą veda nuoroda po palyginimu.
- Peržiūros langas – atskiras naršyklės istorijos įrašas (`perziura.ts`): „Atgal“ jį uždaro, uždarius kitaip įrašas atsukamas. Uždarius puslapis lieka ties paskutine žiūrėta nuotrauka.
- Pradžioje – 6 naujausi darbai (`KIEK`), „Visi darbai“ – tik kai jų daugiau. Vienintelis darbas rodomas viršuje, todėl skyriaus „Darbai“ tada nėra. Vienas ar du darbai sąraše – dviejų stulpelių tinklelis (`darbai--keli`).
- Kitos plytelės, kurių gali prireikti paspaudus žymę, laukia `<template data-kitos>`: jų nuotraukos nesiunčiamos.
- Fokuso rėmelio spalva – `--fokusas` (`priedai.css`): šviesiame fone tamsusis žalvaris, tamsiame – žalvaris. Naujai tamsiai vietai nurodyti ją atskirai.
- Vieno darbo puslapio dešinė skiltis kompiuteryje limpa; netelpanti į langą – apačia (`skiltis.ts` stiliams praneša jos aukštį).
- 62–70rem lange antraštės mygtukas – be numerio: su keturiais meniu punktais jis netilptų.
- Be „JavaScript“: vietoj palyginimo – nuotrauka „po“ su žyme, žymių nėra, nuotraukos atsidaro kaip paprastos nuorodos. Kas be jo neveikia, žymima klase `js-only`.
- Viešuose puslapiuose – jokių išorinių užklausų, slapukų ir naršyklės saugyklos, todėl slapukų pranešimo nėra (tikrina `isvaizda.ekranai.ts`). Pridėjus ką nors iš kitur, pirmiausia spręsti dėl `/privatumas/`.
- „Astro“ praleidžia tarpus tarp eilutėmis atskirtų elementų; kur tarpas svarbus – `{' '}` arba viena eilutė.

## Testai

- `npm test` vykdomas ir „Actions“ prieš kiekvieną publikavimą: nepraėjus – nepublikuojama. Todėl testai negali priklausyti nuo to, ką galima pakeisti per `/admin` (`src/darbai`, `src/data`), nuo šios dienos ir nuo tinklo. Turinį imti iš `tests/bandomasis-turinys.mjs`.
- Jei po kodo pakeitimo testai nepraėjo, stovi ir užsakovės publikavimas – taisyti iškart.
- „Actions“ aplinka skiriasi nuo kompiuterio (`GITHUB_ACTIONS`, `CI`, „Linux“). Prieš siunčiant pakeistus testus paleisti ir `GITHUB_ACTIONS=true CI=true npm test`.
- Ekranų testai „Actions“ nevykdomi – juos paleisti vietoje. Kiti turinio variantai (`tests/serveris.mjs`; aprašyti `bandomasis-turinys.mjs`) – `/be-darbu/`, `/vienas/`, `/vienas-be-pries/`, `/be-pries/` (du darbai), `/trys/`, `/pasirinktas/` (devyni ir kainos); kiekvieno – pradžia, `darbai/` ir naujausias darbas `darbas/`.
- Kontrastas (tekstas 4,5:1, valdiklių ribos ir fokusas 3:1), antraščių lygiai, tuščia juosta virš poraštės ir išlindimas už ekrano matuojami visuose puslapiuose (`isvaizda.ekranai.ts`).
- Tikrą braukimą pirštu „Playwright“ leidžia imituoti tik „Chromium“. „WebKit“ tikrinama, kas yra po pirštu ir bakstelėjimas; pakeitus palyginimą – išbandyti ir tikru „iPhone“.
- Bandomasis kūrimas valdomas kintamaisiais `BP_TURINYS` (turinio katalogas) ir `BP_BANDYMAS` (vardas; rezultatas – `.bandymai/<vardas>`, savas nuotraukų podėlis).
- Testuose – tik piešiniai, ne tikros nuotraukos.

## Talpa ir būklė

- `dist/` gali užimti ne daugiau kaip `TALPOS_RIBA` (980 MB; „GitHub Pages“ leidžia 1 GB). Visos ribos, būsenos ir jų tekstai – `src/lib/bukle.ts`.
- Kūrimo gale `astro.config.mjs` integracija `svetainesTalpa` suskaičiuoja `dist/` ir įrašo `admin/busena.json`. Failas viešas – asmens duomenų į jį nedėti. Ši integracija turi likti paskutinė.
- `scripts/talpa.mjs` („Ar svetainė telpa“) viršijus ribą darbą baigia klaida ir nepublikuojama; lankytojams lieka ankstesnė versija. Išbandyti: `BP_TALPOS_RIBA=1000000 node scripts/talpa.mjs` po `npm run build`. Ištrynus darbą per `/admin`, ištrinamos ir jo nuotraukos, o svetainė publikuojama pati.
- `/admin/bukle/` ir rodiklis publikavimo būseną sužino iš viešos „GitHub“ API be rakto (60 užklausų per valandą iš vieno adreso), todėl užklausų nedauginti: kai viskas gerai, jų dvi.
- Darbų ir žingsnių vardai („Kūrimas“, „Ar svetainė telpa“) ir antraštė `VIRSYTA_ANTRASTE` skaitomi per API (`github.ts`) – keičiant pataisyti ir ten. `LAIKO_RIBA` turi sutapti su `deploy.yml` darbo „Kūrimas“ `timeout-minutes` (tikrina testas).

## Administravimas

- „Sveltia CMS“ laikoma `public/admin/sveltia-cms-<versija>/`, kad langas veiktų ir sutrikus `unpkg.com`. Konsolėje ji primena apie naujesnę versiją – tai ne klaida. Atnaujinti:
  1. perskaityti versijų pakeitimus, atsisiųsti paketą: `npm pack @sveltia/cms@<versija>` (laikiname kataloge) ir sutikrinti jo sumą su `npm view @sveltia/cms@<versija> dist.integrity`;
  2. sukurti naują katalogą: `dist/sveltia-cms.js`, visas `dist/chunks/` (be `.map`) ir `LICENSE.txt`; senąjį ištrinti;
  3. `index.html` pakeisti versiją adrese ir `integrity` (`openssl dgst -sha384 -binary sveltia-cms.js | openssl base64 -A`);
  4. jei CMS prašo kitos „Immutable“ ar „Transliterate“ versijos (pasako `npm test`), pakeisti ir ją: katalogą šalia CMS ir `importmap`;
  5. `npm test`, `npm run test:ekranai`, tada išbandyti `/admin` prisijungus.
- `.gitattributes` CMS failams draudžia keisti eilučių pabaigas – kitaip nesutaptų kontrolinė suma ir langas neatsidarytų.
- Iš svetimų serverių CMS vis dar siunčiasi šriftus, ženklų šriftą ir HEIC biblioteką, o `unpkg.com` klausia, ar yra naujesnė versija. Viso to nepasiekiant langas veikia, tik vietoj ženklų matomi jų vardai, o „Chrome“ nepriima HEIC.
- `src/scripts/rodiklis.ts` – talpos juostelė po CMS; `ikelimai.ts` – neleidžia išsaugoti darbo, kurio nuotraukos netilptų. Neatpažinus lango ar negavus duomenų – nerodoma ir netrukdoma.
- `skip_ci` nenurodyta tyčia: kiekvienas išsaugojimas publikuojamas, o mygtukas yra vienas – „Save“. Nurodžius bet kurią reikšmę, atsirastų „Publish Changes“ ir „Save without Publishing“.
- Išjungta tai, ko užsakovei nereikia: peržiūra, antra skiltis, „AI Assistant“, svetimų nuotraukų bibliotekos, adreso (`slug`) keitimas. „Save as Template…“ konfigūracija nepaslepiama.
- Pakeitus lauko pavidalą, jau atidarytas langas dirba su sena konfigūracija, kol neperkraunamas. Todėl skaitymas turi suprasti abu pavidalus.
- Darbų įrašų žinutės – savos; vieno failo skiltims – bendros (`backend.commit_messages`), nes ten `{{collection}}` virsta žodžiu „Failai“.
- Išbandyti be prisijungimo: `npm run dev` → `/admin/index.html` → „Work with Local Repository“ (Chrome arba Edge); po bandymo pakeitimus atšaukti. Testuose tą patį daro `atidarytiVietineSaugykla()` (`tests/cms.ts`): katalogas – naršyklės failų sistemoje, atšaukti nieko nereikia.

## Publikavimas

- `deploy.yml` – `push` į `main` ir rankinis paleidimas: testai → kūrimas → ar telpa → publikavimas. Planinių darbų nėra: svetainėje niekas nepriklauso nuo dienos.
- `queue: max` reikalingas: be jo laukiantis darbas atšaukiamas atsiradus naujesniam, ir būklės puslapis rodytų nepavykusį išsaugojimą.
- Siunčiama tik į `main`, niekada `--force`, prieš tai – `git pull --rebase`, nes turinį gali būti pakeitusi užsakovė.

## Kai atsiras domenas

1. `src/lib/adresas.ts` – `SVETAINE`; `public/robots.txt` – svetainės žemėlapio adresas; `public/admin/config.yml` – `site_url` ir `display_url`; `README.md` – nuorodos.
2. `config.yml` skiltyje „Svetainės nustatymai“ pridėti lauką `domenas_iki` („Domenas apmokėtas iki“, data `YYYY-MM-DD`) – to pareikalaus ir `tests/cms.test.ts` – ir įrašyti datą į `src/data/nustatymai.yml`. Būklės puslapyje domeno eilutė atsiras pati.
3. „GitHub“ → Settings → Pages → Custom domain. Failo `CNAME` nereikia: publikuojama per „Actions“.
