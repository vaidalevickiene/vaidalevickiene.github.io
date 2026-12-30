/* Ar paskutinis išsaugojimas publikuotas – iš viešos „GitHub“ API, be rakto: repozitorija vieša. Tik taip
   galima sužinoti ir tai, kad nauja versija nepublikuota – pačioje svetainėje tada lieka senoji.

   Be rakto leidžiama 60 užklausų per valandą iš vieno IP adreso, todėl jų kuo mažiau: kai viskas gerai – viena,
   nepavykus – dar dvi priežasčiai sužinoti.
   https://docs.github.com/en/rest/using-the-rest-api/rate-limits-for-the-rest-api */
import { VIRSYTA_ANTRASTE } from './bukle.ts';

export const REPOZITORIJA = 'https://github.com/vaidalevickiene/vaidalevickiene.github.io';
const API = 'https://api.github.com/repos/vaidalevickiene/vaidalevickiene.github.io';

/** Nuskaito API adresą; nepavykus – meta klaidą. */
export type Imti = (kelias: string) => Promise<unknown>;

/* API versija nenurodoma: nebepalaikomos versijos užklausą „GitHub“ atmestų, o nenurodyta reiškia numatytąją */
export const imtiIsGithub: Imti = async (kelias) => {
  const r = await fetch(kelias.startsWith('https:') ? kelias : `${API}${kelias}`, {
    headers: { Accept: 'application/vnd.github+json' },
    signal: AbortSignal.timeout(15_000),
  });
  if (!r.ok) throw new Error(`„GitHub“ API: ${r.status}`);
  return r.json();
};

interface Paleidimas { id: number; status: string | null; conclusion: string | null; html_url: string }
interface Darbas {
  name: string; conclusion: string | null; check_run_url: string;
  steps?: { name: string; conclusion: string | null }[];
}
interface Pastaba { annotation_level: string | null; title: string | null; message: string | null }

export type Publikavimas =
  | { busena: 'publikuota' | 'vyksta'; nuoroda: string }
  | { busena: 'nepavyko'; nuoroda: string; talpa: boolean; priezastis: string };

/** Paskutinio publikavimo darbo baigtis. */
export async function publikavimas(imti: Imti): Promise<Publikavimas> {
  const { workflow_runs: [p] } = await imti('/actions/workflows/deploy.yml/runs?branch=main&per_page=1') as { workflow_runs: Paleidimas[] };
  if (!p) throw new Error('nėra nė vieno publikavimo');
  const nuoroda = p.html_url;
  if (p.status !== 'completed') return { busena: 'vyksta', nuoroda };
  if (p.conclusion === 'success') return { busena: 'publikuota', nuoroda };

  const { jobs } = await imti(`/actions/runs/${p.id}/jobs`) as { jobs: Darbas[] };
  const nepavykes = jobs.find((d) => d.conclusion && !['success', 'skipped', 'neutral'].includes(d.conclusion));
  const nesekme = (priezastis: string, talpa = false): Publikavimas => ({ busena: 'nepavyko', nuoroda, talpa, priezastis });
  if (!nepavykes) return nesekme('publikavimo darbas nebaigtas');
  if (nepavykes.conclusion === 'cancelled') return nesekme('publikavimo darbas atšauktas');
  if (nepavykes.conclusion === 'timed_out') return nesekme('publikavimas užtruko ilgiau, nei leidžiama');
  const pastabos = await imti(`${nepavykes.check_run_url}/annotations`).catch(() => []) as Pastaba[];
  const talpa = pastabos.find((x) => x.title?.startsWith(VIRSYTA_ANTRASTE));
  if (talpa) return nesekme(talpa.message ?? '', true);
  const zingsnis = nepavykes.steps?.find((z) => z.conclusion === 'failure')?.name;
  return nesekme(`publikavimo darbe nepavyko žingsnis „${zingsnis ?? nepavykes.name}“`);
}

/** Saugyklos dydis su istorija, baitais: API jį pateikia kilobaitais. */
export async function saugyklosDydis(imti: Imti): Promise<number> {
  return (await imti('') as { size: number }).size * 1024;
}
