/* Būklės puslapis /admin/bukle/. Kiekvienas duomenų šaltinis nepriklausomas: vienam neatsakius, kiti rodomi. */
import {
  TALPOS_LYGIS, TALPOS_TEKSTAS, arBusena, domenas, isvada, mb, procentai, talposBusena, telpaNuotrauku, tukstanciai,
  type Busena, type Lygis, type TalposBusena,
} from '../lib/bukle.ts';
import { ilgaData, siandienLietuvoje, LAIKO_JUOSTA } from '../lib/datos.ts';
import { REPOZITORIJA, imtiIsGithub, publikavimas, saugyklosDydis } from '../lib/github.ts';
import { kiekis, nuotrauku } from '../lib/tekstas.ts';

const NEPAVYKO = 'Nepavyko patikrinti, bandykite vėliau.';
type Zenklas = Lygis | 'nezinoma';
const ZENKLAI: Record<Zenklas, [string, string]> = {
  gerai: ['✓', 'gerai'], demesio: ['!', 'reikia dėmesio'], klaida: ['✕', 'klaida'], nezinoma: ['?', 'nežinoma'],
};
const rasti = <E extends HTMLElement = HTMLElement>(zyme: string): E => document.querySelector<E>(zyme) as E;
const rasyti = (zyme: string, tekstas: string): void => { rasti(zyme).textContent = tekstas; };
const nuoroda = (href: string, tekstas: string): HTMLAnchorElement => Object.assign(document.createElement('a'), { href, textContent: tekstas });

function eilute(id: string, lygis: Zenklas, ...sakinys: (string | Node)[]): void {
  const e = rasti(`[data-eilute="${id}"]`);
  e.dataset['lygis'] = lygis;
  (e.querySelector('.bukle__zenklas') as HTMLElement).textContent = ZENKLAI[lygis][0];
  (e.querySelector('[data-zodziais]') as HTMLElement).textContent = ` – ${ZENKLAI[lygis][1]}`;
  (e.querySelector('[data-sakinys]') as HTMLElement).replaceChildren(...sakinys);
}

