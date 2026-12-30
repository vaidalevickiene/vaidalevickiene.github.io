/* Talpos rodiklis administravimo lange – siaura juostelė po „Sveltia CMS“ langu su nuoroda į /admin/bukle/.
   CMS rodoma elemente #nc-root (https://sveltiacms.app/docs/customization#custom-mount-element), todėl juostelė
   nieko neuždengia: atsiradusi ji tik šiek tiek sumažina CMS langą.

   Savarankiškas: su CMS nesikeičia duomenimis, jos funkcijų nekviečia ir prisijungimo rakto neskaito. Neįsikėlus
   busena.json arba neatpažinus CMS lango, juostelės tiesiog nėra. */
import { TALPOS_LYGIS, arBusena, domenas, procentai, talposBusena, type Lygis } from '../lib/bukle.ts';
import { siandienLietuvoje } from '../lib/datos.ts';
import { imtiIsGithub, publikavimas } from '../lib/github.ts';

const ATNAUJINTI_KAS = 10 * 60_000;
const ZENKLAI: Record<Lygis, string> = { gerai: '✓', demesio: '!', klaida: '✕' };
const saknis = document.getElementById('nc-root');

/** Prisijungus CMS lange atsiranda turinio meniu arba įrankių juosta; prisijungimo lange jų nėra. */
const prisijungta = (): boolean => Boolean(saknis?.querySelector('nav, main, [role="toolbar"]'));

async function busena(): Promise<{ lygis: Lygis; tekstas: string } | null> {
  const [r, p] = await Promise.all([
    fetch('/admin/busena.json', { cache: 'no-cache' }),
    publikavimas(imtiIsGithub).catch(() => undefined),
  ]);
  const b: unknown = r.ok ? await r.json() : null;
  if (!arBusena(b)) return null;
  const { is_viso: uzimta } = b.dydziai;
  const t = talposBusena(uzimta, b.riba);
  const talpa = `Talpa ${procentai(uzimta, b.riba)}\u00a0%`;
  if (t === 'virsyta' || p?.busena === 'nepavyko') return { lygis: 'klaida', tekstas: `${talpa} – svetainė neatnaujinama` };
  if (t === 'baigiasi') return { lygis: TALPOS_LYGIS[t], tekstas: `${talpa} – vieta baigiasi` };
  if (b.domenas && domenas(b.domenas, siandienLietuvoje()).lygis === 'klaida') return { lygis: 'klaida', tekstas: `${talpa} – pratęskite domeną` };
  return { lygis: TALPOS_LYGIS[t], tekstas: t === 'mazeja' ? `${talpa} – vietos mažėja` : talpa };
}

const nuoroda = Object.assign(document.createElement('a'), { id: 'talpos-rodiklis', href: '/admin/bukle/', target: '_blank', rel: 'noopener' });
let atnaujinta = 0;

async function atnaujinti(): Promise<void> {
  atnaujinta = Date.now();
  try {
    const b = await busena();
    if (!b) return;
    nuoroda.dataset['lygis'] = b.lygis;
    const zenklas = Object.assign(document.createElement('span'), { textContent: ZENKLAI[b.lygis], ariaHidden: 'true' });
    nuoroda.replaceChildren(zenklas, b.tekstas);
    nuoroda.title = 'Svetainės būklė (atsidaro naujame skirtuke)';
  } catch (e) {
    console.warn('Talpos rodiklis:', e);
  }
}

function tikrinti(): void {
  if (document.hidden) return;
  if (!prisijungta()) {
    nuoroda.remove();
    return;
  }
  if (Date.now() - atnaujinta > ATNAUJINTI_KAS) void atnaujinti();
  if (nuoroda.childNodes.length && !nuoroda.isConnected) document.body.append(nuoroda);
}

if (saknis) {
  setInterval(tikrinti, 1000);
  document.addEventListener('visibilitychange', tikrinti);
}
