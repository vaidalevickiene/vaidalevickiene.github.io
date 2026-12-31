/* Sudaro bandomąjį svetainės turinį kataloge .bandymai/ (į repozitoriją jis nepatenka). Pagrindas – piešiniai ir
   pavyzdžiai iš tests/pavyzdziai, o ne tikras svetainės turinys: testai vykdomi prieš publikuojant ir neturi
   priklausyti nuo to, ką įvedė užsakovė. */
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import YAML from 'yaml';
import { SIENOS, piesinys } from './pavyzdziai/baldai.mjs';
import { DARBAI, KAINOS, KONTAKTAI, PASLAUGOS, PRADZIA, id } from './pavyzdziai/darbai.mjs';

/** Telefono įrašyti duomenys: fotografavimo vieta (GPS), modelis ir pasukimas. */
export const TELEFONO = { IFD0: { Make: 'Telefonas', Model: 'Bandomasis' }, IFD3: { GPSLatitudeRef: 'N', GPSLatitude: '55/1 46/1 0/1', GPSLongitudeRef: 'E', GPSLongitude: '21/1 15/1 0/1' } };

/** Darbo nuotraukos: antra – stačia, kitos – vis kitokio mastelio. */
async function nuotraukos(katalogas, d, i) {
  mkdirSync(katalogas, { recursive: true });
  const platus = ['sofa', 'kampas', 'kedes'].includes(d.scena);
  const foto = (vardas, x) => sharp(Buffer.from(piesinys({ scena: d.scena, spalva: d.spalva, siena: SIENOS[i % SIENOS.length], ...x }))).webp({ quality: 80 }).toFile(path.join(katalogas, vardas));
  const vardai = Array.from({ length: d.nuotraukos }, (_, nr) => `foto-${nr + 1}.webp`);
  await Promise.all([
    ...vardai.map((v, nr) => foto(v, nr === 1 ? { plotis: 1200, aukstis: 1600 } : { mastelis: nr === 0 && platus ? 0.8 : 1 + nr * 0.12, siena: SIENOS[(i + nr) % SIENOS.length] })),
    ...(d.pries ? [foto('pries.webp', { spalva: '#a89880', nudevetas: true, mastelis: platus ? 0.8 : 1 })] : []),
  ]);
  return { nuotraukos: vardai, ...(d.pries ? { pries: 'pries.webp' } : {}) };
}

/** Turinio variantai. `darbai` – kurie iš pavyzdinių (nenurodyta – visi devyni), `virsuje` – pasirinktas pradžiai. */
const VARIANTAI = {
  pilnas: {},
  'be-darbu': { darbai: [], paslaugos: [], kontaktai: { vardas: '', facebook: null } },
  vienas: { darbai: [DARBAI[0]] },
  'vienas-be-pries': { darbai: [DARBAI[2]], kontaktai: { epastas: '', facebook: '' } },
  'be-pries': { darbai: DARBAI.filter((d) => d.rusis === 'Kėdės' && !d.pries), virsuje: '2020-01-01-istrintas' },
  trys: { darbai: DARBAI.slice(0, 3), kainos: KAINOS },
  pasirinktas: { virsuje: id(DARBAI[4]), kainos: KAINOS },
};

/** @typedef {keyof typeof VARIANTAI | 'tuscias'} Rusis
    pilnas – devyni darbai, paslaugos, be kainų; `netvarkingi` prideda ir nepilnų bei sugadintų;
    tuscias – neužpildyta nieko; be-darbu – yra tik kontaktai, be „Facebook“;
    vienas – vienintelis darbas su „prieš“ ir aprašymu; vienas-be-pries – be jų, o kontaktuose – tik telefonas;
    be-pries – du vienos rūšies darbai be „prieš“, o pasirinktas viršuje – ištrintas;
    trys – trys darbai ir kainos; pasirinktas – devyni darbai, viršuje pasirinktas be „prieš“, yra kainos
    @param {Rusis} rusis
    @param {string} vardas – katalogo vardas, kad vienu metu vykdomi testai vienas kitam netrukdytų
    @param {boolean} netvarkingi */
