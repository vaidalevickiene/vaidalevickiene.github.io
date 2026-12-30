/* Darbų nuotraukų apdorojimas. Daroma čia, o ne „Astro“ getImage(), dėl to, kad:
   – sugadintas failas neturi sustabdyti kūrimo, o lankytojas neturi matyti sulūžusio paveikslėlio: nuotrauka
     rodoma tik tada, kai ją pavyko visą perskaityti;
   – publikuojamos tik čia sukurtos kopijos – pasuktos pagal telefono žymą (EXIF) ir be metaduomenų, taigi ir be
     fotografavimo vietos (GPS). Įkeltas failas toks, koks yra, į svetainę patenka tik jei tai jau sumažinta WebP
     be metaduomenų – tokias kelia /admin; perkoduota ji tik prarastų kokybę.
   Failo vardas – turinio atspaudas: ta pati nuotrauka sukuriama kartą, o įkelto failo vardo adrese nėra. */
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync } from 'node:fs';
import { readFile, rename, writeFile } from 'node:fs/promises';
import path from 'node:path';
import sharp, { type Sharp } from 'sharp';
import { PODELIS, ispeti } from './aplinka.ts';
import { adresas, bendrinimui, koduojami, sumazinta, type Nuotrauka } from './nuotraukos.ts';

const KOKYBE = 80;
const BENDRINIMO_PLOTIS = 1200;
/** Vienu metu apdorojama tiek nuotraukų: visos iš karto netilptų į atmintį. */
const VIENU_METU = 4;

/** Jau sukurti failai lieka podėlyje, todėl kitas kūrimas koduoja tik naujas nuotraukas. Pakeitus kokybę ar
    veiksmus su nuotrauka, pakeisti ir katalogo vardą. */
export const NUOTRAUKU_PODELIS = path.join(PODELIS, `nuotraukos-q${KOKYBE}`);

/** Publikuojami failai: vardas → vieta podėlyje. */
const failai = new Map<string, Promise<string>>();

function sukurti(adresasSvetaineje: string, kurti: () => Promise<Buffer>): Promise<string> {
  const vardas = path.posix.basename(adresasSvetaineje);
  const jau = failai.get(vardas);
  if (jau) return jau;
  const failas = path.resolve(NUOTRAUKU_PODELIS, vardas);
  const darbas = (async () => {
    if (existsSync(failas)) return failas;
    // Nutrauktas kūrimas podėlyje nepalieka pusės failo
    await writeFile(`${failas}.laikinas`, await kurti());
    await rename(`${failas}.laikinas`, failas);
    return failas;
  })();
  failai.set(vardas, darbas);
  return darbas;
}

let dirba = 0;
const laukia: (() => void)[] = [];
async function eileje<T>(darbas: () => Promise<T>): Promise<T> {
  if (dirba >= VIENU_METU) await new Promise<void>((r) => { laukia.push(r); });
  else dirba++;
  try {
    return await darbas();
  } finally {
    const kitas = laukia.shift();
    if (kitas) kitas(); else dirba--;
  }
}

async function apdoroti(failas: string, dydziai: readonly number[], suBendrinimu: boolean): Promise<Nuotrauka> {
  mkdirSync(NUOTRAUKU_PODELIS, { recursive: true });
  const duomenys = await readFile(failas);
  // „error“ – neatleidžiama nukirsta ar sugadinta nuotrauka, bet atleidžiami telefonų paliekami smulkūs neatitikimai
  const atverti = (): Sharp => sharp(duomenys, { failOn: 'error' }).autoOrient();
  const m = await atverti().metadata();
  const { plotis, aukstis } = sumazinta(m.autoOrient.width, m.autoOrient.height);
  const plociai = koduojami(plotis, dydziai);
  const n: Nuotrauka = { atspaudas: createHash('sha256').update(duomenys).digest('hex').slice(0, 16), plotis, aukstis, plociai };

  const tinkamaTokia = m.format === 'webp' && m.width === plotis && m.height === aukstis && plociai.length > 1
    && !m.exif && !m.xmp && !m.iptc && (m.orientation ?? 1) === 1 && (m.pages ?? 1) === 1;
  const kurti = plociai.map((w) => () => sukurti(adresas(n, w), () => (w === plotis && tinkamaTokia ? Promise.resolve(duomenys)
    : atverti().resize({ width: w, withoutEnlargement: true }).webp({ quality: KOKYBE }).toBuffer())));
  // Pirmiausia miniatiūra: ją kuriant nuotrauka perskaitoma visa, todėl sugadinta toliau nekeliauja
  for (const k of kurti) await k();
  if (suBendrinimu) {
    await sukurti(bendrinimui(n), () => atverti().resize({ width: BENDRINIMO_PLOTIS, withoutEnlargement: true })
      .flatten({ background: '#fff' }).jpeg({ quality: KOKYBE, mozjpeg: true }).toBuffer());
  }
  return n;
}

/** Paruošia nuotrauką arba, jei jos perskaityti nepavyko, įspėja ir grąžina undefined.
    `vieta` – kaip nuotrauką vadinti įspėjime. */
export async function paruosti(failas: string, vieta: string, dydziai: readonly number[], suBendrinimu = false): Promise<Nuotrauka | undefined> {
  if (!existsSync(failas)) {
    ispeti(`${vieta}: nerastas nuotraukos failas – nuotrauka nerodoma`);
    return undefined;
  }
  try {
    return await eileje(() => apdoroti(failas, dydziai, suBendrinimu));
  } catch (e) {
    ispeti(`${vieta}: nuotraukos nepavyko perskaityti – ji nerodoma (${(e as Error).message.split('\n')[0]})`);
    return undefined;
  }
}

/** Visi iki šiol paruošti failai – puslapiui src/pages/nuotraukos/[failas].ts. Nepavykę praleidžiami. */
export async function paruostiFailai(): Promise<{ vardas: string; failas: string }[]> {
  const visi = await Promise.allSettled([...failai].map(async ([vardas, failas]) => ({ vardas, failas: await failas })));
  return visi.flatMap((r) => (r.status === 'fulfilled' ? [r.value] : []));
}
