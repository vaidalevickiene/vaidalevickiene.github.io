/** Svetainės adresas ir vardas – „Astro“ nustatymams (astro.config.mjs), puslapiams ir būklės pranešimams. */
export const SVETAINE = 'https://vaidalevickiene.github.io';
export const PAVADINIMAS = 'Minkštų baldų pertraukimas';

/** Nupirktas domenas. „github.io“ – ne mūsų, jo pratęsti nereikia, todėl kol savo domeno nėra – null, ir būklės
    puslapyje domeno eilutės nėra. Ką dar pakeisti jį nupirkus – CLAUDE.md, „Kai atsiras domenas“. */
export const domenoVardas = (adresas: string): string | null => {
  const { hostname } = new URL(adresas);
  return hostname.endsWith('.github.io') ? null : hostname.replace(/^www\./, '');
};
