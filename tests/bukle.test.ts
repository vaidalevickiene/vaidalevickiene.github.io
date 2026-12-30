/* Talpos ribos, būsenos ir jų žodžiai, įkėlimo kontrolė, publikavimo būsena iš „GitHub“ atsakymų */
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { promisify } from 'node:util';
import { domenoVardas } from '../src/lib/adresas.ts';
import {
  NUOTRAUKOS_KOEFICIENTAS, NUOTRAUKOS_PEDSAKAS, TALPOS_RIBA, arBusena, arPublikuoti, domenas, isvada, mb, netelpa, pedsakas, poreikis,
  procentai, talposBusena, telpaNuotrauku, virsytaPranesimas, type Busena,
} from '../src/lib/bukle.ts';
import { publikavimas, saugyklosDydis, type Imti } from '../src/lib/github.ts';
import { dydziai, papildytiBusena } from '../src/lib/talpa.ts';

const R = TALPOS_RIBA;
const SIANDIEN = '2027-03-01';
const busena = (uzimta: number, keisti: Partial<Busena> = {}): Busena => ({
  sukurta: '2027-03-01T08:00:00.000Z', irasas: null, riba: R,
  dydziai: { nuotraukos: uzimta - 6e6, svetaine: 6e6, is_viso: uzimta },
  kiekiai: { darbai: 40, nuotraukos: 340 },
  nuotraukos_pedsakas: 300_000, kurimo_trukme: 12.5,
  domenas: null, cms_versija: '5.26.1', ...keisti,
});
const beTarpu = (t: string | undefined): string => (t ?? '').replaceAll('\u00a0', ' ');

test('dydžiai pagal kategorijas: jų suma – visas dist/', () => {
  assert.equal(TALPOS_RIBA, 980_000_000);
  const d = dydziai([
    { kelias: 'nuotraukos/0a1b2c-360.webp', baitai: 100 }, { kelias: 'nuotraukos/0a1b2c-bendrinimui.jpg', baitai: 50 }, { kelias: '_astro/a.css', baitai: 7 },
    { kelias: 'admin/sveltia-cms-5.26.1/sveltia-cms.js', baitai: 3 }, { kelias: 'index.html', baitai: 5 },
  ]);
  assert.deepEqual(d, { nuotraukos: 150, svetaine: 15, is_viso: 165 });
});

test('būklės failas įskaičiuoja ir save', () => {
  const dist = mkdtempSync(path.join(tmpdir(), 'bp-talpa-'));
  try {
    mkdirSync(path.join(dist, 'admin'));
    writeFileSync(path.join(dist, 'index.html'), 'x'.repeat(9_800));
    writeFileSync(path.join(dist, 'admin/busena.json'), JSON.stringify(busena(0)));
    const b = papildytiBusena(dist, 'abc', 6.04);
    const irasyta = readFileSync(path.join(dist, 'admin/busena.json'), 'utf8');
    assert.deepEqual(JSON.parse(irasyta), b);
    assert.equal(b.dydziai.is_viso, 9_800 + Buffer.byteLength(irasyta));
    assert.equal(b.dydziai.svetaine, b.dydziai.is_viso);
    assert.equal(b.irasas, 'abc');
    assert.equal(b.kurimo_trukme, 6);
    assert.ok(arBusena(b));
  } finally {
    rmSync(dist, { recursive: true, force: true });
  }
  for (const x of [null, {}, [], 'x', { sukurta: 'x', riba: 0 }]) assert.equal(arBusena(x), false);
});

test('talpos būsenos ties ribomis', () => {
  const b = (dalis: number): string => talposBusena(R * dalis, R);
  assert.deepEqual([0.13, 0.69, 0.6999].map(b), ['iprasta', 'iprasta', 'iprasta']);
  assert.deepEqual([0.7, 0.75, 0.8999].map(b), ['mazeja', 'mazeja', 'mazeja']);
  assert.deepEqual([0.9, 0.93, 1].map(b), ['baigiasi', 'baigiasi', 'baigiasi']);
  assert.equal(talposBusena(R + 1, R), 'virsyta');
  assert.deepEqual([0, 1, R * 0.69, R * 0.7, R * 0.8999, R * 0.9, R, R + 1].map((x) => procentai(x, R)), [0, 1, 69, 70, 89, 90, 100, 101]);
});

test('ar publikuoti: lygiai riba dar telpa', () => {
  assert.equal(arPublikuoti(R), true);
  assert.equal(arPublikuoti(R + 1), false);
  assert.equal(beTarpu(virsytaPranesimas(busena(1_012e6).dydziai, R)),
    'Užimta 1 012 MB, o telpa 980 MB: nuotraukos – 1 006 MB, pati svetainė – 6 MB. Lankytojai mato ankstesnę versiją. '
    + 'Ištrinkite nereikalingus darbus per /admin – svetainė atsinaujins pati.');
});