export async function paruostiTurini(rusis, vardas = rusis, netvarkingi = false) {
  const saknis = path.resolve('.bandymai', `turinys-${vardas}`);
  rmSync(saknis, { recursive: true, force: true });
  mkdirSync(path.join(saknis, 'data'), { recursive: true });
  const aplinka = { BP_TURINYS: saknis };
  const rasyti = (f, duomenys) => {
    mkdirSync(path.dirname(path.join(saknis, f)), { recursive: true });
    writeFileSync(path.join(saknis, f), typeof duomenys === 'string' ? duomenys : YAML.stringify(duomenys));
  };
  if (rusis === 'tuscias') {
    // Neužpildyta nieko, o keli laukai – netinkami: svetainė vis tiek turi susikurti
    rasyti('data/pradzia.yml', '');
    rasyti('data/paslaugos.yml', { paslaugos: null });
    rasyti('data/kainos.yml', { eilutes: [{ pavadinimas: 'Be kainos' }, null, 'tekstas'], pastaba: 'Pastaba be eilučių' });
    rasyti('data/kontaktai.yml', '{ne yaml');
    return aplinka;
  }

  const v = VARIANTAI[rusis];
  rasyti('data/pradzia.yml', { ...PRADZIA, ...(v.virsuje ? { darbas: v.virsuje } : {}) });
  rasyti('data/paslaugos.yml', { paslaugos: v.paslaugos ?? PASLAUGOS });
  rasyti('data/kainos.yml', v.kainos ?? { eilutes: [] });
  rasyti('data/kontaktai.yml', { ...KONTAKTAI, ...v.kontaktai });
  rasyti('data/nustatymai.yml', {});
  await Promise.all((v.darbai ?? DARBAI).map(async (d) => {
    const katalogas = path.join(saknis, 'darbai', id(d));
    const foto = await nuotraukos(katalogas, d, DARBAI.indexOf(d));
    rasyti(`darbai/${id(d)}/index.yml`, { pavadinimas: d.pavadinimas, rusis: d.rusis, ...foto, ...(d.aprasas ? { aprasas: d.aprasas } : {}), data: d.data });
  }));
  if (netvarkingi) await netvarkingiDarbai(rasyti, saknis);
  return aplinka;
}

