/* Svetainės būklės duomenys būklės puslapiui, administravimo langui ir „Actions“. Jokių asmens duomenų.
   Dydžiai, kūrimo trukmė ir įrašas įrašomi vėliau, kai svetainė jau sukurta (src/lib/talpa.ts). */
import type { APIRoute } from 'astro';
import { SVETAINE, domenoVardas } from '../../lib/adresas.ts';
import { NUOTRAUKOS_PEDSAKAS, TALPOS_RIBA, type Busena } from '../../lib/bukle.ts';
import { darbai, nuotraukuKiekis } from '../../lib/darbai.ts';
import { arData } from '../../lib/datos.ts';
import { cmsVersija, nustatymai } from '../../lib/duomenys.ts';

export const GET: APIRoute = async () => {
  const visi = await darbai();
  const vardas = domenoVardas(SVETAINE);
  const { domenas_iki: iki } = nustatymai();
  const busena: Busena = {
    sukurta: new Date().toISOString(),
    irasas: null,
    riba: TALPOS_RIBA,
    dydziai: { nuotraukos: 0, svetaine: 0, is_viso: 0 },
    kiekiai: { darbai: visi.length, nuotraukos: visi.reduce((viso, d) => viso + nuotraukuKiekis(d), 0) },
    nuotraukos_pedsakas: NUOTRAUKOS_PEDSAKAS,
    kurimo_trukme: 0,
    domenas: vardas ? { vardas, iki: arData(iki) ? iki : null } : null,
    cms_versija: cmsVersija(),
  };
  return new Response(JSON.stringify(busena), { headers: { 'Content-Type': 'application/json; charset=utf-8' } });
};