test('skaičiai žodžiais', () => {
  assert.deepEqual([0, 400, 409_064, 5_400_000, 9_960_000, 124e6, 1_012e6].map((x) => beTarpu(mb(x))),
    ['0 MB', '0,1 MB', '0,4 MB', '5,4 MB', '10 MB', '124 MB', '1 012 MB']);
  assert.deepEqual([[856e6, 400_000], [30e6, 300_000], [2_900_000, 300_000], [300_000, 300_000], [1, 300_000]].map(([l, p]) => beTarpu(telpaNuotrauku(l as number, p as number))),
    ['2 100 nuotraukų', '100 nuotraukų', '9 nuotraukos', '1 nuotrauka', '0 nuotraukų']);
  // Kol nuotraukų mažai, jų vidurkis nieko nesako
  assert.equal(pedsakas(1521, 2), NUOTRAUKOS_PEDSAKAS);
  assert.equal(pedsakas(12e6, 40), 300_000);
});

test('domeno datos slenksčiai: 90 ir 30 dienų', () => {
  const d = (iki: string | null): ReturnType<typeof domenas> => domenas({ vardas: 'pavyzdys.lt', iki }, SIANDIEN);
  const l = (iki: string | null): string => d(iki).lygis;
  assert.equal(l('2027-05-30'), 'gerai'); // 90 d.
  assert.equal(l('2027-05-29'), 'demesio'); // 89 d.
  assert.equal(l('2027-03-31'), 'demesio'); // 30 d.
  assert.equal(l('2027-03-30'), 'klaida'); // 29 d.
  assert.equal(l(SIANDIEN), 'klaida');
  assert.equal(l('2027-02-28'), 'klaida');
  assert.equal(l(null), 'demesio');
  assert.equal(l('2027-02-30'), 'demesio');
  assert.equal(beTarpu(d('2029-12-29').tekstas), 'pavyzdys.lt apmokėtas iki 2029 m. gruodžio 29 d.');
  assert.match(beTarpu(d('2027-03-22').tekstas), /iki 2027 m\. kovo 22 d\. Liko 21 diena – pratęskite/);
  assert.match(beTarpu(d('2027-02-28').tekstas), /buvo apmokėtas iki 2027 m\. vasario 28 d\. Pratęskite domeną/);
  // Kol savo domeno nėra, jo pratęsti nereikia
  assert.equal(domenoVardas('https://vaidalevickiene.github.io'), null);
  assert.equal(domenoVardas('https://www.pavyzdys.lt'), 'pavyzdys.lt');
});

test('bendra išvada – vienas sakinys', () => {
  const gerai = { talpa: 'iprasta', domenas: 'gerai' } as const;
  const t = (x: Partial<Parameters<typeof isvada>[0]>): string => isvada({ ...gerai, ...x }).tekstas;
  assert.equal(t({}), 'Viskas gerai.');
  assert.equal(t({ talpa: 'mazeja' }), 'Reikia dėmesio: mažėja vietos.');
  assert.equal(t({ talpa: 'baigiasi', domenas: 'demesio' }), 'Reikia dėmesio: baigiasi vieta, artėja domeno pratęsimas.');
  assert.match(t({ talpa: 'virsyta', nepublikuota: 'x' }), /^Svetainė neatnaujinama: viršyta talpa\./);
  assert.equal(t({ nepublikuota: 'publikavimo darbe nepavyko žingsnis „Testai“' }), 'Svetainė neatnaujinama: publikavimo darbe nepavyko žingsnis „Testai“.');
  assert.match(t({ nezinoma: true }), /nepavyko patikrinti/);
  assert.equal(isvada({ ...gerai, domenas: 'klaida' }).lygis, 'klaida');
});

test('įrašo pėdsakas: nuotraukos – su visais dydžiais', () => {
  assert.equal(poreikis([]), 0);
  assert.equal(poreikis([{ baitai: 200_000, tipas: 'image/webp' }]), Math.round(200_000 * NUOTRAUKOS_KOEFICIENTAS));
  const b = busena(R - 3e6);
  assert.equal(netelpa(b, 0), undefined);
  assert.equal(netelpa(b, 3e6), undefined);
  assert.match(beTarpu(netelpa(b, 8.5e6)), /^Neišsaugota – trūksta vietos\. Laisva 3 MB, reikia apie 8,5 MB\. Kelkite mažiau/);
  assert.match(beTarpu(netelpa(b, 1e6, 2.5e6)), /Laisva 0,5 MB/);
  // Be naujų failų išsaugoti galima ir viršijus: kitaip nebūtų galima nieko pataisyti
  assert.equal(netelpa(busena(R + 1e6), 0), undefined);
});

/* „GitHub“ ------------------------------------------------------------------- */

const paleidimas = (conclusion: string | null): object =>
  ({ id: 7, status: conclusion ? 'completed' : 'in_progress', conclusion, html_url: 'https://github.com/x/7' });
