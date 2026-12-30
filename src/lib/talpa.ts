/* Kiek vietos užima sukurta svetainė ir jos būklės failas admin/busena.json. Kiekius ir nustatymus į jį įrašo
   src/pages/admin/busena.json.ts, o dydžius – šis failas, kai dist/ jau visas sukurtas. */
import { execFileSync } from 'node:child_process';
import { readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { pedsakas, type Busena, type Dydziai } from './bukle.ts';

export const BUSENOS_FAILAS = 'admin/busena.json';

/** Kuriai daliai priklauso dist/ failas (`kelias` – su pasvirais brūkšniais, be pradinio). */
const kategorija = (kelias: string): keyof Omit<Dydziai, 'is_viso'> => (kelias.startsWith('nuotraukos/') ? 'nuotraukos' : 'svetaine');

export function dydziai(failai: Iterable<{ kelias: string; baitai: number }>): Dydziai {
  const d = { nuotraukos: 0, svetaine: 0, is_viso: 0 };
  for (const { kelias, baitai } of failai) {
    d[kategorija(kelias)] += baitai;
    d.is_viso += baitai;
  }
  return d;
}

const visiFailai = (dist: string): { kelias: string; baitai: number }[] =>
  readdirSync(dist, { recursive: true, withFileTypes: true }).filter((f) => f.isFile()).map((f) => {
    const pilnas = path.join(f.parentPath, f.name);
    return { kelias: path.relative(dist, pilnas).replaceAll(path.sep, '/'), baitai: statSync(pilnas).size };
  });

/** Repozitorijos įrašas, iš kurio kuriama. */
export function dabartinisIrasas(): string | null {
  try {
    return execFileSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
  } catch {
    return null;
  }
}

/** Būklės failą papildo dydžiais. Jis ir pats užima vietos, todėl perskaičiuojama, kol skaičiai sutampa. */
export function papildytiBusena(dist: string, irasas: string | null, trukme: number): Busena {
  const failas = path.join(dist, BUSENOS_FAILAS);
  const pradine = JSON.parse(readFileSync(failas, 'utf8')) as Busena;
  const kiti = visiFailai(dist).filter((f) => f.kelias !== BUSENOS_FAILAS);
  let savas = 0;
  for (;;) {
    const d = dydziai([...kiti, { kelias: BUSENOS_FAILAS, baitai: savas }]);
    const busena: Busena = {
      ...pradine,
      irasas,
      dydziai: d,
      nuotraukos_pedsakas: pedsakas(d.nuotraukos, pradine.kiekiai.nuotraukos),
      kurimo_trukme: Math.round(trukme * 10) / 10,
    };
    const tekstas = `${JSON.stringify(busena, null, 2)}\n`;
    const ilgis = Buffer.byteLength(tekstas);
    // Ilgesnis skaičius failą gali tik pailginti, todėl sustojama ir tada, kai jis nebeilgėja
    if (ilgis <= savas) {
      writeFileSync(failas, tekstas.padEnd(savas, '\n'));
      return busena;
    }
    savas = ilgis;
  }
}
