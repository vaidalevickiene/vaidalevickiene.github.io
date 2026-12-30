/* Atlikti darbai: src/darbai/<adresas>/index.yml ir nuotraukos tame pačiame kataloge. Laukai turi sutapti su
   public/admin/config.yml. Darbas be pavadinimo ar be nė vienos tinkamos nuotraukos praleidžiamas su įspėjimu. */
import { existsSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { z } from 'astro/zod';
import { TURINYS, ispeti } from './aplinka.ts';
import { paruosti } from './apdorojimas.ts';
import { RUSYS, type Rusis } from './atranka.ts';
import { arData, type Iso } from './datos.ts';
import { skaityti, tekstai, tekstas } from './duomenys.ts';
import { DIDESNES, MINIATIUROS, type Nuotrauka } from './nuotraukos.ts';

export interface Darbas {
  /** Katalogo vardas – ir puslapio adresas. */
  id: string;
  pavadinimas: string;
  data: Iso | undefined;
  rusis: Rusis;
  /** Bent viena; pirmoji – viršelis. */
  nuotraukos: [Nuotrauka, ...Nuotrauka[]];
  pries?: Nuotrauka;
  aprasas: string;
}

const KOLEKCIJA = 'darbai';
const DARBAS = z.object({
  pavadinimas: tekstas,
  // YAML neapgaubtą datą paverčia Date objektu, o CMS įrašo tekstą
  data: z.unknown().optional().transform((v): string => (v instanceof Date && !Number.isNaN(v.getTime()) ? v.toISOString() : String(v ?? '')).trim().slice(0, 10)),
  rusis: tekstas,
  nuotraukos: tekstai,
  pries: tekstas,
  aprasas: tekstas,
});

async function darbas(id: string): Promise<Darbas | undefined> {
  const d = skaityti(`${KOLEKCIJA}/${id}/index.yml`, DARBAS);
  if (!d.pavadinimas) {
    ispeti(`darbai/${id}: nėra pavadinimo – darbas nerodomas`);
    return undefined;
  }
  const data = [d.data, id.slice(0, 10)].find(arData);
  if (data !== d.data) ispeti(`darbai/${id}: netinkama data „${d.data}“ – ${data ? `laikoma ${data}` : 'darbas rodomas be datos, sąrašo gale'}`);
  const rusis = RUSYS.find((r) => r.vardas === d.rusis);
  if (!rusis) ispeti(`darbai/${id}: nežinoma rūšis „${d.rusis}“ – darbas rodomas prie „Kita“`);
  const nuotrauka = (vardas: string, didesnes: boolean, bendrinimui = false): Promise<Nuotrauka | undefined> =>
    // Nuotraukos – tik šalia įrašo, todėl svarbus tik failo vardas
    paruosti(path.join(TURINYS, KOLEKCIJA, id, path.posix.basename(vardas.replaceAll('\\', '/'))), `darbai/${id}/${vardas}`, didesnes ? DIDESNES : MINIATIUROS, bendrinimui);

  let pirma: Nuotrauka | undefined;
  const kitos: Nuotrauka[] = [];
  for (const vardas of d.nuotraukos) {
    const n = await nuotrauka(vardas, !pirma, !pirma);
    if (!n) continue;
    if (pirma) kitos.push(n); else pirma = n;
  }
  if (!pirma) {
    ispeti(`darbai/${id}: nėra nė vienos tinkamos nuotraukos – darbas nerodomas`);
    return undefined;
  }
  const pries = d.pries ? await nuotrauka(d.pries, true) : undefined;
  return { id, pavadinimas: d.pavadinimas, data, rusis: rusis ?? RUSYS[3], nuotraukos: [pirma, ...kitos], ...(pries ? { pries } : {}), aprasas: d.aprasas };
}

async function visi(): Promise<Darbas[]> {
  const katalogas = path.join(TURINYS, KOLEKCIJA);
  const vardai = existsSync(katalogas) ? readdirSync(katalogas, { withFileTypes: true }).filter((k) => k.isDirectory()).map((k) => k.name) : [];
  const rasti = (await Promise.all(vardai.filter((id) => {
    if (existsSync(path.join(katalogas, id, 'index.yml'))) return true;
    ispeti(`darbai/${id}: nėra failo index.yml – katalogas praleidžiamas`);
    return false;
  }).map(darbas))).filter((d) => d !== undefined);
  return rasti.sort((a, b) => (b.data ?? '').localeCompare(a.data ?? '') || a.id.localeCompare(b.id));
}

let nuskaityti: Promise<Darbas[]> | undefined;
/** Visi rodomi darbai, naujausi pirmi. Kuriant nuskaitomi kartą, o kūrimo režime – kaskart, kad matytųsi pakeitimai. */
export function darbai(): Promise<Darbas[]> {
  if (!nuskaityti || process.env.NODE_ENV === 'development') nuskaityti = visi();
  return nuskaityti;
}

/** Kiek nuotraukų turi darbas, kartu su „prieš“. */
export const nuotraukuKiekis = (d: Darbas): number => d.nuotraukos.length + (d.pries ? 1 : 0);
