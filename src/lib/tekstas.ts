/* Smulkūs teksto pagalbininkai. */

/** Lietuviška daugiskaita: 1 nuotrauka, 2 nuotraukos, 10 nuotraukų, 21 nuotrauka. */
export function kiekis(n: number, vienas: string, keli: string, daug: string): string {
  const d = n % 10;
  const s = n % 100;
  const zodis = d === 1 && s !== 11 ? vienas : d >= 2 && !(s >= 12 && s <= 19) ? keli : daug;
  return `${n} ${zodis}`;
}

export const nuotrauku = (n: number): string => kiekis(n, 'nuotrauka', 'nuotraukos', 'nuotraukų');

/** Teksto pradžia iki `riba` ženklų: pirmiausia bandoma baigti sakinio, jei ne – žodžio pabaiga. */
export function istrauka(visas: string, riba = 160): string {
  const tekstas = visas.replace(/\s+/g, ' ').trim();
  if (tekstas.length <= riba) return tekstas;
  const pradzia = tekstas.slice(0, riba + 1);
  const galas = [...pradzia.matchAll(/[.!?](?=\s+\p{Lu})/gu)].at(-1)?.index ?? -1;
  if (galas >= 80) return pradzia.slice(0, galas + 1);
  const tarpas = pradzia.lastIndexOf(' ');
  return `${pradzia.slice(0, tarpas > 0 ? tarpas : riba).replace(/[\s,;:–—-]+$/, '')}…`;
}

/** Pastraipos: jas skiria nauja eilutė – ir viena, ir tuščia tarp jų. */
export const pastraipos = (t: string): string[] => t.split(/\s*\n\s*/).filter(Boolean);

/** Neskaidomi tarpai: „14 d.“ ir „50 €“ neišskiriami per dvi eilutes, brūkšnys nepradeda eilutės. */
export const tarpai = (t: string): string =>
  t.replace(/(\d) (?=(?:d|m|val|min|mėn|a|p|kv|proc|Eur|eur)\.|€|Eur\b|eur\b|%)/g, '$1\u00a0').replace(/ (?=[–—] )/g, '\u00a0');

/** Adreso trumpiniai („Klaipėdos r.“, „tak. 4“) nenukeliami į kitą eilutę atskirai nuo žodžio. */
export const adresas = (t: string): string => t.replace(/ (?=(?:al|g|k|r|sav|sen|pr|tak)\.)/g, '\u00a0').replace(/\. (?=\d)/g, '.\u00a0');
