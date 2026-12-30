/* Datų logika. Visur dirbama su ISO datos tekstu „2026-07-27“ (be laiko ir laiko juostos),
   todėl skaičiavimai nepriklauso nuo serverio ar lankytojo laiko juostos.
   Failas naudojamas ir kūrimo metu, ir naršyklėje. */

export type Iso = string;

export const LAIKO_JUOSTA = 'Europe/Vilnius';

const MENESIAI = [
  'sausis', 'vasaris', 'kovas', 'balandis', 'gegužė', 'birželis',
  'liepa', 'rugpjūtis', 'rugsėjis', 'spalis', 'lapkritis', 'gruodis',
] as const;
/** Ko? – „rugsėjo“. */
const MENESIAI_KO = [
  'sausio', 'vasario', 'kovo', 'balandžio', 'gegužės', 'birželio',
  'liepos', 'rugpjūčio', 'rugsėjo', 'spalio', 'lapkričio', 'gruodžio',
] as const;

/** Šiandienos data Lietuvoje. */
export function siandienLietuvoje(dabar: Date = new Date()): Iso {
  const dalys = new Intl.DateTimeFormat('en-US', {
    timeZone: LAIKO_JUOSTA, year: 'numeric', month: '2-digit', day: '2-digit',
  }).formatToParts(dabar);
  const dalis = (tipas: string): string => dalys.find((d) => d.type === tipas)?.value ?? '';
  return `${dalis('year')}-${dalis('month')}-${dalis('day')}`;
}

/** Ar tekstas yra tikra data (2026-02-30 – ne). */
export function arData(tekstas: string): boolean {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(tekstas);
  if (!m) return false;
  const [y, men, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  return men >= 1 && men <= 12 && d >= 1 && d <= new Date(Date.UTC(y, men, 0)).getUTCDate();
}

function dalys(iso: Iso): { metai: number; menuo: number; diena: number } {
  const [metai = 0, menuo = 1, diena = 1] = iso.split('-').map(Number);
  return { metai, menuo, diena };
}

/** „2026 m. rugsėjo 14 d.“ */
export function ilgaData(iso: Iso): string {
  const { metai, menuo, diena } = dalys(iso);
  return `${metai}\u00a0m. ${MENESIAI_KO[menuo - 1]} ${diena}\u00a0d.`;
}

/** „2026 m. rugsėjis“ */
export function metaiMenuo(iso: Iso): string {
  const { metai, menuo } = dalys(iso);
  return `${metai}\u00a0m. ${MENESIAI[menuo - 1]}`;
}
