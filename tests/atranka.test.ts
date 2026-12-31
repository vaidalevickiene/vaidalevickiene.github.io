/* Kuris darbas rodomas viršuje, kokios žymės, plytelės ir „Kiti darbai“ */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { RUSYS, darbuAprasas, kiti, plyteles, virsausDarbas, zymes, type Rusis } from '../src/lib/atranka.ts';

const [SOFOS, FOTELIAI, KEDES, KITA] = RUSYS;
interface D { id: string; rusis: Rusis; pries?: string }
const d = (id: string, rusis: Rusis = KEDES, pries = false): D => ({ id, rusis, ...(pries ? { pries: 'x' } : {}) });
const idai = (l: readonly D[]): string => l.map((x) => x.id).join('');

test('viršaus darbas: pasirinktas → naujausias su „prieš“ → naujausias → nieko', () => {
  const darbai = [d('a'), d('b', KEDES, true), d('c', KEDES, true), d('e')];
  assert.equal(virsausDarbas(darbai, 'e')?.id, 'e', 'pasirinktas be „prieš“');
  assert.equal(virsausDarbas(darbai, 'c')?.id, 'c', 'pasirinktas su „prieš“');
  assert.equal(virsausDarbas(darbai, '')?.id, 'b', 'nepasirinkta – naujausias, turintis „prieš“');
  assert.equal(virsausDarbas(darbai, 'istrintas')?.id, 'b', 'pasirinktas ištrintas');
  assert.equal(virsausDarbas([d('a'), d('e')], '')?.id, 'a', 'nė vienas neturi „prieš“');
  assert.equal(virsausDarbas([], 'a'), undefined);
});

test('žymės: tik esamos rūšys, nustatyta tvarka; vienos rūšies žymių nereikia', () => {
  assert.deepEqual(zymes([d('a', KITA), d('b', SOFOS), d('c', KITA)]), [SOFOS, KITA]);
  assert.deepEqual(zymes([d('a'), d('b')]), []);
  assert.deepEqual(zymes([]), []);
});

test('pradžios plytelės: naujausi, o kitos – tik tos, kurių reikės pasirinkus rūšį', () => {
  const darbai = [d('a'), d('b'), d('c', FOTELIAI), d('e'), d('f', FOTELIAI), d('g', FOTELIAI), d('h')];
  const { matomos, kitos } = plyteles(darbai, 2);
  assert.equal(idai(matomos), 'ab');
  assert.equal(idai(kitos), 'cf', 'kėdės „a“ ir „b“ jau matomos, trečios kėdės ir trečio fotelio nereikės');
  assert.deepEqual(plyteles([d('a'), d('b'), d('c')], 2).kitos, [], 'viena rūšis – žymių nėra, tad ir laukti nėra ko');
  assert.equal(idai(plyteles(darbai, Infinity).matomos), 'abcefgh');
  assert.deepEqual(plyteles(darbai, Infinity).kitos, []);
});

test('„Kiti darbai“: tos pačios rūšies pirmi, savęs nėra', () => {
  const darbai = [d('a', SOFOS), d('b'), d('c', SOFOS), d('e'), d('f'), d('g', KITA)];
  assert.equal(idai(kiti(darbai, darbai[3] as D, 4)), 'bfac');
  assert.equal(idai(kiti(darbai, darbai[5] as D, 4)), 'abce');
  assert.deepEqual(kiti([d('a')], d('a'), 4), []);
});

test('darbų puslapio aprašymas paieškai: esamos rūšys be „Kita“, „prieš ir po“ – tik kai tokių darbų yra', () => {
  assert.equal(darbuAprasas([d('a', KEDES, true), d('b', KITA), d('c', SOFOS)], 'Žiaukos, Klaipėdos r.'), 'Atlikti darbai prieš ir po: sofos ir kampai, kėdės. Žiaukos, Klaipėdos r.');
  assert.equal(darbuAprasas([d('a', FOTELIAI)], ''), 'Atlikti darbai: foteliai.');
  assert.equal(darbuAprasas([d('a', KITA)], 'Žiaukos'), 'Atlikti darbai. Žiaukos');
});
