/* Telefono numeriai, datos, tekstai ir kontaktų laukai */
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { after, test } from 'node:test';
import YAML from 'yaml';
import { arData, ilgaData, metaiMenuo, siandienLietuvoje } from '../src/lib/datos.ts';
import { adresas, istrauka, kiekis, nuotrauku, pastraipos, tarpai } from '../src/lib/tekstas.ts';
import { telefonas } from '../src/lib/telefonas.ts';

const TURINYS = mkdtempSync(path.join(tmpdir(), 'bp-tekstas-'));
mkdirSync(path.join(TURINYS, 'data'));
after(() => rmSync(TURINYS, { recursive: true, force: true }));
// Turinio katalogas nustatomas įkeliant modulį
process.env.BP_TURINYS = TURINYS;
const { kainos, kontaktai, paslaugos, svetainesAprasas } = await import('../src/lib/duomenys.ts');
const irasyti = (f: string, duomenys: object): void => writeFileSync(path.join(TURINYS, 'data', f), YAML.stringify(duomenys));
const beTarpu = (t: string): string => t.replaceAll('\u00a0', ' ');

test('telefonas: rodomas tas pats numeris, kuris surenkamas', () => {
  for (const x of ['0 676 64269', '+370 676 64269', '8 676 64269', '(8-676) 64269', '867664269', '0037067664269', 'Tel. +370 676 64269', ' 0-676-64269 ']) {
    assert.deepEqual(telefonas(x), { rodomas: '+370 676 64269', nuoroda: 'tel:+37067664269' }, x);
  }
  assert.equal(telefonas('8 5 2123456').rodomas, '+370 5 2123456');
  assert.equal(telefonas('(8 46) 123456').rodomas, '+370 46 123456');
  for (const x of ['', '112', '0 676 6426', '+371 29 123 456', '0 676 64269 (Vaida)']) assert.equal(telefonas(x).nuoroda, null, x);
});

test('datos', () => {
  assert.deepEqual(['2026-12-30', '2028-02-29', '2026-02-29', '2026-13-01', '2026-1-1', ''].map(arData), [true, true, false, false, false, false]);
  assert.equal(beTarpu(ilgaData('2026-12-05')), '2026 m. gruodžio 5 d.');
  assert.equal(beTarpu(metaiMenuo('2026-12-05')), '2026 m. gruodis');
  assert.equal(siandienLietuvoje(new Date('2026-12-30T22:30:00Z')), '2026-12-31');
});

test('tekstai', () => {
  assert.deepEqual([1, 2, 10, 11, 21, 22, 112].map(nuotrauku), ['1 nuotrauka', '2 nuotraukos', '10 nuotraukų', '11 nuotraukų', '21 nuotrauka', '22 nuotraukos', '112 nuotraukų']);
  assert.equal(kiekis(12, 'darbas', 'darbai', 'darbų'), '12 darbų');
  assert.deepEqual(pastraipos('Viena.\n\nDvi.\nTrys. \n'), ['Viena.', 'Dvi.', 'Trys.']);
  assert.equal(istrauka('Trumpas tekstas.'), 'Trumpas tekstas.');
  assert.equal(istrauka(`${'Žodis '.repeat(15)}galas. Kitas ${'sakinys '.repeat(20)}`), `${'Žodis '.repeat(15)}galas.`);
  assert.ok(istrauka('žodis '.repeat(60)).length <= 161);
  assert.equal(tarpai('Per 14 d. nuo 25 € – pigu'), 'Per 14\u00a0d. nuo 25\u00a0€\u00a0– pigu');
  assert.equal(adresas('Rūtų tak. 4, Žiaukos, Klaipėdos r.'), 'Rūtų\u00a0tak.\u00a04, Žiaukos, Klaipėdos\u00a0r.');
});

test('kontaktai: netinkami laukai nerodomi, tušti – ne klaida', (t) => {
  const ispejimai = t.mock.method(console, 'warn', () => undefined).mock;
  irasyti('kontaktai.yml', { telefonas: '0 676 64269', epastas: 'a@b.lt', facebook: 'www.facebook.com/x', adresas: 'Rūtų tak. 4' });
  let k = kontaktai();
  assert.equal(k.facebook, 'https://www.facebook.com/x');
  assert.equal(k.zemelapis, 'https://www.google.com/maps/search/?api=1&query=R%C5%ABt%C5%B3%20tak.%204');
  assert.deepEqual([k.skambinti, k.yra, k.vardas], [true, true, '']);
  irasyti('kontaktai.yml', {});
  k = kontaktai();
  assert.deepEqual([k.skambinti, k.yra, k.zemelapis], [false, false, '']);
  assert.equal(ispejimai.callCount(), 0);
  irasyti('kontaktai.yml', { telefonas: 'skambinkite', epastas: 'ne paštas', facebook: 'vaida' });
  k = kontaktai();
  assert.deepEqual([k.skambinti, k.yra, k.epastas, k.facebook], [false, true, '', '']);
  assert.equal(ispejimai.callCount(), 2);
});

test('kainos ir paslaugos: tuščios ir nepilnos eilutės praleidžiamos', () => {
  irasyti('kainos.yml', { eilutes: [{ pavadinimas: 'Kėdė', kaina: 25 }, { pavadinimas: 'Be kainos' }, null, 'x'] });
  assert.deepEqual(kainos(), { eilutes: [{ pavadinimas: 'Kėdė', kaina: '25' }], pastaba: '' });
  irasyti('paslaugos.yml', { paslaugos: ['Kėdės', '', null, ' Foteliai '] });
  assert.deepEqual(paslaugos(), ['Kėdės', 'Foteliai']);
});

test('aprašymas paieškai: iš nustatymų, o jų nesant – pradžios puslapio sakinys ir vietovė', () => {
  irasyti('pradzia.yml', { sakinys: 'Sakinys.', vietove: 'Vietovė' });
  irasyti('nustatymai.yml', {});
  assert.equal(svetainesAprasas(), 'Sakinys. Vietovė');
  irasyti('nustatymai.yml', { aprasas: 'Savas aprašymas.' });
  assert.equal(svetainesAprasas(), 'Savas aprašymas.');
});
