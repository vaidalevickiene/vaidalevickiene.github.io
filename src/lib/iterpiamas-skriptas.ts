/* Administravimo lango skriptai pateikiami pastoviais adresais (/admin/rodiklis.js), nes pats langas – paprastas
   failas. Todėl čia modulis su visais importais surenkamas į vieną paprastą (IIFE) skriptą, kurį puslapis gauna kaip
   tekstą: import kodas from 'virtual:rodiklis' */
import { fileURLToPath } from 'node:url';
import { build, type Plugin, type Rolldown } from 'vite';

/** @param vardas – virtualaus modulio vardas; @param failas – skripto failas; @param globalus – IIFE vardas */
export function iterpiamasSkriptas(vardas: string, failas: URL, globalus: string, target: string[]): Plugin {
  const id = `\0${vardas}`;
  let kurimoRezimas = false;
  return {
    name: 'iterpiamas-skriptas',
    configResolved(config) { kurimoRezimas = config.command === 'serve'; },
    resolveId(kas) { return kas === vardas ? id : undefined; },
    async load(kas) {
      if (kas !== id) return undefined;
      const rezultatas = await build({
        configFile: false,
        publicDir: false,
        logLevel: 'warn',
        mode: kurimoRezimas ? 'development' : 'production',
        define: { 'import.meta.env.DEV': String(kurimoRezimas) },
        build: { write: false, target, lib: { entry: fileURLToPath(failas), formats: ['iife'], name: globalus } },
      });
      const [skriptas] = (rezultatas as Rolldown.RolldownOutput[])[0]?.output ?? [];
      if (!skriptas) throw new Error(`Nepavyko surinkti ${failas.pathname}`);
      for (const f of skriptas.moduleIds) if (!f.startsWith('\0')) this.addWatchFile(f);
      return `export default ${JSON.stringify(skriptas.code.trim())};`;
    },
  };
}
