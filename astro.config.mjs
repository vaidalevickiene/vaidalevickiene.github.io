import { existsSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import { SVETAINE } from './src/lib/adresas.ts';
import { BANDYMAS, PODELIS } from './src/lib/aplinka.ts';
import { NUOTRAUKU_PODELIS } from './src/lib/apdorojimas.ts';
import { mb } from './src/lib/bukle.ts';
import { iterpiamasSkriptas } from './src/lib/iterpiamas-skriptas.ts';
import { dabartinisIrasas, papildytiBusena } from './src/lib/talpa.ts';

// Lankytojai naudoja ir senesnius telefonus
const NARSYKLES = ['chrome100', 'edge100', 'firefox100', 'safari15', 'ios15'];

const ISVESTIS = BANDYMAS ? `./.bandymai/${BANDYMAS}` : './dist';
/** Į svetainės žemėlapį – tik indeksuojami puslapiai: be būklės ir, kol darbų nėra, be /darbai/. Žemėlapis
    sudaromas jau sukūrus puslapius, todėl sprendžiama iš jų pačių. */
const indeksuojamas = (adresas) => !/<meta name="robots" content="noindex"/.test(readFileSync(path.join(ISVESTIS, decodeURI(new URL(adresas).pathname), 'index.html'), 'utf8'));

/** Pabaigoje – iš podėlio išmetamos nebenaudojamos nuotraukos ir suskaičiuojama, kiek vietos užima svetainė
    (admin/busena.json). Turi būti paskutinė: skaičiuojamas galutinis dist/. Ar telpa, sprendžia ne kūrimas, o
    scripts/talpa.mjs: kūrimui nepavykus, „Actions“ neišsaugotų nuotraukų podėlio. */
const svetainesTalpa = () => ({
  name: 'svetaines-talpa',
  hooks: {
    'astro:build:done': ({ dir }) => {
      const dist = fileURLToPath(dir);
      if (existsSync(NUOTRAUKU_PODELIS)) {
        for (const f of readdirSync(NUOTRAUKU_PODELIS)) {
          if (!existsSync(path.join(dist, 'nuotraukos', f))) rmSync(path.join(NUOTRAUKU_PODELIS, f));
        }
      }
      // performance.now() – laikas nuo „Astro“ paleidimo
      const { dydziai: d } = papildytiBusena(dist, dabartinisIrasas(), performance.now() / 1000);
      console.log(`[talpa] ${mb(d.is_viso)}: nuotraukos ${mb(d.nuotraukos)}, svetainė ${mb(d.svetaine)}`);
    },
  },
});

export default defineConfig({
  site: SVETAINE,
  output: 'static',
  trailingSlash: 'always',
  build: { format: 'directory' },
  cacheDir: `./${PODELIS}`,
  outDir: ISVESTIS,
  integrations: [sitemap({ filter: indeksuojamas }), svetainesTalpa()],
  devToolbar: { enabled: false },
  vite: {
    build: { target: NARSYKLES, cssTarget: NARSYKLES },
    plugins: [
      // Administravimo langui (src/pages/admin/[skriptas].js.ts)
      iterpiamasSkriptas('virtual:rodiklis', new URL('./src/scripts/rodiklis.ts', import.meta.url), 'bpRodiklis', NARSYKLES),
      iterpiamasSkriptas('virtual:ikelimai', new URL('./src/scripts/ikelimai.ts', import.meta.url), 'bpIkelimai', NARSYKLES),
    ],
  },
});
