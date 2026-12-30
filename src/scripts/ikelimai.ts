/* Įkėlimo kontrolė administravimo lange: jei naujos įrašo nuotraukos netilptų, įrašas neišsaugomas
   ir pasakoma kodėl. Naudojamas CMS numatytas patikrinimas prieš išsaugant (registerValidator,
   https://sveltiacms.app/docs/api/validators): dar neišsaugoti failai jame matomi kaip blob: adresai.

   Tai tik pagalba redaktoriui: talpos duomenys – iš paskutinio publikavimo. Tikrasis saugiklis –
   scripts/talpa.mjs. Todėl ko nors nepavykus sužinoti, išsaugoti leidžiama. */
import { arBusena, netelpa, poreikis, type Busena, type NaujasFailas } from '../lib/bukle.ts';

interface Tikrinimas { data: unknown; slug: string; isNew: boolean; collection: string; signal?: AbortSignal }
interface Irasas { get: (laukas: string) => unknown }
interface Cms {
  registerValidator: (v: { validate: (x: Tikrinimas) => Promise<string | undefined> }) => void;
  registerEventListener: (v: { name: 'postSave'; handler: (x: { entry: Irasas }) => void }) => void;
}

const GALIOJA = 60_000;
let nuskaityta: { kada: number; busena: Busena } | undefined;

async function busena(): Promise<Busena | undefined> {
  if (nuskaityta && Date.now() - nuskaityta.kada < GALIOJA) return nuskaityta.busena;
  const r = await fetch('/admin/busena.json', { cache: 'no-cache', signal: AbortSignal.timeout(8000) });
  const b: unknown = r.ok ? await r.json() : null;
  if (!arBusena(b)) return undefined;
  nuskaityta = { kada: Date.now(), busena: b };
  return b;
}

/** Visi naujų failų adresai įrašo duomenyse. */
function naujiFailai(x: unknown, rasti = new Set<string>()): Set<string> {
  if (typeof x === 'string') for (const [a] of x.matchAll(/blob:https?:\/\/[^\s"'()<>]+/g)) rasti.add(a);
  else if (x && typeof x === 'object') for (const v of Object.values(x)) naujiFailai(v, rasti);
  return rasti;
}

const failas = async (adresas: string): Promise<NaujasFailas> => {
  const b = await (await fetch(adresas)).blob();
  return { baitai: b.size, tipas: b.type };
};

/* Šiame lange išsaugoti failai, kurių paskutinio publikavimo duomenyse dar nėra */
let tikrintas = 0;
let issaugoti: { kada: number; baitai: number }[] = [];

const cms = (window as unknown as { CMS?: Partial<Cms> }).CMS;
if (cms?.registerValidator) {
  cms.registerValidator({
    validate: async ({ data }) => {
      try {
        tikrintas = 0;
        const adresai = [...naujiFailai(data)];
        if (!adresai.length) return undefined;
        const reikia = poreikis(await Promise.all(adresai.map(failas)));
        tikrintas = reikia;
        const b = await busena();
        if (!b) return undefined;
        issaugoti = issaugoti.filter((x) => x.kada > Date.parse(b.sukurta));
        return netelpa(b, reikia, issaugoti.reduce((viso, x) => viso + x.baitai, 0));
      } catch (e) {
        console.warn('Įkėlimo kontrolė:', e);
        return undefined;
      }
    },
  });
  cms.registerEventListener?.({
    name: 'postSave',
    handler: () => {
      if (tikrintas) issaugoti.push({ kada: Date.now(), baitai: tikrintas });
      tikrintas = 0;
    },
  });
}