function kada(iso: string): string {
  const d = new Date(iso);
  const laikas = new Intl.DateTimeFormat('lt-LT', { timeZone: LAIKO_JUOSTA, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(d);
  return `${ilgaData(siandienLietuvoje(d))} ${laikas}`;
}

function talpa(b: Busena, busena: TalposBusena): void {
  const { dydziai: d, riba, kiekiai: k } = b;
  const laisva = Math.max(0, riba - d.is_viso);
  rasti('[data-vieta]').dataset['lygis'] = TALPOS_LYGIS[busena];
  rasyti('[data-talpos-busena]', `${TALPOS_TEKSTAS[busena]}.`);
  // Užpildžius daugiau nei telpa, juosta rodo dalių santykį
  for (const id of ['nuotraukos', 'svetaine'] as const) {
    const dalis = rasti(`[data-juosta="${id}"]`);
    dalis.style.width = `${(d[id] / Math.max(riba, d.is_viso)) * 100}%`;
    dalis.hidden = d[id] === 0;
    rasyti(`[data-dydis="${id}"]`, mb(d[id]));
  }
  rasyti('[data-uzimta]', `Užimta ${mb(d.is_viso)} iš ${mb(riba)} (${procentai(d.is_viso, riba)}\u00a0%).`);
  if (busena === 'virsyta' && laisva) rasyti('[data-laisva]', 'Tiek užima lankytojų matoma versija, o paskutinis išsaugojimas nebetilpo.');
  else rasyti('[data-laisva]', laisva ? `Laisva ${mb(laisva)} – dar tilptų apie ${telpaNuotrauku(laisva, b.nuotraukos_pedsakas)}.` : 'Laisvos vietos nėra.');
  rasyti('[data-kiekis="nuotraukos"]', `${nuotrauku(k.nuotraukos).replace(/^\d+/, tukstanciai(k.nuotraukos))}, ${kiekis(k.darbai, 'darbas', 'darbai', 'darbų')}`);
  rasyti('[data-kiekis="svetaine"]', 'puslapiai, šriftai, turinio valdymas');
  rasti('[data-talpos-duomenys]').hidden = false;
}

async function busenosFailas(): Promise<Busena> {
  const r = await fetch('/admin/busena.json', { cache: 'no-cache' });
  const b: unknown = r.ok ? await r.json() : null;
  if (!arBusena(b)) throw new Error('netinkamas busena.json');
  return b;
}

async function pagrindinis(): Promise<void> {
  const failas = busenosFailas().catch((e: unknown) => void console.warn(e));
  // Talpa parodoma iškart, nelaukiant „GitHub“; jo atsakymas būseną gali tik pabloginti
  void failas.then((b) => { if (b) talpa(b, talposBusena(b.dydziai.is_viso, b.riba)); });
  const [b, p] = await Promise.all([
    failas,
    publikavimas(imtiIsGithub).catch((e: unknown) => void console.warn(e)),
  ]);
  const nepublikuota = p?.busena === 'nepavyko' ? p : undefined;
  // Nepublikuotos versijos dydžio šiame puslapyje nėra: busena.json – iš tos, kurią mato lankytojai
  const busena = nepublikuota?.talpa ? 'virsyta' : b ? talposBusena(b.dydziai.is_viso, b.riba) : 'iprasta';

  if (b) talpa(b, busena);
  else rasti('[data-talpos-klaida]').hidden = false;

  const paskutini = b ? ` Lankytojai mato ${kada(b.sukurta)} versiją.` : '';
  if (!p) eilute('publikavimas', 'nezinoma', NEPAVYKO, paskutini);
  else if (p.busena === 'nepavyko') {
    eilute('publikavimas', 'klaida', `Nepavyko${p.talpa ? ' – viršyta talpa. ' : ': '}${p.priezastis}${/[.!?]$/.test(p.priezastis) ? '' : '.'}`, p.talpa ? ' ' : `${paskutini} `, nuoroda(p.nuoroda, 'Darbas „GitHub“'));
  } else if (p.busena === 'vyksta') eilute('publikavimas', 'gerai', 'Publikuojama… Tai trunka kelias minutes.', paskutini);
  else eilute('publikavimas', 'gerai', 'Paskutinis išsaugojimas publikuotas.', paskutini);

  // Kol savo domeno nėra, jo eilutės puslapyje nėra
  const dom = b?.domenas ? domenas(b.domenas, siandienLietuvoje()) : undefined;
  if (dom) eilute('domenas', dom.lygis, dom.tekstas);
  else if (!b && document.querySelector('[data-eilute="domenas"]')) eilute('domenas', 'nezinoma', NEPAVYKO);

  const i = b || nepublikuota
    ? isvada({
      talpa: busena,
      domenas: dom?.lygis ?? 'gerai',
      nepublikuota: nepublikuota?.priezastis.replace(/[.\s]+$/, ''),
      nezinoma: !p,
    })
    : { lygis: 'demesio', tekstas: 'Būklės patikrinti nepavyko, bandykite vėliau.' };
  rasyti('[data-isvada]', i.tekstas);
  rasti('[data-isvada]').dataset['lygis'] = i.lygis;

  if (b) {
    rasyti('[data-trukme]', `${kiekis(Math.max(1, Math.round(b.kurimo_trukme)), 'sekundė', 'sekundės', 'sekundžių')}`);
    if (b.irasas) rasti('[data-irasas]').replaceChildren(nuoroda(`${REPOZITORIJA}/commit/${b.irasas}`, b.irasas.slice(0, 7)));
    rasyti('[data-cms]', b.cms_versija ?? 'nežinoma');
    rasyti('[data-kada]', `Talpos duomenys – ${kada(b.sukurta)}, kai svetainė paskutinį kartą publikuota.`);
  }
  saugyklosDydis(imtiIsGithub).then((d) => rasyti('[data-saugykla]', mb(d)), () => rasyti('[data-saugykla]', NEPAVYKO));
}

void pagrindinis();
