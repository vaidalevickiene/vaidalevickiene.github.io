/* Administravimo lango papildymai, surinkti iš src/scripts/: /admin/rodiklis.js ir /admin/ikelimai.js.
   Pats langas (public/admin/index.html) yra paprastas failas, todėl skriptai pateikiami pastoviais adresais. */
import type { APIRoute } from 'astro';
import ikelimai from 'virtual:ikelimai';
import rodiklis from 'virtual:rodiklis';

export const getStaticPaths = () => [
  { params: { skriptas: 'rodiklis' }, props: { kodas: rodiklis } },
  { params: { skriptas: 'ikelimai' }, props: { kodas: ikelimai } },
];
export const GET: APIRoute<{ kodas: string }> = ({ props }) =>
  new Response(props.kodas, { headers: { 'Content-Type': 'text/javascript; charset=utf-8' } });
