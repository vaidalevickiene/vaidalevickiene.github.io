/* Sukuria svetainę su bandomuoju turiniu ir ją paleidžia. Kiti turinio variantai (bandomasis-turinys.mjs) – adresais
   /<variantas>/, /<variantas>/darbai/ ir /<variantas>/darbas/ (naujausias to varianto darbas): nuorodos juose veda į
   pagrindinę svetainę, o nuotraukų vardai – turinio atspaudai, todėl jas galima sudėti į vieną katalogą. */
import { spawn } from 'node:child_process';
import { cpSync, existsSync, readdirSync } from 'node:fs';
import { kurti } from './kurti.mjs';

const VARIANTAI = ['be-darbu', 'vienas', 'vienas-be-pries', 'be-pries', 'trys', 'pasirinktas'];
const [{ aplinka }] = await Promise.all([kurti('pilnas', 'ekranai', process.argv[3] !== 'tvarkingas'), ...VARIANTAI.map((v) => kurti(v, `ekranai-${v}`))]);
for (const v of VARIANTAI) {
  const is = `.bandymai/ekranai-${v}`;
  const i = `.bandymai/ekranai/${v}`;
  for (const k of ['index.html', 'darbai/index.html']) cpSync(`${is}/${k}`, `${i}/${k}`);
  // Darbų katalogų vardai prasideda data
  const darbas = readdirSync(`${is}/darbai`).filter((k) => k !== 'index.html').sort().at(-1);
  if (darbas) cpSync(`${is}/darbai/${darbas}/index.html`, `${i}/darbas/index.html`);
  if (existsSync(`${is}/nuotraukos`)) cpSync(`${is}/nuotraukos`, '.bandymai/ekranai/nuotraukos', { recursive: true });
}
spawn(process.execPath, ['node_modules/astro/bin/astro.mjs', 'preview', '--port', process.argv[2] ?? '4398'], { env: aplinka, stdio: 'inherit' });
