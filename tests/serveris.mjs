/* Sukuria svetainę su bandomuoju turiniu ir ją paleidžia. Kiti turinio variantai – adresais /be-darbu/,
   /pasirinktas/ ir /be-pries/: nuorodos juose veda į pagrindinę svetainę, o nuotraukų vardai – turinio atspaudai,
   todėl jas galima sudėti į vieną katalogą. */
import { spawn } from 'node:child_process';
import { cpSync } from 'node:fs';
import { kurti } from './kurti.mjs';

const { aplinka } = await kurti('pilnas', 'ekranai', process.argv[3] !== 'tvarkingas');
for (const v of ['be-darbu', 'pasirinktas', 'be-pries']) {
  await kurti(v, `ekranai-${v}`);
  for (const k of ['index.html', 'darbai/index.html']) cpSync(`.bandymai/ekranai-${v}/${k}`, `.bandymai/ekranai/${v}/${k}`);
  if (v !== 'be-darbu') cpSync(`.bandymai/ekranai-${v}/nuotraukos`, '.bandymai/ekranai/nuotraukos', { recursive: true });
}
spawn(process.execPath, ['node_modules/astro/bin/astro.mjs', 'preview', '--port', process.argv[2] ?? '4398'], { env: aplinka, stdio: 'inherit' });