const darbas = (name: string, conclusion: string, steps: object[] = []): object => ({ name, conclusion, steps, check_run_url: 'https://api.github.com/cr/1' });
function api(paleidimai: object[], jobs: object[] = [], pastabos: object[] | null = []): { imti: Imti; kviesta: string[] } {
  const kviesta: string[] = [];
  return {
    kviesta,
    imti: async (k) => {
      kviesta.push(k);
      if (k.endsWith('/annotations')) { if (!pastabos) throw new Error('403'); return pastabos; }
      return k.endsWith('/jobs') ? { jobs } : { workflow_runs: paleidimai };
    },
  };
}

test('publikavimo būsena', async () => {
  const a = api([paleidimas('success')]);
  assert.equal((await publikavimas(a.imti)).busena, 'publikuota');
  assert.equal(a.kviesta.length, 1, 'kai viskas gerai – viena užklausa');
  assert.equal((await publikavimas(api([paleidimas(null)]).imti)).busena, 'vyksta');

  const kurimas = darbas('Kūrimas', 'failure', [{ name: 'Priklausomybės', conclusion: 'success' }, { name: 'Testai', conclusion: 'failure' }]);
  const p = { busena: 'nepavyko', nuoroda: 'https://github.com/x/7', talpa: false };
  assert.deepEqual(await publikavimas(api([paleidimas('failure')], [kurimas, darbas('Publikavimas', 'skipped')]).imti), { ...p, priezastis: 'publikavimo darbe nepavyko žingsnis „Testai“' });
  assert.deepEqual(await publikavimas(api([paleidimas('failure')], [kurimas], null).imti), { ...p, priezastis: 'publikavimo darbe nepavyko žingsnis „Testai“' });
  assert.deepEqual(await publikavimas(api([paleidimas('failure')], [kurimas], [{ title: 'Svetainė nepublikuota – viršyta talpa', message: 'Užimta…' }]).imti), { ...p, talpa: true, priezastis: 'Užimta…' });
  assert.deepEqual(await publikavimas(api([paleidimas('cancelled')], [darbas('Kūrimas', 'cancelled')]).imti), { ...p, priezastis: 'publikavimo darbas atšauktas' });
  assert.deepEqual(await publikavimas(api([paleidimas('failure')], [darbas('Kūrimas', 'timed_out')]).imti), { ...p, priezastis: 'publikavimas užtruko ilgiau, nei leidžiama' });
  await assert.rejects(publikavimas(api([]).imti));

  assert.equal(await saugyklosDydis(async () => ({ size: 1000 })), 1_024_000);
});

/* „Actions“ žingsnis ------------------------------------------------------------ */

async function talposZingsnis(b: Busena, aplinka: Record<string, string> = {}): Promise<{ kodas: number; klaidos: string; santrauka: string }> {
  const k = mkdtempSync(path.join(tmpdir(), 'bp-talpa-'));
  try {
    mkdirSync(path.join(k, 'admin'));
    writeFileSync(path.join(k, 'admin/busena.json'), JSON.stringify(b));
    writeFileSync(path.join(k, 'santrauka'), '');
    const env = { ...process.env, GITHUB_ACTIONS: 'true', GITHUB_STEP_SUMMARY: path.join(k, 'santrauka'), ...aplinka };
    const r = await promisify(execFile)(process.execPath, ['scripts/talpa.mjs', k], { env })
      .then((x) => ({ kodas: 0, klaidos: x.stderr }), (e: { code: number; stderr: string }) => ({ kodas: e.code, klaidos: e.stderr }));
    return { ...r, santrauka: readFileSync(path.join(k, 'santrauka'), 'utf8') };
  } finally {
    rmSync(k, { recursive: true, force: true });
  }
}

test('„Actions“ žingsnis: telpa – tęsiama, viršyta – klaida su paaiškinimu', async () => {
  const [telpa, virsyta, bandymas] = await Promise.all([
    talposZingsnis(busena(124e6)),
    talposZingsnis(busena(1_012e6)),
    talposZingsnis(busena(6e6), { BP_TALPOS_RIBA: '1000000' }),
  ]);
  assert.equal(telpa.kodas, 0);
  assert.match(beTarpu(telpa.santrauka), /Užimta 124 MB iš 980 MB \(12 %\)/);
  assert.equal(virsyta.kodas, 1);
  assert.match(beTarpu(virsyta.klaidos), /^::error title=Svetainė nepublikuota – viršyta talpa::Užimta 1 012 MB, o telpa 980 MB: .+atsinaujins pati\.\s*$/);
  assert.match(virsyta.santrauka, /\*\*Ką daryti\.\*\*/);
  assert.doesNotMatch(virsyta.santrauka, /bandymas/);
  assert.equal(bandymas.kodas, 1);
  assert.match(bandymas.klaidos, /Tai bandymas/);
  assert.match(bandymas.santrauka, /\*\*Tai bandymas:\*\*/);
});
