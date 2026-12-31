/* Kurie darbai kur rodomi. Čia – tik taisyklės, be failų: jas tikrina tests/atranka.test.ts. */

export const RUSYS = [
  { id: 'sofos-ir-kampai', vardas: 'Sofos ir kampai' },
  { id: 'foteliai', vardas: 'Foteliai' },
  { id: 'kedes', vardas: 'Kėdės' },
  { id: 'kita', vardas: 'Kita' },
] as const;
export type Rusis = (typeof RUSYS)[number];

interface Atrenkamas { id: string; rusis: Rusis; pries?: unknown }

/** Darbas pradžios puslapio viršuje: pasirinktas per /admin; nepasirinkus (arba jį ištrynus) – naujausias, turintis
    nuotrauką „prieš“; jei tokio nėra – naujausias. `darbai` – naujausi pirmi. */
export const virsausDarbas = <T extends Atrenkamas>(darbai: readonly T[], pasirinktas: string): T | undefined =>
  darbai.find((d) => d.id === pasirinktas) ?? darbai.find((d) => d.pries) ?? darbai[0];

/** Žymės: tik rūšys, kurių darbų yra; vienos rūšies filtruoti nėra ko. */
export function zymes(darbai: readonly Atrenkamas[]): Rusis[] {
  const esamos = RUSYS.filter((r) => darbai.some((d) => d.rusis.id === r.id));
  return esamos.length > 1 ? esamos : [];
}

/** Darbų puslapio aprašymas paieškai: „Atlikti darbai prieš ir po: sofos ir kampai, foteliai. Žiaukos“. „Kita“ –
    ne baldo pavadinimas, todėl neminima. */
export function darbuAprasas(darbai: readonly Atrenkamas[], vietove: string): string {
  const rusys = RUSYS.filter((r) => r.id !== 'kita' && darbai.some((d) => d.rusis.id === r.id)).map((r) => r.vardas.toLowerCase());
  const pradzia = darbai.some((d) => d.pries) ? 'Atlikti darbai prieš ir po' : 'Atlikti darbai';
  return `${[pradzia, rusys.join(', ')].filter(Boolean).join(': ')}. ${vietove}`.trim();
}

/** Pradžios plytelės: `matomos` – naujausi darbai, `kitos` – kurių prireiks pasirinkus rūšies žymę. */
export function plyteles<T extends Atrenkamas>(darbai: readonly T[], kiek: number): { matomos: T[]; kitos: T[] } {
  const matomos = darbai.slice(0, kiek);
  const rusiu = zymes(darbai).flatMap((r) => darbai.filter((d) => d.rusis.id === r.id).slice(0, kiek));
  return { matomos, kitos: darbai.filter((d) => !matomos.includes(d) && rusiu.includes(d)) };
}

/** „Kiti darbai“: pirmiausia tos pačios rūšies, abi dalys – nuo naujausio. */
export function kiti<T extends Atrenkamas>(darbai: readonly T[], sis: T, kiek: number): T[] {
  const be = darbai.filter((d) => d.id !== sis.id);
  return [...be.filter((d) => d.rusis.id === sis.rusis.id), ...be.filter((d) => d.rusis.id !== sis.rusis.id)].slice(0, kiek);
}
