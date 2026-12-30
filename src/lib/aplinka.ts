/* Kūrimo aplinka: turinio ir podėlio katalogai, įspėjimai.
   Aplinkos kintamieji skirti tik bandymams (tests/kurti.mjs):
     BP_TURINYS=katalogas  naudoja kitą turinį
     BP_BANDYMAS=vardas    rezultatas ir podėlis – kataloge .bandymai/ */
import path from 'node:path';

export const TURINYS = path.resolve(process.env.BP_TURINYS ?? 'src');
export const BANDYMAS = process.env.BP_BANDYMAS;
/** Numatytasis „Astro“ podėlis: jį tarp kūrimų išsaugo „Actions“ (withastro/action). */
export const PODELIS = BANDYMAS ? `.bandymai/podelis-${BANDYMAS}` : 'node_modules/.astro';

const jauIspeta = new Set<string>();
/** Įspėjimas kūrimo žurnale; „GitHub Actions“ jį parodo ir darbo santraukoje. */
export function ispeti(zinute: string): void {
  if (jauIspeta.has(zinute)) return;
  jauIspeta.add(zinute);
  console.warn(process.env.GITHUB_ACTIONS ? `::warning title=Turinys::${zinute}` : `[turinys] ${zinute}`);
}
