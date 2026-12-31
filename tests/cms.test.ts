/* „Sveltia CMS“ laikoma savame serveryje: ar visi failai vietoje ir ar jie tie patys, kuriuos išleido autoriai */
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import YAML from 'yaml';
import { SVETAINE, domenoVardas } from '../src/lib/adresas.ts';
import { RUSYS } from '../src/lib/atranka.ts';
import { REPOZITORIJA } from '../src/lib/github.ts';
import { PASLAUGU_SKYRIUS } from '../src/lib/meniu.ts';

const ADMIN = 'public/admin';
const html = readFileSync(path.join(ADMIN, 'index.html'), 'utf8');
const [, versija = '', suma = ''] = /src="\.\/sveltia-cms-([\d.]+)\/sveltia-cms\.js" integrity="(sha384-[^"]+)"/.exec(html) ?? [];
const katalogas = path.join(ADMIN, `sveltia-cms-${versija}`);
const kodas = readFileSync(path.join(katalogas, 'sveltia-cms.js'));

test('CMS failas – būtent tas, kurio kontrolinė suma nurodyta, šalia – licencija', () => {
  assert.equal(`sha384-${createHash('sha384').update(kodas).digest('base64')}`, suma);
  assert.ok(existsSync(path.join(katalogas, 'LICENSE.txt')));
  assert.deepEqual(readdirSync(ADMIN).filter((f) => f.startsWith('sveltia-cms-')), [`sveltia-cms-${versija}`], 'senos versijos ištrinamos');
  assert.doesNotMatch(html, /<script[^>]+src="https?:/);
});

test('yra visos dalys, kurias CMS prireikus įsikelia', () => {
  const chunks = path.join(katalogas, 'chunks');
  const dalys = readdirSync(chunks).filter((f) => f.endsWith('.js'));
  assert.ok(dalys.length > 10, `rasta dalių: ${dalys.length}`);
  for (const d of dalys) {
    for (const [, f = ''] of readFileSync(path.join(chunks, d), 'utf8').matchAll(/(?:from|import\(?|new URL\()\s*["'`](\.{1,2}\/[^"'`]+\.(?:js|wasm|woff2))["'`]/g)) {
      assert.ok(existsSync(path.join(chunks, f)), `${d}: trūksta ${f}`);
    }
  }
});

test('vietinės bibliotekų kopijos – tų versijų, kurių prašo CMS', () => {
  const { imports } = JSON.parse(/<script type="importmap">([\s\S]*?)<\/script>/.exec(html)?.[1] ?? '{}') as { imports: Record<string, string> };
  assert.equal(Object.keys(imports).length, 2);
  for (const [is, i] of Object.entries(imports)) {
    const [, biblioteka = '', turima] = /^https:\/\/unpkg\.com\/(@?[^@]+)@([\d.]+)\//.exec(is) ?? [];
    const reikia = new RegExp(`["\`]?${biblioteka}["\`]?:\`\\^([\\d.]+)\``).exec(kodas.toString('utf8'))?.[1];
    assert.equal(turima, reikia, biblioteka);
    assert.ok(existsSync(path.join('public', i)), i);
  }
});

interface Laukas { name: string; label: string; widget: string; options?: string[]; required?: boolean; hint?: string; fields?: Laukas[] }
interface Skiltis { name: string; file?: string; folder?: string; fields: Laukas[] }
const k = YAML.parse(readFileSync(path.join(ADMIN, 'config.yml'), 'utf8')) as {
  backend: { repo: string }; site_url: string; collections: [Skiltis]; singletons: Skiltis[];
};
const laukai = (s: Skiltis): string[] => s.fields.map((l) => l.name);
/** Laukai, kuriuos skaito kodas: vardai jo schemoje – z.object({ … }). */
const kode = (failas: string, nuo: string): string => readFileSync(failas, 'utf8').split(nuo)[1]?.split('});')[0] ?? '';

test('/admin laukai – tie, kuriuos skaito svetainė', () => {
  assert.equal(k.backend.repo, REPOZITORIJA.replace('https://github.com/', ''));
  assert.equal(k.site_url, SVETAINE);
  const [darbai] = k.collections;
  assert.equal(darbai.folder, 'src/darbai');
  assert.deepEqual(darbai.fields.find((l) => l.name === 'rusis')?.options, RUSYS.map((r) => r.vardas));
  const schema = kode('src/lib/darbai.ts', 'const DARBAS = z.object({');
  assert.equal(laukai(darbai).length, 6);
  for (const l of laukai(darbai)) assert.match(schema, new RegExp(`^\\s*${l}:`, 'm'), l);
  assert.deepEqual(k.singletons.map((s) => s.name), ['pradzia', 'paslaugos', 'kainos', 'kontaktai', 'nustatymai']);
  for (const s of k.singletons) {
    assert.equal(s.file, `src/data/${s.name}.yml`);
    assert.ok(existsSync(s.file), s.file);
    const failoSchema = kode('src/lib/duomenys.ts', `data/${s.name}.yml`);
    for (const l of laukai(s)) assert.match(failoSchema, new RegExp(`\\b${l}:`), `${s.name}: ${l}`);
  }
});

test('paslaugų sąrašas /admin lange vadinamas taip pat, kaip skyrius ir meniu punktas svetainėje', () => {
  assert.equal(k.singletons.find((s) => s.name === 'paslaugos')?.fields[0]?.label, PASLAUGU_SKYRIUS);
});

test('kol savo domeno nėra, jo datos neprašoma, o nupirkus – laukas privalo atsirasti', () => {
  const nustatymai = k.singletons.find((s) => s.name === 'nustatymai') as Skiltis;
  assert.equal(laukai(nustatymai).includes('domenas_iki'), domenoVardas(SVETAINE) !== null, 'CLAUDE.md, „Kai atsiras domenas“');
});
