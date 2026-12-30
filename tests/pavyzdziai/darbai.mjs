/* Pavyzdiniai darbai testams ir ekrano nuotraukoms – tie patys, kaip prototipe. Tikri darbai keliami tik per /admin. */
const APRASAS = 'Nuimtas senas audinys, pakeistas porolonas ir sutvirtintas karkasas. Pertraukta žaliu aksomu.\n\nBandomasis aprašymas.';

export const DARBAI = [
  { data: '2026-12-20', pavadinimas: 'Fotelis, žalias aksomas', rusis: 'Foteliai', scena: 'fotelis', spalva: '#1f6f6b', nuotraukos: 4, pries: true, aprasas: APRASAS },
  { data: '2026-12-12', pavadinimas: 'Minkštas kampas, pilkas veliūras', rusis: 'Sofos ir kampai', scena: 'kampas', spalva: '#8d9097', nuotraukos: 4, pries: true },
  { data: '2026-12-05', pavadinimas: 'Valgomojo kėdės, šviesus žakardas', rusis: 'Kėdės', scena: 'kedes', spalva: '#e6dcc4', nuotraukos: 6 },
  { data: '2026-11-28', pavadinimas: 'Kėdė, geltonas audinys', rusis: 'Kėdės', scena: 'kede', spalva: '#d9a233', nuotraukos: 2, pries: true },
  { data: '2026-11-15', pavadinimas: 'Sofa, mėlynas gobelenas', rusis: 'Sofos ir kampai', scena: 'sofa', spalva: '#3f5f8f', nuotraukos: 4 },
  { data: '2026-11-02', pavadinimas: 'Pufas, vyšninis veliūras', rusis: 'Kita', scena: 'pufas', spalva: '#8a2f45', nuotraukos: 2 },
  { data: '2026-10-20', pavadinimas: 'Fotelis, smėlinis audinys', rusis: 'Foteliai', scena: 'fotelis', spalva: '#c8b08a', nuotraukos: 3 },
  { data: '2026-10-08', pavadinimas: 'Sofa, tamsiai žalias veliūras', rusis: 'Sofos ir kampai', scena: 'sofa', spalva: '#2f5a45', nuotraukos: 4, pries: true },
  { data: '2026-09-30', pavadinimas: 'Virtuvės kėdės, ruda eko oda', rusis: 'Kėdės', scena: 'kedes', spalva: '#7b4a2e', nuotraukos: 4 },
];

/** Katalogo vardas – kaip jį sudaro /admin: data ir pavadinimas be lietuviškų raidžių. */
export const id = (d) => `${d.data}-${d.pavadinimas.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}`;

export const PASLAUGOS = ['Sofos ir sofos-lovos', 'Minkšti kampai', 'Foteliai ir krėslai', 'Kėdės ir taburetės', 'Pufai ir suoliukai', 'Lovų galvūgaliai'];
export const KAINOS = {
  eilutes: [{ pavadinimas: 'Kėdės sėdynė', kaina: 'nuo 00 €' }, { pavadinimas: 'Fotelis', kaina: 'nuo 000 €' }, { pavadinimas: 'Sofa', kaina: 'nuo 000 €' }, { pavadinimas: 'Minkštas kampas', kaina: 'nuo 000 €' }],
  pastaba: 'Tiksli kaina priklauso nuo baldo ir pasirinkto audinio.',
};
export const PRADZIA = { sakinys: 'Sofų, fotelių ir kėdžių bandomasis pertraukimas nauju audiniu.', vietove: 'Bandomoji, Klaipėdos r.' };
export const KONTAKTAI = {
  veikla: 'Minkštų baldų pertraukimas', vardas: 'Vardenė Pavardenienė', telefonas: '8 600 00001', epastas: 'pavyzdys@example.com',
  facebook: 'https://www.facebook.com/example/', adresas: 'Bandomoji g. 1, Žiaukos, Klaipėdos r.',
};
