/* Ar svetainė susikuria su įprastu, nepilnu, klaidingu ir tuščiu turiniu, ir kas tada rodoma */
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { promisify } from 'node:util';
import sharp from 'sharp';
import type { Rusis } from './bandomasis-turinys.mjs';
import { kurti as kurtiSvetaine } from './kurti.mjs';
import { DARBAI, KONTAKTAI, id } from './pavyzdziai/darbai.mjs';

sharp.cache(false);

async function kurti(rusis: Rusis, netvarkingi = false): Promise<{ isvestis: string; dist: string; puslapis: (k: string) => string }> {
  const { isvestis } = await kurtiSvetaine(rusis, `kurimas-${rusis}`, netvarkingi);
  const dist = `.bandymai/kurimas-${rusis}`;
  await promisify(execFile)(process.execPath, ['scripts/tikrinti-nuorodas.mjs', dist]);
  // Jokių sulūžusių paveikslėlių ir jokio neapdoroto turinio
  for (const f of readdirSync(dist, { recursive: true }).map(String).filter((x) => x.endsWith('.html') && !x.startsWith('admin'))) {
    assert.doesNotMatch(readFileSync(path.join(dist, f), 'utf8'), /undefined|\[object|NaN|src=""|href=""/, f);
  }
  return { isvestis, dist, puslapis: (k) => readFileSync(`${dist}/${k.endsWith('.html') ? k : `${k}index.html`}`, 'utf8') };
}
const plyteliu = (html: string): number => [...html.matchAll(/<li class="darbas"/g)].length;
const beSablono = (html: string): string => html.replace(/<template[\s\S]*?<\/template>/g, '');
const skyriai = (html: string): string[] => [...html.matchAll(/<section class="skyrius[^"]*" id="([^"]+)"/g)].map((m) => m[1] ?? '');
const punktai = (dalis: string | undefined): string[] => [...(dalis ?? '').matchAll(/<a [^>]*>([^<>]+)<\/a>/g)].map((m) => m[1] ?? '');
const poraste = (html: string): string[] => punktai(/<ul class="poraste__nuorodos">[\s\S]*?<\/ul>/.exec(html)?.[0]);
const aprasymas = (html: string): string => /<meta name="description" content="([^"]*)"/.exec(html)?.[1] ?? '';
const zemelapyje = (dist: string): string[] => [...readFileSync(`${dist}/sitemap-0.xml`, 'utf8').matchAll(/<loc>https:\/\/[^/]+([^<]+)<\/loc>/g)].map((m) => m[1] ?? '');
/** Kvietimo blokas vieno darbo puslapyje: sakinys ir mygtukų adresai. */
const kvietimas = (html: string): { sakinys: string; adresai: string[] } => {
  const blokas = /<div class="kvietimas">[\s\S]*?<\/div>/.exec(html)?.[0] ?? '';
  return { sakinys: (/<p>([^<]+)<\/p>/.exec(blokas)?.[1] ?? '').replaceAll('\u00a0', ' '), adresai: [...blokas.matchAll(/<a [^>]*?href="([^"]+)"/g)].map((m) => m[1] ?? '') };
};
const meniu = (html: string): string[] => punktai(/<nav class="meniu"[\s\S]*?<\/nav>/.exec(html)?.[0]);

test('pilnas turinys: viršus, plytelės, vieno darbo puslapis, netvarkingi darbai', async () => {
  const { isvestis, dist, puslapis } = await kurti('pilnas', true);
  const pradzia = puslapis('');
  assert.deepEqual(skyriai(pradzia), ['darbai', 'paslaugos', 'kontaktai'], 'kainų nėra – nėra ir skyriaus');
  assert.deepEqual(meniu(pradzia), ['Darbai', 'Ką pertraukiame', 'Kontaktai']);
  assert.deepEqual(poraste(pradzia), ['Darbai', 'Ką pertraukiame', 'Kontaktai', 'Privatumas']);
  assert.match(pradzia, /<h2>Ką pertraukiame<\/h2>/);
  assert.match(pradzia, /href="\/darbai\/">Visi darbai<\/a>/);
  assert.match(pradzia, /<title>Minkštų baldų pertraukimas – Bandomoji, Klaipėdos r\.<\/title>/);
  // Viršuje – naujausias darbas su „prieš“; be „JavaScript“ iš palyginimo matoma tik nuotrauka „po“ su žyme
  const palyginimas = /<div class="pp"[\s\S]*?pp-parasas/.exec(pradzia)?.[0] ?? '';
  assert.match(palyginimas, /alt="Fotelis, žalias aksomas – po pertraukimo"/);
  assert.match(palyginimas, /<div class="pp__sluoksnis pp__sluoksnis--pries js-only">/);
  assert.match(palyginimas, /<span class="pp__zyme pp__zyme--po">Po<\/span>/);
  assert.match(palyginimas, new RegExp(`<a href="/darbai/${id(DARBAI[0]!)}/">Fotelis, žalias aksomas\u00a0– visos nuotraukos</a>`));
  for (const k of ['pp__siule', 'pp__saga', 'pp__slankiklis']) assert.match(palyginimas, new RegExp(`${k} js-only`), k);
  // Be „JavaScript“ – 6 naujausi ir jokių žymių; kitos plytelės laukia šablone, todėl jų nuotraukos nesiunčiamos
  assert.equal(plyteliu(beSablono(pradzia)), 6);
  assert.ok(plyteliu(pradzia) > 6);
  assert.match(pradzia, /<div class="zymes js-only"/);

  const visi = puslapis('darbai/');
  const rodomi = [...visi.matchAll(/<a class="darbas__nuoroda" href="\/darbai\/([^/]+)\/"/g)].map((m) => m[1]);
  assert.deepEqual(rodomi, [
    ...DARBAI.map(id), '2025-05-09-pasukta', '2025-05-08-stacios', '2025-05-07-placios', '2025-05-06-maza', '2025-05-05-dalis-sugadinta', '2025-05-01-be-datos', 'be-datos-visai',
  ], 'naujausi pirmi; be pavadinimo, be nuotraukų ir sugadinti – praleisti');
  assert.equal(aprasymas(visi), 'Atlikti darbai prieš ir po: sofos ir kampai, foteliai, kėdės. Bandomoji, Klaipėdos r.');
  assert.doesNotMatch(visi, /noindex/);
  assert.ok(zemelapyje(dist).includes('/darbai/'));
  assert.ok(!zemelapyje(dist).some((x) => x.startsWith('/admin')));
  assert.deepEqual(skyriai(visi), ['kontaktai'], 'parašyti galima ir iš darbų puslapio');
  assert.match(puslapis('404.html'), /href="\/darbai\/">Darbai<\/a>/);
  assert.match(visi, /Foteliai, 5\u00a0nuotr\./, 'kartu su „prieš“');
  assert.equal([...visi.matchAll(/Prieš ir po<\/span>/g)].length, DARBAI.filter((d) => d.pries).length + 1);

  for (const x of [
    '2025-05-04-be-pavadinimo: nėra pavadinimo', '2025-05-03-be-nuotrauku: nėra nė vienos tinkamos nuotraukos', '2025-05-02-sugadintas: nėra nė vienos',
    'dalis-sugadinta/nukirsta.jpg: nuotraukos nepavyko perskaityti', 'dalis-sugadinta/nera.webp: nerastas nuotraukos failas', 'nežinoma rūšis „Tokios rūšies nėra“',
    '2025-04-01-ne-yaml/index.yml nepavyko perskaityti', '2025-03-01-tuscias-katalogas: nėra failo index.yml',
  ]) assert.ok(isvestis.includes(x), x);

  const darbas = puslapis(`darbai/${id(DARBAI[0]!)}/`);
  assert.match(darbas, /Foteliai, 2026\u00a0m\. gruodis/);
  assert.match(darbas, /<p>Nuimtas senas audinys[^<]+<\/p><p>Bandomasis aprašymas\.<\/p>/);
  assert.equal([...darbas.matchAll(/data-nuotrauka(?=[ >])/g)].length, 5, 'peržiūroje – visos, kartu su „prieš“');
  assert.deepEqual([...darbas.matchAll(/class="darbas__nuoroda" href="\/darbai\/([^/]+)\//g)].map((m) => m[1]), [DARBAI[6]!, DARBAI[1]!, DARBAI[2]!, DARBAI[3]!].map(id), 'pirmiausia – kitas fotelis');
  assert.match(darbas, /href="\/darbai\/">Visi darbai<\/a>/);
  assert.deepEqual(kvietimas(darbas), {
    sakinys: 'Paskambinkite arba atsiųskite jo nuotrauką.',
    adresai: ['tel:+37060000001', `mailto:pavyzdys@example.com?subject=${encodeURIComponent('Dėl darbo: Fotelis, žalias aksomas')}`, KONTAKTAI.facebook],
  });
  assert.match(darbas, /<meta property="og:image" content="https:\/\/vaidalevickiene\.github\.io\/nuotraukos\/[0-9a-f]+-bendrinimui\.jpg"/);
  // Iš dalies sugadintas: lieka viena tinkama nuotrauka, be palyginimo
  const dalis = puslapis('darbai/2025-05-05-dalis-sugadinta/');
  assert.equal([...dalis.matchAll(/data-nuotrauka(?=[ >])/g)].length, 1);
  assert.doesNotMatch(dalis, /data-palyginimas/);

  // Publikuojamose nuotraukose nėra nei pasukimo žymų, nei fotografavimo vietos
  const failai = readdirSync(`${dist}/nuotraukos`);
  assert.ok(failai.length > 100);
  for (const f of failai) {
    const m = await sharp(`${dist}/nuotraukos/${f}`).metadata();
    assert.deepEqual([m.exif, m.xmp, m.iptc, m.orientation], [undefined, undefined, undefined, undefined], f);
    assert.ok(Math.max(m.width, m.height) <= 1600, f);
  }
  const pasukta = /<img[^>]*Bandomoji pasukta nuotrauka – po[^>]*>/.exec(puslapis('darbai/2025-05-09-pasukta/'))?.[0] ?? '';
  assert.match(pasukta, /width="1200" height="1600"/);

  const busena = JSON.parse(readFileSync(`${dist}/admin/busena.json`, 'utf8')) as { kiekiai: object; dydziai: { nuotraukos: number }; domenas: unknown };
  assert.deepEqual(busena.kiekiai, { darbai: 16, nuotraukos: 33 + 4 + 2 + 2 + 2 + 1 + 1 + 1 + 1 });
  assert.ok(busena.dydziai.nuotraukos > 100_000);
  assert.equal(busena.domenas, null);
});

test('neužpildyta nieko: svetainė susikuria, tuščių skyrių, mygtukų ir meniu punktų nėra', async () => {
  const { puslapis, dist } = await kurti('tuscias');
  const pradzia = puslapis('');
  assert.deepEqual(skyriai(pradzia), []);
  assert.deepEqual([meniu(pradzia), poraste(pradzia)], [[], ['Privatumas']]);
  assert.match(pradzia, /<title>Minkštų baldų pertraukimas<\/title>/);
  assert.match(pradzia, /virsus__tinklas--viena/);
  assert.doesNotMatch(pradzia, /Skambinti|Žiūrėti darbus|tel:|mailto:|class="pp"|<hr/);
  assert.match(puslapis('darbai/'), /Darbų nuotraukų čia dar nėra\./);
  assert.doesNotMatch(puslapis('privatumas/'), /Klausimai/);
  assert.equal(existsSync(`${dist}/nuotraukos`), false);
});

test('darbų dar nėra, bet yra kontaktai – taip svetainė atrodo ką tik paleista', async () => {
  const { puslapis, dist } = await kurti('be-darbu');
  const pradzia = puslapis('');
  assert.deepEqual(skyriai(pradzia), ['kontaktai']);
  assert.deepEqual([meniu(pradzia), poraste(pradzia)], [['Kontaktai'], ['Kontaktai', 'Privatumas']]);
  assert.doesNotMatch(pradzia, /Žiūrėti darbus|class="pp"|Vardas, pavardė|facebook/i);
  assert.match(pradzia, /href="tel:\+37060000001"/);
  const darbai = puslapis('darbai/');
  assert.match(darbai, /Darbų nuotraukų čia dar nėra\./);
  assert.match(darbai, /id="kontaktai"/);
  // Į tuščią darbų puslapį niekas neveda ir paieškos sistemos jo neranda, bet adresu jis pasiekiamas
  for (const k of ['', 'darbai/', 'privatumas/', '404.html']) assert.doesNotMatch(puslapis(k), /href="\/darbai\/"/, k);
  assert.match(darbai, /<meta name="robots" content="noindex">/);
  assert.notEqual(aprasymas(darbai), aprasymas(pradzia));
  assert.deepEqual(zemelapyje(dist), ['/', '/privatumas/']);
});

test('viršuje pasirinktas darbas be „prieš“ ir kainos', async () => {
  const { puslapis } = await kurti('pasirinktas');
  const pradzia = puslapis('');
  assert.deepEqual(skyriai(pradzia), ['darbai', 'paslaugos', 'kainos', 'kontaktai']);
  assert.deepEqual(meniu(pradzia), ['Darbai', 'Ką pertraukiame', 'Kainos', 'Kontaktai']);
  assert.deepEqual(poraste(pradzia), [...meniu(pradzia), 'Privatumas']);
  assert.match(pradzia, new RegExp(`<a class="pp" href="/darbai/${id(DARBAI[4]!)}/">`));
  assert.doesNotMatch(pradzia, /data-palyginimas|Patraukite sagą/);
  assert.match(pradzia, /<section class="skyrius skyrius--akmuo" id="kainos">/);
  assert.match(pradzia, /<section class="skyrius" id="kontaktai">/, 'du akmens spalvos skyriai greta nesusilieja');
  assert.match(pradzia, /<b>nuo 00\u00a0€<\/b>/);
});

test('nė vienas darbas neturi „prieš“, pasirinktas viršuje – ištrintas, visi vienos rūšies', async () => {
  const { puslapis, isvestis } = await kurti('be-pries');
  const pradzia = puslapis('');
  assert.match(isvestis, /viršui pasirinkto darbo „2020-01-01-istrintas“ nėra/);
  assert.match(pradzia, new RegExp(`<a class="pp" href="/darbai/${id(DARBAI[2]!)}/">`));
  assert.doesNotMatch(pradzia + puslapis('darbai/'), /data-palyginimas|class="zymes|<template/);
  assert.deepEqual(skyriai(pradzia), ['darbai', 'paslaugos', 'kontaktai']);
  assert.doesNotMatch(pradzia, />Visi darbai</, 'abu darbai jau matomi');
  assert.match(pradzia, /<ul class="darbai darbai--keli">/);
  assert.equal(aprasymas(puslapis('darbai/')), 'Atlikti darbai: kėdės. Bandomoji, Klaipėdos r.', 'nė vienas neturi „prieš“');
});

test('vienintelis darbas rodomas viršuje, todėl skyriaus „Darbai“ nėra', async () => {
  const { puslapis } = await kurti('vienas');
  const pradzia = puslapis('');
  assert.deepEqual(skyriai(pradzia), ['paslaugos', 'kontaktai']);
  assert.deepEqual(meniu(pradzia), ['Darbai', 'Ką pertraukiame', 'Kontaktai']);
  assert.match(pradzia, /data-palyginimas/);
  assert.match(pradzia, /Fotelis, žalias aksomas\u00a0– visos nuotraukos<\/a>/);
  assert.doesNotMatch(pradzia, /Žiūrėti darbus|Visi darbai|class="darbas"|<hr/);
  assert.match(puslapis('darbai/'), /<ul class="darbai darbai--keli darbai--vienas">/);
  assert.doesNotMatch(puslapis(`darbai/${id(DARBAI[0]!)}/`), /Kiti darbai|Visi darbai/);
});

test('vienintelis darbas be „prieš“ ir aprašymo, o kontaktuose – tik telefonas', async () => {
  const { puslapis } = await kurti('vienas-be-pries');
  const pradzia = puslapis('');
  assert.deepEqual(skyriai(pradzia), ['paslaugos', 'kontaktai']);
  assert.match(pradzia, /šviesus žakardas\u00a0– visos nuotraukos<\/a>/);
  assert.doesNotMatch(pradzia, /Patraukite sagą|mailto:|facebook/i);
  const darbas = puslapis(`darbai/${id(DARBAI[2]!)}/`);
  assert.deepEqual(kvietimas(darbas), { sakinys: 'Paskambinkite – aptarsime.', adresai: ['tel:+37060000001'] });
  assert.doesNotMatch(darbas, /darbo-aprasas/);
});

test('trys darbai ir kainos', async () => {
  const { puslapis } = await kurti('trys');
  const pradzia = puslapis('');
  assert.deepEqual(skyriai(pradzia), ['darbai', 'paslaugos', 'kainos', 'kontaktai']);
  assert.equal(plyteliu(pradzia), 3);
  assert.match(pradzia, /<ul class="darbai">/);
  assert.match(pradzia, /Žiūrėti darbus/);
  assert.doesNotMatch(pradzia, />Visi darbai</);
});
