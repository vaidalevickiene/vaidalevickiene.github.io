/* Publikuojamos darbų nuotraukų kopijos (src/lib/apdorojimas.ts). Kopijuojama iš podėlio: visos iš karto netilptų į
   atmintį, todėl puslapiui perduodama tik failo vieta. */
import { readFile } from 'node:fs/promises';
import type { APIRoute } from 'astro';
import { paruostiFailai } from '../../lib/apdorojimas.ts';
import { darbai } from '../../lib/darbai.ts';

export const getStaticPaths = async () => {
  await darbai();
  return (await paruostiFailai()).map(({ vardas, failas }) => ({ params: { failas: vardas }, props: { failas } }));
};
export const GET: APIRoute<{ failas: string }> = async ({ props }) =>
  new Response(new Uint8Array(await readFile(props.failas)), { headers: { 'Content-Type': props.failas.endsWith('.jpg') ? 'image/jpeg' : 'image/webp' } });
