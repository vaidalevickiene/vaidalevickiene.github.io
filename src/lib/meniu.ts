/* Meniu ir poraštės punktai. Punkto į nerodomą pradžios puslapio skyrių ar į tuščią darbų puslapį nėra. */
import { darbai } from './darbai.ts';
import { kainos, kontaktai, paslaugos } from './duomenys.ts';

/** Paslaugų skyriaus vardas: antraštė, meniu punktas ir /admin sąrašo etiketė – vienodi (tikrina tests/cms.test.ts). */
export const PASLAUGU_SKYRIUS = 'Ką pertraukiame';

export async function meniu(): Promise<[vardas: string, adresas: string][]> {
  const punktai: [yra: boolean, vardas: string, adresas: string][] = [
    [(await darbai()).length > 0, 'Darbai', '/darbai/'],
    [paslaugos().length > 0, PASLAUGU_SKYRIUS, '/#paslaugos'],
    [kainos().eilutes.length > 0, 'Kainos', '/#kainos'],
    [kontaktai().yra, 'Kontaktai', '/#kontaktai'],
  ];
  return punktai.filter(([yra]) => yra).map(([, vardas, adresas]) => [vardas, adresas]);
}
