/* Bandomasis kūrimas. „Astro“ visiems to paties katalogo kūrimams naudoja bendrą .astro/,
   todėl vienu metu vykdomi testai kuria paeiliui – laukia užrakto. */
import { execFile } from 'node:child_process';
import { mkdirSync, rmSync, statSync } from 'node:fs';
import { promisify } from 'node:util';
import { paruostiTurini } from './bandomasis-turinys.mjs';

const UZRAKTAS = '.bandymai/uzraktas';
const miegoti = (ms) => new Promise((r) => setTimeout(r, ms));

/** @param {import('./bandomasis-turinys.mjs').Rusis} rusis
    @param {string} [vardas]
    @param {boolean} [netvarkingi]
    @returns {Promise<{ isvestis: string, aplinka: Record<string, string | undefined> }>} */
export async function kurti(rusis, vardas = rusis, netvarkingi = false) {
  mkdirSync('.bandymai', { recursive: true });
  // Turinys ruošiamas dar nelaukiant eilės: kiekvienas – savo kataloge
  const turinys = await paruostiTurini(rusis, vardas, netvarkingi);
  for (;;) {
    try { mkdirSync(UZRAKTAS); break; } catch {
      // Nutraukto testo paliktas užraktas nebegalioja po minutės
      try { if (Date.now() - statSync(UZRAKTAS).mtimeMs > 60_000) rmSync(UZRAKTAS, { recursive: true, force: true }); } catch { /* ką tik atrakinta */ }
      await miegoti(200);
    }
  }
  try {
    const env = { ...process.env, ...turinys, BP_BANDYMAS: vardas, NO_COLOR: '1' };
    delete env.GITHUB_ACTIONS; // įspėjimai testuose tikrinami paprastu pavidalu
    const { stdout, stderr } = await promisify(execFile)(process.execPath, ['node_modules/astro/bin/astro.mjs', 'build'], { env, maxBuffer: 1e8 });
    return { isvestis: stdout + stderr, aplinka: env };
  } finally {
    rmSync(UZRAKTAS, { recursive: true, force: true });
  }
}
