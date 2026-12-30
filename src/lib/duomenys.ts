/* Turinio failų skaitymas: src/data/*.yml ir bendri laukų tipai. Neužpildyti ar netinkami laukai pakeičiami
   tuščiais: užsakovės klaida neturi sustabdyti svetainės kūrimo. */
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import YAML from 'yaml';
import { z } from 'astro/zod';
import { TURINYS, ispeti } from './aplinka.ts';
import { telefonas } from './telefonas.ts';

export const tekstas = z.unknown().optional().transform((v): string =>
  (v === null || v === undefined || typeof v === 'object' ? '' : String(v).trim()));
export const tekstai = z.unknown().optional().transform((v): string[] =>
  (Array.isArray(v) ? v : [v]).filter((x) => x !== null && x !== undefined && typeof x !== 'object').map((x) => String(x).trim()).filter(Boolean));

/** YAML failo turinys pagal schemą. Neperskaičius – įspėjama ir laikoma, kad neužpildyta nieko. */
export function skaityti<T extends z.ZodType>(kelias: string, schema: T): z.output<T> {
  let duomenys: unknown = {};
  try {
    duomenys = YAML.parse(readFileSync(path.join(TURINYS, kelias), 'utf8'));
  } catch (e) {
    ispeti(`${kelias} nepavyko perskaityti: ${(e as Error).message.split('\n')[0]}`);
  }
  return schema.parse(typeof duomenys === 'object' && duomenys && !Array.isArray(duomenys) ? duomenys : {});
}

export const pradzia = () => skaityti('data/pradzia.yml', z.object({ sakinys: tekstas, vietove: tekstas, darbas: tekstas }));

export const paslaugos = (): string[] => skaityti('data/paslaugos.yml', z.object({ paslaugos: tekstai })).paslaugos;

export function kainos() {
  const k = skaityti('data/kainos.yml', z.object({
    eilutes: z.array(z.object({ pavadinimas: tekstas, kaina: tekstas }).catch({ pavadinimas: '', kaina: '' })).catch([]),
    pastaba: tekstas,
  }));
  return { ...k, eilutes: k.eilutes.filter((e) => e.pavadinimas && e.kaina) };
}

/** Nuorodos adresas; „facebook.com/…“ be pradžios papildomas, o ne adresas – nerodomas. */
function nuoroda(ivesta: string): string {
  if (!ivesta) return '';
  const pilna = /^https?:\/\//i.test(ivesta) ? ivesta : `https://${ivesta}`;
  if (URL.canParse(pilna) && /^[^\s@]+\.[^\s@]+$/.test(new URL(pilna).hostname)) return pilna;
  ispeti(`kontaktai: „${ivesta}“ – ne nuoroda, nerodoma`);
  return '';
}

export function kontaktai() {
  const k = skaityti('data/kontaktai.yml', z.object({
    veikla: tekstas, vardas: tekstas, telefonas: tekstas, epastas: tekstas, facebook: tekstas, adresas: tekstas,
  }));
  const arPastas = !k.epastas || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(k.epastas);
  if (!arPastas) ispeti(`kontaktai: „${k.epastas}“ – ne el. pašto adresas, nerodomas`);
  return {
    ...k,
    epastas: arPastas ? k.epastas : '',
    facebook: nuoroda(k.facebook),
    /** Mygtukas „Skambinti“ rodomas tik tada, kai numerį įmanoma surinkti. */
    skambinti: telefonas(k.telefonas).nuoroda !== null,
    zemelapis: k.adresas ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(k.adresas)}` : '',
    yra: Boolean(k.veikla || k.vardas || k.telefonas || k.epastas || k.facebook || k.adresas),
  };
}

export const nustatymai = () => skaityti('data/nustatymai.yml', z.object({ aprasas: tekstas, domenas_iki: tekstas }));

/** Aprašas paieškos sistemoms: iš nustatymų, o jei jis tuščias – iš pradžios puslapio sakinio. */
export function svetainesAprasas(): string {
  const { sakinys, vietove } = pradzia();
  return nustatymai().aprasas || [sakinys, vietove].filter(Boolean).join(' ');
}

/** „Sveltia CMS“ versija – iš katalogo vardo, kurį nurodo administravimo puslapis. */
export function cmsVersija(): string | null {
  const html = path.resolve('public/admin/index.html');
  return existsSync(html) ? /sveltia-cms-(\d+\.\d+\.\d+)\//.exec(readFileSync(html, 'utf8'))?.[1] ?? null : null;
}