/** Seni darbai su viskuo, kas gali nutikti: kitokie formatai, sugadinti failai, trūkstami laukai. */
async function netvarkingiDarbai(rasyti, saknis) {
  const failas = (darbas, vardas) => path.join(saknis, 'darbai', darbas, vardas);
  const foto = async (darbas, vardas, x, keisti = (s) => s) => {
    mkdirSync(path.dirname(failas(darbas, vardas)), { recursive: true });
    await keisti(sharp(Buffer.from(piesinys({ scena: 'kede', spalva: '#5b7f95', ...x })))).toFile(failas(darbas, vardas));
  };
  const darbas = (d, laukai) => rasyti(`darbai/${d}/index.yml`, laukai);

  // Stačiai laikytas telefonas: pikseliai gulsti, o pasukimo žyma (6) sako „pasukti 90° pagal laikrodžio rodyklę“
  await Promise.all([
    foto('2025-05-09-pasukta', 'IMG_1.jpg', { plotis: 2400, aukstis: 3200 }, (s) => s.rotate(-90).withExif(TELEFONO).withMetadata({ orientation: 6 }).jpeg()),
    foto('2025-05-09-pasukta', 'pries.jpg', { plotis: 3200, aukstis: 2400, nudevetas: true }, (s) => s.rotate(180).withExif(TELEFONO).withMetadata({ orientation: 3 }).jpeg()),
    foto('2025-05-08-stacios', 'a.webp', { plotis: 900, aukstis: 1600 }, (s) => s.webp()),
    foto('2025-05-08-stacios', 'b.webp', { plotis: 700, aukstis: 1600 }, (s) => s.webp()),
    foto('2025-05-07-placios', 'a.webp', { scena: 'sofa', plotis: 1600, aukstis: 600 }, (s) => s.webp()),
    foto('2025-05-07-placios', 'b.webp', { scena: 'sofa', plotis: 1600, aukstis: 500 }, (s) => s.webp()),
    foto('2025-05-06-maza', 'maza.png', { plotis: 120, aukstis: 90 }, (s) => s.png()),
    foto('2025-05-05-dalis-sugadinta', 'gera.webp', {}, (s) => s.webp()),
    foto('2025-05-04-be-pavadinimo', 'a.webp', {}, (s) => s.webp()),
    foto('2025-05-01-be-datos', 'a.webp', {}, (s) => s.webp()),
    foto('be-datos-visai', 'a.webp', { plotis: 400, aukstis: 300 }, (s) => s.webp()),
  ]);
  darbas('2025-05-09-pasukta', { pavadinimas: 'Bandomoji pasukta nuotrauka', rusis: 'Kėdės', nuotraukos: ['IMG_1.jpg'], pries: 'pries.jpg', data: '2025-05-09' });
  darbas('2025-05-08-stacios', { pavadinimas: 'Bandomosios stačios nuotraukos su labai ilgu pavadinimu, kuris telefone netelpa į dvi eilutes', rusis: 'Kėdės', nuotraukos: ['a.webp', 'b.webp'], data: '2025-05-08' });
  darbas('2025-05-07-placios', { pavadinimas: 'Bandomosios plačios nuotraukos', rusis: 'Sofos ir kampai', nuotraukos: ['a.webp', 'b.webp'], data: '2025-05-07' });
  darbas('2025-05-06-maza', { pavadinimas: 'Bandomoji maža nuotrauka', rusis: 'Kėdės', nuotraukos: 'maza.png', data: '2025-05-06' });
  // Pirmoji nukirsta pusiau, antra – ne nuotrauka, trečios nėra: lieka viena tinkama, „prieš“ nerodoma
  const sveika = await sharp(failas('2025-05-05-dalis-sugadinta', 'gera.webp')).jpeg().toBuffer();
  writeFileSync(failas('2025-05-05-dalis-sugadinta', 'nukirsta.jpg'), sveika.subarray(0, sveika.length / 2));
  writeFileSync(failas('2025-05-05-dalis-sugadinta', 'tekstas.webp'), 'tai ne nuotrauka');
  darbas('2025-05-05-dalis-sugadinta', { pavadinimas: 'Bandomasis iš dalies sugadintas', rusis: 'Tokios rūšies nėra', nuotraukos: ['nukirsta.jpg', 'tekstas.webp', 'nera.webp', 'gera.webp'], pries: 'tekstas.webp', data: '2025-05-05' });
  darbas('2025-05-04-be-pavadinimo', { rusis: 'Kėdės', nuotraukos: ['a.webp'], data: '2025-05-04' });
  darbas('2025-05-03-be-nuotrauku', { pavadinimas: 'Bandomasis be nuotraukų', rusis: 'Kėdės', data: '2025-05-03' });
  mkdirSync(path.join(saknis, 'darbai/2025-05-02-sugadintas'), { recursive: true });
  writeFileSync(failas('2025-05-02-sugadintas', 'a.webp'), 'tai ne nuotrauka');
  darbas('2025-05-02-sugadintas', { pavadinimas: 'Bandomasis sugadintas', rusis: 'Kėdės', nuotraukos: ['a.webp'], data: '2025-05-02' });
  darbas('2025-05-01-be-datos', { pavadinimas: 'Bandomasis be datos', rusis: 'Kita', nuotraukos: ['a.webp'] });
  darbas('be-datos-visai', { pavadinimas: 'Bandomasis visai be datos', rusis: 'Kita', nuotraukos: ['a.webp'], data: 'vakar' });
  rasyti('darbai/2025-04-01-ne-yaml/index.yml', 'pavadinimas: "neuždaryta\n  - x');
  mkdirSync(path.join(saknis, 'darbai/2025-03-01-tuscias-katalogas'), { recursive: true });
}
