/* Kokių dydžių failai kuriami iš įkeltos nuotraukos. Kiekvienas dydis – papildomas kodavimas ir vieta svetainėje,
   todėl jų tik tiek, kiek ekranui reikia. Didžiausias visada – pati nuotrauka, ne didesnė kaip 1600 px. */

/** Tinklelio miniatiūra ekrane užima 170–360 px: pirmasis dydis – 1× ekranams, antrasis – telefonams (2–3×). */
export const MINIATIUROS = [360, 640];
/** Pirmoji darbo nuotrauka ir „prieš“: jos rodomos ir dideliame rėmelyje – palyginime ar vieno darbo puslapyje. */
export const DIDESNES = [...MINIATIUROS, 960];
/** Iki tiek /admin sumažina nuotrauką prieš įkeldamas (config.yml, raster_image); didesnė sumažinama kuriant. */
export const IKELIAMA = 1600;

/** Paruošta nuotrauka: matmenys – didžiausio failo, jau pasukus pagal telefono įrašytą žymą. */
export interface Nuotrauka {
  atspaudas: string;
  plotis: number;
  aukstis: number;
  /** Visų failų pločiai nuo mažiausio; paskutinis – didžiausias. */
  plociai: number[];
}

export const adresas = (n: Pick<Nuotrauka, 'atspaudas'>, plotis: number): string => `/nuotraukos/${n.atspaudas}-${plotis}.webp`;
export const didele = (n: Nuotrauka): string => adresas(n, n.plotis);
/** JPEG kopija nuorodos paveikslėliui („Facebook“, „Messenger“): WebP supranta ne visos programos. */
export const bendrinimui = (n: Pick<Nuotrauka, 'atspaudas'>): string => `/nuotraukos/${n.atspaudas}-bendrinimui.jpg`;

/** Didžiausio failo matmenys: ilgesnioji kraštinė iki 1600 px, maža nuotrauka nedidinama. */
export function sumazinta(plotis: number, aukstis: number): { plotis: number; aukstis: number } {
  const mastelis = Math.min(1, IKELIAMA / Math.max(plotis, aukstis));
  return { plotis: Math.max(1, Math.round(plotis * mastelis)), aukstis: Math.max(1, Math.round(aukstis * mastelis)) };
}

/** Koduojami pločiai: mažesni už pačią nuotrauką ir ji pati. */
export const koduojami = (plotis: number, dydziai: readonly number[]): number[] => [...dydziai.filter((w) => w < plotis), plotis];

export const srcset = (n: Nuotrauka, plociai: readonly number[] = n.plociai): string => plociai.map((w) => `${adresas(n, w)} ${w}w`).join(', ');

/** Atributas `sizes` nuotraukai, apkerpamai iki rėmelio (object-fit: cover). `plociai` – rėmelio plotis įvairiuose
    ekranuose, pvz. „(max-width: 48rem) 45vw, 22rem“. Už rėmelį platesnė nuotrauka jame rodoma didesnė, nei matyti,
    todėl jai reikia ir didesnio failo. */
export function sizes(n: Pick<Nuotrauka, 'plotis' | 'aukstis'>, remelis: number, plociai: string): string {
  const kartai = n.plotis / n.aukstis / remelis;
  if (kartai <= 1.01) return plociai;
  return plociai.replace(/([\d.]+)(vw|rem|px)(?=\s*(?:,|$))/g, (_, skaicius: string, vienetas: string) => `${Math.round(Number(skaicius) * kartai * 10) / 10}${vienetas}`);
}
